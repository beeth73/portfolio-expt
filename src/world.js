// The world. Nothing here is lit: a surface is visible only while rain is landing on it
// or a sound wave is passing over it. Every shader writes "how loud is this point",
// and the last step turns loudness into fire.
import * as THREE from "three/webgpu";
import {
    Discard, Fn, If, Loop, abs, attribute, mx_noise_float, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, clamp, cos, cross, deltaTime, dot, exp, exp2, float, floor, fract,
    hash, instanceIndex, instancedArray, int, ivec2, length, log2, max, min, mix, normalWorldGeometry, normalize, pass, positionGeometry, positionWorld, pow, screenSize, screenUV,
    select, sin, smoothstep, step, texture, textureLoad, uniform, uniformArray, varying, vec2, vec3, vec4
} from "three/tsl";
import { bloom } from "three/addons/tsl/display/BloomNode.js";
import { MAP, M, PICTURES, buildCity, heightMap } from "./city.js";
import { sculptThomas } from "./thomas-model.js";
import { PLACES } from "./places.js";
import { candy, joyMaterial, joyPicture } from "./joy.js";

const SOUNDS = 8;

function toGeometry(shape) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(shape.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(shape.nor, 3));
    g.setAttribute("data", new THREE.Float32BufferAttribute(shape.data, 4));
    return g;
}

async function pictureAtlas() {
    const c = document.createElement("canvas"); c.width = 2048; c.height = 1152;
    const g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height);
    const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
    const load = async (name, i) => {
        const img = new Image(); img.src = "images/" + name; await img.decode();
        const k = Math.min(500 / img.width, 372 / img.height), w = img.width * k, h = img.height * k;
        g.drawImage(img, (i % 4) * 512 + (512 - w) / 2, Math.floor(i / 4) * 384 + (384 - h) / 2, w, h);
    };
    await Promise.allSettled(PICTURES.map(load)); t.needsUpdate = true;
    return t;
}

async function picture(name) {
    const img = new Image(); img.src = "images/" + name; await img.decode();
    const t = new THREE.Texture(img); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; return t;
}

export async function createWorld(canvas, { still = false, small = false, forceWebGL = false } = {}) {
    const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, powerPreference: "high-performance", forceWebGL });
    await renderer.init();
    renderer.setClearColor(0x000000, 1);

    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.1, 900);
    const city = buildCity(), heights = heightMap(city.still), [atlas, me, film] = await Promise.all([pictureAtlas(), picture("bhushan_standing.webp"), picture("bhushan_film.webp")]);
    const heightTex = new THREE.DataTexture(heights, MAP.w, MAP.h, THREE.RedFormat, THREE.FloatType); heightTex.needsUpdate = true;

    /* ── what every shader can hear ── */
    const now = uniform(0), rainAmount = uniform(1), attack = uniform(0), joyful = uniform(0), jump = uniform(0.05), close = uniform(1), above = uniform(0), painted = uniform(0), pointer = uniform(new THREE.Vector2(0.5, 0.5)), pointerOn = uniform(0);
    const at = Array.from({ length: SOUNDS }, () => new THREE.Vector4(0, 0, 0, -99)), how = Array.from({ length: SOUNDS }, () => new THREE.Vector4(0, 1, 1, 1));
    const soundAt = uniformArray(at, "vec4"), soundHow = uniformArray(how, "vec4");          // xyz + start time / strength, speed, width

    const h1 = Fn(([p]) => { const q = fract(vec3(p.xyx).mul(0.1031)).toVar(); q.addAssign(dot(q, q.yzx.add(33.33))); return fract(q.x.add(q.y).mul(q.z)); });
    const roofAt = Fn(([xz]) => {
        const c = ivec2(floor(xz.sub(vec2(MAP.x0, MAP.z0)).div(MAP.cell))).toVar();
        const inside = c.x.greaterThanEqual(int(0)).and(c.y.greaterThanEqual(int(0))).and(c.x.lessThan(int(MAP.w))).and(c.y.lessThan(int(MAP.h)));
        return select(inside, textureLoad(heightTex, clamp(c, ivec2(0, 0), ivec2(MAP.w - 1, MAP.h - 1))).x, float(-1.5));
    });
    const loudness = Fn(([p, n]) => {                                                         // all sound waves reaching p
        const sum = float(0).toVar();
        Loop(SOUNDS, ({ i }) => {
            const s = soundAt.element(i), w = soundHow.element(i), age = now.sub(s.w).toVar();
            If(age.greaterThan(0).and(age.lessThan(9)), () => {
                const to = s.xyz.sub(p).toVar(), d = length(to).toVar(), r = age.mul(w.y).toVar(), wide = w.z.mul(r.mul(0.05).add(0.55)).toVar();
                const gap = r.sub(d).toVar();
                const front = exp(gap.div(wide).pow(2).negate());
                const wake = select(gap.greaterThan(0), exp(gap.div(wide.mul(12)).negate()).mul(0.46), float(0));
                const facing = select(length(n).greaterThan(0.1), max(dot(n, to.div(max(d, 0.001))), 0).mul(0.7).add(0.3), float(0.5));
                sum.addAssign(front.add(wake).mul(facing).mul(w.x).mul(1.55).mul(exp(age.mul(-0.5))));
            });
        });
        return float(1).sub(exp(sum.negate())).mul(1.3);                                       // ears saturate; so does this
    });

    /* ── the film: 17 frames in one strip. rgb = the frame, a = a sprocket hole ── */
    const filmFrame = Fn(([uv]) => {
        const v = uv.y.sub(0.15).div(0.7).toVar(), run = uv.x.add(now.mul(0.011)).toVar();
        const shown = texture(film, vec2(run, float(1).sub(clamp(v, 0, 1)))).rgb.mul(step(0, v)).mul(step(v, 1));
        const q = abs(vec2(fract(run.mul(85)).sub(0.5).mul(0.153), abs(uv.y.sub(0.5)).sub(0.425).mul(0.66))).sub(vec2(0.034, 0.018)).toVar();      // small rounded windows
        return vec4(shown, smoothstep(0.012, 0.004, length(max(q, 0))));
    });

    /* ── rain landing on things ── */
    const rings = Fn(([uv, rate]) => {
        const id = floor(uv).toVar(), f = fract(uv), t = now.mul(rate).add(h1(id).mul(7)).toVar(), k = floor(t), ph = fract(t).toVar();
        const c = vec2(h1(id.add(k.mul(1.7))), h1(id.yx.add(k.mul(2.3)).add(9))).mul(0.5).add(0.25), d = length(f.sub(c)).toVar();
        return smoothstep(0.075, 0, abs(d.sub(ph.mul(0.4)))).mul(float(1).sub(ph).pow(2)).add(smoothstep(0.07, 0, d).mul(smoothstep(0.2, 0, ph)).mul(1.5));
    });
    const streaks = Fn(([u, y, lod]) => {
        const col = u.div(float(0.11).mul(lod)).toVar(), id = floor(col).toVar(), r = h1(vec2(id, id.mul(0.37))).toVar();
        const fall = fract(y.div(float(2.6).mul(lod)).add(now.mul(r.mul(0.5).add(0.3))).add(r.mul(19)));
        return float(1).sub(fall).pow(6).mul(smoothstep(0, 0.035, fall)).mul(smoothstep(0.5, 0, abs(fract(col).sub(0.5)))).mul(step(0.35, r));
    });

    const surface = Fn(() => {
        const data = varying(attribute("data", "vec4")).toVar(), kind = floor(data.x.add(0.5)).toVar(), value = data.y.toVar(), uv = data.zw.toVar();
        const p = positionWorld.toVar(), n = normalWorldGeometry.toVar(), dist = length(p.sub(cameraPosition)).toVar();
        const is = m => kind.equal(float(m)), up = smoothstep(0.45, 0.8, n.y).toVar();

        // rain: only where nothing is overhead
        const open = smoothstep(-0.7, -0.2, p.y.sub(roofAt(p.xz.add(n.xz.mul(0.7))))).mul(step(-0.3, n.y)).toVar();
        const octave = log2(max(dist, 9).div(9)).toVar(), base = floor(octave).toVar(), part = smoothstep(0.55, 1, fract(octave)).toVar(), lod = exp2(base).toVar();
        const flat = mix(rings(p.xz.div(float(0.34).mul(lod)), 1.5), rings(p.xz.div(float(0.68).mul(lod)), 1.5), part);
        const wallU = p.x.mul(n.z).sub(p.z.mul(n.x));
        const wall = mix(streaks(wallU, p.y, lod), streaks(wallU, p.y, lod.mul(2)), part);
        const wet = mix(wall.mul(0.6), flat.mul(0.62), up).add(0.022).mul(open).mul(rainAmount);

        const roar = loudness(p, n).toVar(), still3 = p.mul(close).mul(vec3(0.42, 0.2, 0.42)), rise = vec3(0, now.mul(0.62), 0);       // where sound has passed, flames climb
        const flame = mx_noise_float(still3.sub(rise)).add(mx_noise_float(still3.mul(2.7).sub(rise.mul(2.1))).mul(0.55)).toVar();
        roar.mulAssign(mix(1, smoothstep(-0.42, 0.62, flame).mul(1.75), smoothstep(1.35, 0.5, roar).mul(0.9)));
        const heat = wet.add(roar).toVar(), glow = float(0).toVar();

        If(is(M.WINDOWS).and(up.lessThan(0.5)), () => {
            const g = vec2(wallU.div(2.5), p.y.div(3)).toVar(), q = abs(fract(g).sub(vec2(0.5, 0.55))).sub(vec2(0.27, 0.24)).mul(vec2(2.5, 3)).toVar();
            const edge = max(q.x, q.y), w = max(dist.mul(0.0018), 0.05), line = smoothstep(w, 0, abs(edge)), near = smoothstep(170, 60, dist);
            heat.mulAssign(mix(1, mix(0.62, 2.1, line).mul(select(edge.lessThan(0), float(0.55), float(1))), near));
            const who = h1(floor(g).add(floor(value.mul(97)))), beat = fract(now.mul(0.55).add(who.mul(40)));      // someone is home: a heartbeat behind the glass
            glow.addAssign(step(0.965, who).mul(step(edge, 0)).mul(exp(beat.mul(-5)).add(exp(abs(beat.sub(0.24)).mul(-18)).mul(0.7))).mul(0.3).mul(near));
        });
        If(is(M.SEA), () => {
            const swell = sin(p.x.mul(0.11).add(now.mul(0.7)).add(sin(p.z.mul(0.06)).mul(2))).mul(sin(p.z.mul(0.09).sub(now.mul(0.5)))).mul(0.5).add(0.5);
            heat.mulAssign(swell.mul(0.9).add(0.35)); heat.addAssign(pow(swell, 8).mul(0.07).mul(rainAmount));
        });
        If(is(M.SIGN), () => { heat.mulAssign(1.9); glow.addAssign(flame.mul(0.07).add(0.25)); });
        If(is(M.PIXEL), () => {                                                                                  // the attack scrambles the picture, the purifier brings it back
            const cell = floor(p.xy.div(0.52)), noise = mix(h1(cell.add(floor(now.mul(0.8)).mul(3.1))), h1(cell.add(floor(now.mul(0.8).add(1)).mul(3.1))), smoothstep(0, 1, fract(now.mul(0.8)))), v = mix(value, noise, attack);
            heat.mulAssign(v.mul(1.9).add(0.05)); glow.addAssign(v.pow(1.6).mul(0.42));
        });
        If(is(M.POSTER), () => {
            const slot = floor(value.add(0.5)), cell = vec2(slot.mod(4), floor(slot.div(4)));
            const c = texture(atlas, cell.add(vec2(uv.x, float(1).sub(uv.y)).mul(0.985).add(0.0075)).div(vec2(4, 3))).rgb, ink = dot(c, vec3(0.3, 0.59, 0.11)).pow(1.3);
            heat.assign(min(heat, 0.8).mul(ink).mul(0.75).add(ink.mul(0.46)));
        });
        If(is(M.SCREEN), () => {
            const film = texture(atlas, vec2(uv.x, float(1).sub(uv.y)).mul(vec2(0.25, 0.3333))).r, flicker = sin(now.mul(3)).mul(0.03).add(0.97);
            const scratch = smoothstep(0.002, 0, abs(uv.x.sub(h1(vec2(floor(now.mul(7)), 1))))).mul(0.25), dust = step(0.9985, h1(floor(uv.mul(vec2(160, 110))).add(floor(now.mul(12))))).mul(0.5);
            const row = floor(uv.y.mul(11)), run = now.mul(0.32).add(row.mul(0.09)), line = h1(vec2(row, floor(run))).mul(0.6).add(0.25);   // an agent streaming its answer
            const words = step(0.28, h1(vec2(floor(uv.x.mul(34)), row.add(floor(run).mul(7))))).mul(step(abs(fract(uv.y.mul(11)).sub(0.5)), 0.22)).mul(step(uv.x, min(line, fract(run).mul(1.6)))).mul(step(0.05, uv.x));
            heat.assign(select(value.lessThan(0.5), film.mul(1.25).add(0.055).add(scratch).add(dust).mul(flicker), words.mul(1.05).add(0.05)));
        });
        If(is(M.LED), () => {
            const chase = smoothstep(0.6, 1, sin(value.mul(1.05).sub(now.mul(4)))).mul(0.85).add(0.12), blink = exp(fract(now.mul(0.9).add(value.mul(0.31))).mul(-4));
            glow.addAssign(select(value.lessThan(50), chase, select(value.lessThan(94), blink.mul(1.2), select(value.lessThan(95.5), float(0.55), float(1.5)))));
        });
        If(is(M.BEACON), () => { glow.addAssign(pow(sin(now.mul(1.6).add(value.mul(2))).mul(0.5).add(0.5), 6).mul(1.5).add(0.06)); });
        If(is(M.WIRE), () => { glow.addAssign(exp(fract(p.x.add(p.z).mul(3).add(now.mul(1.4))).mul(-5)).mul(0.9)); });
        If(is(M.CARD).and(value.greaterThan(0.5)).and(up.greaterThan(0.5)), () => {                              // pips: one dot per point, tens are full
            const g = vec2(uv.x.mul(2), uv.y.mul(5)).toVar(), i = floor(g.y).mul(2).add(floor(g.x)), dot2 = smoothstep(0.34, 0.22, length(fract(g).sub(0.5).mul(vec2(1, 0.72)))).mul(step(i, value.sub(0.5)));
            const rim = step(0.43, max(abs(uv.x.sub(0.5)), abs(uv.y.sub(0.5))));
            heat.assign(heat.mul(float(0.9).sub(dot2.mul(0.85))).add(float(0.16).mul(float(1).sub(dot2))).add(rim.mul(0.05)).add(step(9.5, value).mul(step(value, 10.5)).mul(0.12)));
        });
        If(is(M.BOOK), () => { heat.mulAssign(h1(vec2(value, 4)).mul(1.1).add(0.5)); glow.addAssign(h1(vec2(value, 8)).mul(0.05).add(0.02)); });
        If(is(M.TRAIN), () => { heat.mulAssign(1.4); glow.addAssign(0.045); });
        If(is(M.METAL), () => { heat.mulAssign(1.35); glow.addAssign(value.mul(0.16)); });
        If(is(M.FILM), () => {
            const f = filmFrame(uv).toVar(), ink = pow(dot(f.rgb, vec3(0.3, 0.59, 0.11)).mul(1.35), 1.7), hole = f.a;
            heat.assign(heat.mul(0.35).add(ink.mul(0.85)).add(hole.mul(0.9)).add(0.05));
        });
        If(is(M.PERSON), () => {                                                                                 // standing in the rain, so the rain draws the portrait
            const c = texture(me, vec2(uv.x, float(1).sub(uv.y))), ink = dot(c.rgb, vec3(0.34, 0.5, 0.16)); Discard(c.a.lessThan(0.5));
            const drops = streaks(uv.x.mul(1.55).add(3), p.y, float(0.5)).mul(0.5).mul(rainAmount);
            heat.assign(pow(max(ink.sub(0.04), 0).mul(1.7), 1.45).mul(heat.mul(1.1).add(1.15)).add(drops.mul(ink.add(0.25))).add(0.03));
        });
        If(is(M.FUR), () => {                                                                                    // he is warm, so he is never quite dark
            const rim = pow(float(1).sub(max(dot(n, normalize(cameraPosition.sub(p))), 0)), 2.4), coat = min(value, 1);
            heat.assign(heat.mul(coat.mul(1.1).add(0.14)).add(coat.mul(0.12)).add(rim.mul(0.34)));
            glow.addAssign(step(1.5, value).mul(1.1));
        });
        const fade = exp(dist.negate().div(above.mul(900).add(300)));
        heat.addAssign(smoothstep(1.2, 3, close).mul(0.055).mul(flame.mul(0.5).add(0.9)));                                              // indoors there is no rain to help, so a little more warmth
        heat.addAssign(above.mul(up.mul(0.05).add(0.13)).mul(float(1).sub(is(M.SEA).select(float(1), float(0)))));                       // seen from above, the whole city smoulders
        return vec4(heat.mul(fade).add(glow.mul(exp(dist.negate().div(420)))), dot(n, vec3(0.27, 0.53, 0.2)).add(0.5), float(1).div(max(dist, 0.05)), 1);
    });

    const material = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), solid = []; material.fragmentNode = surface();
    const add = (shape, parent = scene) => { const m = new THREE.Mesh(toGeometry(shape), material); m.frustumCulled = false; parent.add(m); solid.push(m); return m; };
    add(city.still);
    const roofFellow = new THREE.Group(), body = add(city.person, roofFellow); city.film.forEach(f => add(f, roofFellow)); roofFellow.position.set(11.9, 32.3, 20.7); scene.add(roofFellow);
    const train = add(city.train); train.position.set(-400, 0, 62);

    const dog = new THREE.Group(), model = sculptThomas(M.FUR); scene.add(dog);
    add(model.body, dog);
    const head = add(model.head, dog), tail = add(model.tail, dog); head.position.set(0, 0.84, 0.15); tail.position.set(0, 0.1, -0.24);

    /* ── the rain itself: each drop falls on the GPU until it meets a roof, then splashes there ── */
    const DROPS = small ? 9000 : 42000, drops = instancedArray(DROPS, "vec4"), centre = uniform(new THREE.Vector3()), spread = uniform(30);
    const place = (i, seed) => vec3(hash(i.add(seed)).sub(0.5).mul(2), hash(i.add(seed).add(77777)), hash(i.add(seed).add(155555)).sub(0.5).mul(2));
    const scatter = Fn(() => { const r = place(instanceIndex, 0); drops.element(instanceIndex).assign(vec4(centre.add(vec3(r.x.mul(spread), r.y.mul(40).sub(18), r.z.mul(spread))), 0)); })().compute(DROPS);
    const fall = Fn(() => {
        const d = drops.element(instanceIndex), q = d.toVar(), dt = min(deltaTime, 0.05);
        If(q.w.greaterThan(0), () => { q.w.subAssign(dt.mul(mix(4.5, 0.25, joyful))); If(q.w.lessThanEqual(0), () => { q.w.assign(-1); }); }).Else(() => {
            const light = hash(instanceIndex.add(31));
            q.y.subAssign(dt.mul(mix(hash(instanceIndex).mul(5).add(15), light.mul(1.1).add(1.3), joyful)));
            q.xz.addAssign(vec2(sin(now.mul(1.7).add(light.mul(40))), cos(now.mul(1.3).add(light.mul(70)))).mul(dt).mul(joyful).mul(0.9));
            const roof = roofAt(q.xz);
            If(q.y.lessThan(roof), () => { q.y.assign(roof.add(0.02)); q.w.assign(1); });
        });
        const off = abs(q.xz.sub(centre.xz));
        If(q.w.equal(-1).or(q.y.lessThan(centre.y.sub(34))).or(max(off.x, off.y).greaterThan(spread.mul(1.15))), () => {
            const r = place(instanceIndex, int(now.mul(61)).toUint()); q.assign(vec4(centre.add(vec3(r.x.mul(spread), mix(r.y.mul(16).add(9), r.y.mul(34).sub(12), joyful), r.z.mul(spread))), 0));
        });
        d.assign(q);
    })().compute(DROPS);

    const rainMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    const loud = varying(float(0), "dropLoud");
    rainMat.vertexNode = Fn(() => {
        const q = drops.element(instanceIndex).toVar(), to = cameraPosition.sub(q.xyz).toVar(), far = length(to).toVar(), hit = step(0.001, q.w).toVar();
        const side = normalize(cross(vec3(0, 1, 0), to)), thin = max(far.mul(0.00075), 0.0022), grow = float(1).sub(q.w);
        const streak = side.mul(positionGeometry.x.mul(thin)).add(vec3(0, positionGeometry.y.mul(0.62), 0));
        const splash = vec3(positionGeometry.x.mul(grow.mul(0.16).add(0.03)), 0.01, positionGeometry.y.mul(grow.mul(0.16).add(0.03)));
        loud.assign(loudness(q.xyz, vec3(0)).mul(0.75).add(mix(0.06, q.w.mul(0.22), hit)).mul(rainAmount).mul(exp(far.negate().div(60))).mul(smoothstep(0.5, 1.6, far)));
        return cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(q.xyz.add(mix(streak, splash, hit)), 1));
    })();
    rainMat.fragmentNode = vec4(loud, 0, 0, 0);
    const confettiMat = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }), paper = varying(vec4(0), "paper");
    confettiMat.vertexNode = Fn(() => {
        const q = drops.element(instanceIndex).toVar(), k = hash(instanceIndex.add(5)), a = now.mul(k.mul(5).add(2)).add(k.mul(60)).mul(float(1).sub(step(0.001, q.w))).toVar(), lie = step(0.001, q.w);
        const s = vec2(positionGeometry.x.mul(0.14), positionGeometry.y.mul(0.21)), c = cos(a), e = sin(a), b = cos(a.mul(0.7)), g = sin(a.mul(0.7));
        const tumble = vec3(s.x.mul(c).add(s.y.mul(e).mul(g)), s.y.mul(b), s.y.mul(c).mul(g).sub(s.x.mul(e))), w = q.xyz.add(mix(tumble, vec3(s.x, 0.03, s.y), lie)).toVar(), far = length(w.sub(cameraPosition));
        paper.assign(vec4(candy(floor(k.mul(7))).mul(mix(float(1), abs(c).mul(0.35).add(0.65), float(1).sub(lie))), float(-1).div(max(far, 0.05))));
        return cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(w.add(cameraPosition.sub(w).mul(step(far, 1.2)).mul(-3)), 1));
    })();
    confettiMat.fragmentNode = paper;
    const rain = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), rainMat, DROPS); rain.frustumCulled = false; scene.add(rain);

    /* ── loudness becomes fire ── */
    const post = new THREE.RenderPipeline(renderer), world = pass(scene, camera), seen = world.getTextureNode(), px = vec2(1).div(screenSize);
    const fire = Fn(([x]) => {
        const c = mix(vec3(0), vec3(0.085, 0.004, 0.008), smoothstep(0.012, 0.1, x)).toVar();
        c.assign(mix(c, vec3(0.4, 0.022, 0.016), smoothstep(0.08, 0.32, x))); c.assign(mix(c, vec3(0.93, 0.16, 0.035), smoothstep(0.28, 0.66, x)));
        c.assign(mix(c, vec3(1, 0.56, 0.14), smoothstep(0.62, 1.1, x))); c.assign(mix(c, vec3(1, 0.94, 0.8), smoothstep(1, 1.9, x)));
        return c;
    });
    const drawn = Fn(() => {
        const shimmer = mx_noise_float(vec3(screenUV.mul(vec2(9, 7)).sub(vec2(0, now.mul(0.9))), now.mul(0.35))).mul(0.0011), uv = screenUV.add(vec2(shimmer, 0)).toVar();     // heat haze
        const c = seen.sample(uv).toVar(), o = vec3(px, 0);
        const l = seen.sample(uv.sub(o.xz)), r = seen.sample(uv.add(o.xz)), t = seen.sample(uv.sub(o.zy)), b = seen.sample(uv.add(o.zy));
        const fold = abs(l.y.sub(r.y)).add(abs(t.y.sub(b.y))), bend = abs(l.z.add(r.z).sub(c.z.mul(2))).add(abs(t.z.add(b.z).sub(c.z.mul(2)))).div(max(c.z, 0.0005));
        const edge = clamp(smoothstep(0.03, 0.3, fold).add(smoothstep(0.03, 0.25, bend)), 0, 1);
        const loudest = max(c.x, max(max(l.x, r.x), max(t.x, b.x)));
        const near = smoothstep(0.34, 0, length(screenUV.sub(pointer).mul(vec2(screenSize.x.div(screenSize.y), 1)))).mul(pointerOn);      // you hear best where you attend
        return vec4(fire(mix(c.x.mul(0.74), loudest.mul(1.95).add(0.03), edge).mul(near.mul(0.85).add(1)).add(edge.mul(near).mul(0.07))), 1);
    })();
    const halo = bloom(drawn, 0.7, 0.6, 0.38);
    const grain = h1(screenUV.mul(screenSize).add(fract(now).mul(311))).sub(0.5).mul(0.028);
    post.outputColorTransform = false;
    const sunAt = uniform(new THREE.Vector2(0.8, 0.2)), thick = uniform(1.4);
    const nightPicture = vec4(drawn.rgb.add(halo.rgb).add(grain), 1), dayPicture = joyPicture({ seen, screenUV, screenSize, now, sunAt, thick });
    const dayMaterial = joyMaterial({ me, filmFrame, now, soundAt, soundHow, SOUNDS, roofAt, h1, atlas, attack, jump, painted, above });
    post.outputNode = nightPicture;
    function setJoy(on) {
        joyful.value = on ? 1 : 0; for (const m of solid) m.material = on ? dayMaterial : material;
        rain.material = on ? confettiMat : rainMat; rain.count = on ? Math.min(DROPS, 3600) : DROPS; renderer.setClearColor(0x000000, on ? 0 : 1);
        post.outputNode = on ? dayPicture : nightPicture; post.needsUpdate = true; renderer.compute(scatter);
    }

    /* ── state ── */
    let clock = 20, next = 0, lastPlace = -1, turn = { yaw: 0, pitch: 0, vy: 0, vp: 0 }, view = { place: 0, mx: 0, my: 0 }, width = 1, height = 1, ratio = 1, framed = false;
    const ray = new THREE.Raycaster(), eye = new THREE.Vector3(), look = new THREE.Vector3(), a3 = new THREE.Vector3(), b3 = new THREE.Vector3();
    const boards = new THREE.Group();
    for (const b of city.hoardings) {
        const g = new THREE.BufferGeometry().setFromPoints([0, 1, 2, 0, 2, 3].map(i => new THREE.Vector3(...b.corners[i])));
        const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.userData.link = b.link; m.updateMatrixWorld(); boards.add(m);
    }

    function sound(where, strength = 1, speed = 15, wide = 1, delay = 0, paint = 0) {
        painted.value += how[next].w; at[next].set(where[0], where[1], where[2], clock + delay); how[next].set(strength, speed, wide, paint); next = (next + 1) % SOUNDS;
    }
    /* ── getting around ── */
    const V3 = a => new THREE.Vector3(...a), smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
    const roofNear = (x, z) => { let top = -1.5; for (let a = -3; a <= 3; a += 1.5) for (let b = -3; b <= 3; b += 1.5) { const c = Math.floor((x + a - MAP.x0) / MAP.cell), r = Math.floor((z + b - MAP.z0) / MAP.cell); if (c >= 0 && r >= 0 && c < MAP.w && r < MAP.h) top = Math.max(top, heights[r * MAP.w + c]); } return top; };
    const roads = PLACES.slice(1).map((B, n) => {                                     // from stop n to stop n + 1, low over the roofs but never through one
        const A = PLACES[n], N = 48, curve = new THREE.CatmullRomCurve3([V3(A.eye), ...(B.via || []).map(V3), V3(B.eye)], false, "centripetal"), far = V3(A.eye).distanceTo(V3(B.eye));
        const pts = Array.from({ length: N + 1 }, (_, i) => curve.getPointAt(i / N)); if (far < 12) return { pts, far, N };
        let lift = pts.map((p, i) => { const t = i / N, inside = (A.close === 7 && t < 0.3) || (B.close === 7 && t > 0.75); return inside ? 0 : Math.max(0, roofNear(p.x, p.z) + 3.2 - p.y); });
        for (let pass = 0; pass < 3; pass++) lift = lift.map((v, i) => Math.max(v, 0.82 * Math.max(lift[i - 1] || 0, lift[i + 1] || 0)));
        for (let pass = 0; pass < 4; pass++) lift = lift.map((v, i) => ((lift[i - 1] ?? 0) + v * 2 + (lift[i + 1] ?? 0)) / 4);
        pts.forEach((p, i) => { p.y += lift[i] * smooth(Math.min(i, N - i) / (N * 0.14)); }); return { pts, far, N };
    });
    const along = (road, t, out) => { const f = Math.max(0, Math.min(road.N, t * road.N)), i = Math.min(road.N - 1, Math.floor(f)); return out.copy(road.pts[i]).lerp(road.pts[i + 1], f - i); };

    const pose = { eye: new THREE.Vector3(), look: new THREE.Vector3(), fov: 1, shift: 0 }, from = { eye: new THREE.Vector3(), look: new THREE.Vector3(), fov: 1, shift: 0, t: 9, time: 1.7, high: 0 };
    const MAP_VIEW = { eye: [66, 236, 168], look: [62, 0, -6] }; let map = 0, mapTo = 0, pane = null;
    function aim() {
        const f = Math.max(0, Math.min(PLACES.length - 1, view.place)), i = Math.min(PLACES.length - 2, Math.floor(f)), k = f - i, A = PLACES[i], B = PLACES[i + 1], road = roads[i], aspect = pane ? pane.w / pane.h : width / height;
        along(road, k, eye);
        if (road.far < 12) look.copy(V3(A.look)).lerp(b3.fromArray(B.look), k);
        else {                                                                           // look where you are going, then turn to what you came for
            along(road, k + 0.16, a3); a3.sub(eye); a3.y = a3.y * 0.6 - 0.18 * a3.length(); if (a3.lengthSq() < 0.5) a3.copy(V3(B.look)).sub(V3(B.eye)); a3.normalize().multiplyScalar(30).add(eye);
            look.copy(V3(A.look)).lerp(a3, smooth(k * 3.2)).lerp(b3.fromArray(B.look), smooth((k - 0.5) * 2.3));
        }
        const wide = t => t.fov * Math.PI / 180;
        pose.fov = wide(A) + (wide(B) - wide(A)) * k + (road.far < 12 ? 0 : Math.sin(k * Math.PI) * 0.16); pose.shift = A.shift + (B.shift - A.shift) * k;
        if (from.t < 1) {                                                                // a direct flight: from wherever you were, in one arc
            const e = smooth(from.t), up = Math.sin(e * Math.PI) * from.high;
            eye.copy(a3.copy(from.eye).lerp(eye, e)); look.copy(a3.copy(from.look).lerp(look, smooth(from.t * 1.15 - 0.1))); eye.y += up; look.y += up * 0.25;
            pose.fov = from.fov + (pose.fov - from.fov) * e; pose.shift = from.shift + (pose.shift - from.shift) * e;
        }
        if (map > 0) { const e = smooth(map); eye.lerp(a3.fromArray(MAP_VIEW.eye), e); look.lerp(a3.fromArray(MAP_VIEW.look), e); pose.fov += (1.15 - pose.fov) * e; pose.shift *= 1 - e; }
        pose.eye.copy(eye); pose.look.copy(look);
        const off = eye.clone().sub(look), s = new THREE.Spherical().setFromVector3(off), loose = pane ? 1 - pane.open : framed ? 1 : 0;
        s.theta += turn.yaw + view.mx * (0.035 + loose * 0.05); s.phi = Math.max(0.2, Math.min(1.72, s.phi + turn.pitch - view.my * (0.025 + loose * 0.03)));
        camera.position.copy(look).add(off.setFromSpherical(s));
        if (!still) { camera.position.x += Math.sin(clock * 0.31) * 0.004 * s.radius; camera.position.y += Math.sin(clock * 0.43) * 0.003 * s.radius; }
        camera.lookAt(look);
        const narrow = (k < 0.5 ? A : B).narrow || 0.72, tall = 2 * Math.atan(Math.tan(pose.fov / 2) / Math.min(aspect, 1.78) * (aspect < 1 ? narrow : 1));
        camera.fov = Math.min(98, tall * 180 / Math.PI); camera.aspect = aspect;
        // the picture can sit in a window of the page: the same camera, framed by that window
        if (pane) camera.setViewOffset(pane.w, pane.h, -pane.x - pose.shift * pane.w * pane.open, -pane.y, width, height);
        else if (aspect > 1) camera.setViewOffset(width, height, -pose.shift * width * (framed ? 0 : 1), 0, width, height);
        else camera.setViewOffset(width, height, 0, height * 0.17, width, height);
        camera.updateProjectionMatrix(); camera.updateMatrixWorld();
        camera.getWorldDirection(a3); centre.value.copy(camera.position).addScaledVector(a3, Math.min(14, s.radius * 0.5)); spread.value = 26;
    }

    function resize() {
        width = canvas.clientWidth || innerWidth; height = canvas.clientHeight || innerHeight;
        renderer.setPixelRatio(ratio); renderer.setSize(width, height, false);
    }
    ratio = Math.min(devicePixelRatio || 1, small ? 1.25 : 1.5); resize();

    let sumT = 0, frames = 0, nextVoice = 0, homeward = Infinity;
    async function frame(dt) {
        clock += dt; now.value = clock;
        const here = Math.round(view.place), P = PLACES[here];
        if (here !== lastPlace) { lastPlace = here; nextVoice = clock + 0.15; dog.position.set(...P.thomas.slice(0, 3)); dog.rotation.y = P.thomas[3]; dog.scale.setScalar(P.thomas[4]); }
        if (clock >= nextVoice && !still) { const v = P.voice; for (let b = 0; b < v.beats; b++) sound(v.at, v.strength * (b ? 0.6 : 1), v.speed, v.width, b * 0.32, b ? 0 : joyful.value); nextVoice = clock + v.every; }
        const cyc = clock % 11; attack.value = still ? 0 : Math.max(0, Math.min(1, (cyc - 5) * 1.6)) * Math.max(0, Math.min(1, (9 - cyc) * 0.55));      // attack, then purify
        if (!still) { turn.vy *= Math.exp(-dt * 4); turn.vp *= Math.exp(-dt * 4); turn.yaw += turn.vy * dt; turn.pitch += turn.vp * dt; }
        if (clock > homeward) { const k = Math.exp(-dt * 2.2); turn.yaw *= k; turn.pitch *= k; if (Math.abs(turn.yaw) + Math.abs(turn.pitch) < 0.002) homeward = Infinity; }
        turn.pitch = Math.max(-0.7, Math.min(0.5, turn.pitch));
        if (from.t < 1) from.t += dt / from.time; map += Math.max(-dt / 1.5, Math.min(dt / 1.5, mapTo - map)); close.value = P.close || 1;
        aim();
        above.value = smooth((camera.position.y - 70) / 130);
        const trip = (clock * 21) % 620; train.position.x = 300 - trip;                                                                                     // the slow local, every half minute
        if (here === 8 && !still && Math.floor(clock * 2.2) !== Math.floor((clock - dt) * 2.2) && train.position.x < 130 && train.position.x > -40) sound([95, 1, 62], 0.35, 24, 0.7);
        body.rotation.y = Math.atan2(camera.position.x - roofFellow.position.x, camera.position.z - roofFellow.position.z); roofFellow.visible = here === 0 || here === 9 || view.place < 1;
        const local = dog.worldToLocal(a3.copy(camera.position)).sub(head.position);                                                                           // he looks at you
        const yaw = Math.max(-1.05, Math.min(1.05, Math.atan2(local.x, local.z))), pit = Math.max(-0.45, Math.min(0.45, -Math.atan2(local.y, Math.hypot(local.x, local.z)))), ease = still ? 1 : 1 - Math.exp(-dt * 3);
        head.rotation.y += (yaw - head.rotation.y) * ease; head.rotation.x += (pit - head.rotation.x) * ease; head.rotation.z = still ? 0 : Math.sin(clock * 0.5) * 0.07;
        tail.rotation.z = still ? 0 : Math.sin(clock * 7) * 0.16 * Math.max(0, Math.sin(clock * 0.9));
        if (!still || frames === 0) renderer.compute(fall);
        jump.value = here >= 4 && here <= 8 ? 0 : 0.05; thick.value = Math.max(1, ratio * height / 800);
        a3.set(Math.sin(camera.rotation.y) * 0, 0, 0); { const d = camera.getWorldDirection(new THREE.Vector3()), side = Math.atan2(d.x, -d.z); sunAt.value.set(0.5 + PLACES[here].shift * 0.7 + 0.26 - Math.sin(side + 0.12) * 0.25, 0.24 + d.y * 0.9); }
        post.render();
        frames++;
        if (!still && frames > 30) { sumT += dt; if (frames % 60 === 0) { const avg = sumT / 60; sumT = 0; if (avg > 0.024 && ratio > 0.75) { ratio = Math.max(0.75, ratio * 0.85); resize(); } } } // slow machine: fewer pixels, same world
    }

    aim(); renderer.compute(scatter);

    return {
        renderer, resize, frame, sound, view, turn,
        backend: renderer.backend.isWebGPUBackend ? "WebGPU" : "WebGL2",
        get ratio() { return ratio; }, get clock() { return clock; },
        set clock(v) { clock = v; },
        paint: () => painted.value + how.reduce((n, h) => n + h.w, 0),
        setJoy, setStill(v) { still = v; nextVoice = 0; },
        // leave from here: the next place, however far, is reached in one flight
        depart() {
            from.eye.copy(pose.eye); from.look.copy(pose.look); from.fov = pose.fov; from.shift = pose.shift; from.t = still ? 1 : 0;
            return to => { const d = from.eye.distanceTo(a3.fromArray(PLACES[to].eye)); from.time = Math.min(2.3, 0.9 + d / 150); from.high = d < 12 ? 0.25 : Math.min(38, 7 + d * 0.16); };
        },
        // for testing: height of the camera over the roof below it, at any point of the line
        clearance(p) { const keep = view.place; view.place = p; aim(); const r = [pose.eye.y - roofNear(pose.eye.x, pose.eye.z), pose.eye.x, pose.eye.y, pose.eye.z].map(v => +v.toFixed(1)); view.place = keep; aim(); return r; },
        get flying() { return from.t < 1; },
        setMap(on, now = false) { mapTo = on ? 1 : 0; if (still || now) map = mapTo; }, get map() { return map; },
        setPane(p) { pane = p; }, setFramed(v) { framed = v; },
        pin(i) { a3.fromArray(PLACES[i].pin || PLACES[i].look).project(camera); return { x: (a3.x + 1) / 2 * width, y: (1 - a3.y) / 2 * height }; },
        // the whole line as it looks from here, for the map
        line() { const out = []; for (const r of roads) for (let i = 0; i <= r.N; i += r.far < 12 ? r.N : 4) { a3.copy(r.pts[i]).project(camera); out.push(((a3.x + 1) / 2 * width).toFixed(1) + "," + ((1 - a3.y) / 2 * height).toFixed(1)); } return out.join(" "); },
        silence() { for (const a of at) a.w = -99; },
        letGo() { homeward = clock + 0.25; },                // scrolling on lets the view drift back to where it should be
        attend(x, y, on) { const r = canvas.getBoundingClientRect(); pointer.value.set((x - r.x) / width, (y - r.y) / height); pointerOn.value = on; },
        // what is under this point of the screen? a link if it is one of the pictures, and a place to sound from
        touch(x, y) {
            ray.setFromCamera(new THREE.Vector2(x / width * 2 - 1, 1 - y / height * 2), camera);
            const o = ray.ray.origin, d = ray.ray.direction; let hit = null;
            for (let t = 0.3, last = 0.3; t < 260; last = t, t += Math.max(0.12, t * 0.012)) {
                const px = o.x + d.x * t, py = o.y + d.y * t, pz = o.z + d.z * t, c = Math.floor((px - MAP.x0) / MAP.cell), r = Math.floor((pz - MAP.z0) / MAP.cell);
                const roof = c >= 0 && r >= 0 && c < MAP.w && r < MAP.h ? heights[r * MAP.w + c] : -1.5;
                const inRoom = px > 142.8 && px < 157.2 && pz > 2.9 && pz < 13.5 && py > 20 && py < 23.6, onPlatform = pz > 49 && pz < 66 && py > 1.2 && py < 5.1;
                if (inRoom ? (py < 20.8 && pz < 4.9) || pz < 3 : onPlatform ? pz < 50.3 : py < roof) { hit = [o.x + d.x * last, o.y + d.y * last, o.z + d.z * last]; break; }
            }
            const board = ray.intersectObjects(boards.children)[0], fellow = roofFellow.visible && ray.ray.distanceSqToPoint(b3.copy(roofFellow.position).setY(35)) < 2.2, dogHit = ray.ray.distanceSqToPoint(a3.set(0, 0.55, 0).applyMatrix4(dog.matrixWorld)) < (0.42 * dog.scale.x) ** 2;
            return { at: hit || [o.x + d.x * 40, o.y + d.y * 40, o.z + d.z * 40], link: board && (!hit || board.distance < new THREE.Vector3(...hit).distanceTo(o) + 1.5) ? board.object.userData.link : null, thomas: dogHit, fellow };
        },
        thomasOnScreen(feet = false) { a3.set(0, feet ? -0.06 : 1.28, 0.1).applyMatrix4(dog.matrixWorld).project(camera); return { x: (a3.x + 1) / 2 * width, y: (1 - a3.y) / 2 * height, seen: a3.z < 1 && Math.abs(a3.x) < 1.05 && Math.abs(a3.y) < 1.05 }; }
    };
}
