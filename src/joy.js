// The same city after the rain: a cartoon in ink and flat colour.
// Every sound repaints what it passes over and makes it jump.
import * as THREE from "three/webgpu";
import {
    Discard, Fn, If, Loop, abs, atan, attribute, cameraPosition, cos, dot, exp, float, floor, fract, length, max, min, mix, normalWorldGeometry, normalize, positionLocal, positionWorld, select, sin,
    smoothstep, step, texture, uniform, varying, vec2, vec3, vec4
} from "three/tsl";
import { M } from "./city.js";

export const INK = new THREE.Color(0x1b1030);
const hex = n => { const c = new THREE.Color().setHex(n, THREE.LinearSRGBColorSpace); return vec3(c.r, c.g, c.b); };     // colours are used exactly as written
const CANDY = [0xff4f9a, 0xffd21f, 0x1fb8ff, 0xff7a1f, 0x8b5cff, 0x2fd47a, 0xff4438].map(hex);
export const candy = Fn(([i]) => {
    const k = i.mod(7).toVar(), c = vec3(CANDY[0]).toVar();
    for (let n = 1; n < 7; n++) c.assign(mix(c, CANDY[n], step(n - 0.5, k)));
    return c;
});

export function joyMaterial({ me, filmFrame, now, soundAt, soundHow, SOUNDS, roofAt, h1, atlas, attack, jump, painted, above }) {
    const SUN = vec3(0.46, 0.72, 0.52);
    const waves = Fn(([p]) => {                                                       // x: how hard a wave is pushing here, y: how many have passed
        const out = vec2(0, 0).toVar();
        Loop(SOUNDS, ({ i }) => {
            const s = soundAt.element(i), w = soundHow.element(i), age = now.sub(s.w).toVar(), gap = age.mul(w.y).sub(length(s.xyz.sub(p))).toVar();
            If(age.greaterThan(0).and(age.lessThan(60)), () => { out.x.addAssign(exp(gap.div(w.z.mul(2.2)).pow(2).negate()).mul(w.x).mul(exp(age.mul(-0.5)))); out.y.addAssign(step(0, gap).mul(w.w)); });
        });
        return out;
    });

    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
    m.positionNode = Fn(() => { const p = positionLocal.toVar(), up = min(waves(vec3(p.x, 20, p.z)).x, 1); return vec3(p.x, p.y.add(max(p.y, 0).mul(up).mul(jump)), p.z); })();
    m.fragmentNode = Fn(() => {
        const data = varying(attribute("data", "vec4")).toVar(), kind = floor(data.x.add(0.5)).toVar(), value = data.y.toVar(), uv = data.zw.toVar();
        const p = positionWorld.toVar(), n = normalWorldGeometry.toVar(), dist = length(p.sub(cameraPosition)).toVar(), is = k => kind.equal(float(k)), up = n.y.greaterThan(0.5);
        const wave = waves(p).toVar(), turn = wave.y.add(painted).toVar(), c = vec3(1).toVar(), flat = float(0).toVar();
        const wallU = p.x.mul(n.z).sub(p.z.mul(n.x)).toVar();

        // plain things: roofs, ledges, ground
        c.assign(mix(vec3(1, 0.96, 0.88), vec3(1, 0.86, 0.93), step(0.5, h1(floor(p.xz.div(19))))));
        If(is(M.PLAIN).and(p.y.lessThan(0.05)), () => {                                  // the ground is a big lawn with daisies
            const g = p.xz.div(5), id = floor(g), f = fract(g).sub(0.5).sub(vec2(h1(id), h1(id.yx.add(4))).sub(0.5).mul(0.5)).toVar(), r = length(f), a = atan(f.y, f.x);
            c.assign(mix(hex(0x8be04e), hex(0x74d241), step(0.5, fract(p.x.add(p.z).div(26)))));
            c.assign(mix(c, vec3(1), step(r, cos(a.mul(6)).mul(0.035).add(0.12)).mul(step(0.45, h1(id.add(9)))))); c.assign(mix(c, CANDY[1], step(r, 0.045).mul(step(0.45, h1(id.add(9))))));
        });
        If(is(M.WINDOWS), () => {
            const wall = candy(floor(value.mul(97)).add(turn)).toVar(), g = vec2(wallU.div(2.5), p.y.div(3)).toVar(), q = abs(fract(g).sub(vec2(0.5, 0.55))).sub(vec2(0.27, 0.24)).mul(vec2(2.5, 3)).toVar(), e = max(q.x, q.y);
            const glass = mix(hex(0xbdf0ff), hex(0xffffff), step(0.62, fract(g.x.mul(2.5).sub(g.y.mul(3)))));
            const beat = step(0.9, h1(floor(g).add(floor(value.mul(31)))));
            c.assign(mix(wall, vec3(1), smoothstep(0.13, 0.1, e))); c.assign(mix(c, mix(glass, hex(0xfff07a), beat), step(e, 0))); c.assign(mix(c, wall.mul(1.05).add(0.05), select(up, float(1), float(0))));
        });
        If(is(M.SEA), () => {
            const row = floor(p.x.div(5)), x = p.z.div(5).add(row.mul(0.5)).add(sin(now.mul(0.8).add(row)).mul(0.22)), y = fract(p.x.div(5)), curl = length(vec2(fract(x).sub(0.5), y.sub(0.1)));
            c.assign(mix(hex(0x18b6f2), hex(0x35c9ff), step(0.5, h1(vec2(row, 1))))); c.assign(mix(c, vec3(1), smoothstep(0.06, 0.03, abs(curl.sub(0.44))).mul(step(0.1, y)).mul(smoothstep(330, 110, dist)))); flat.assign(1);
        });
        If(is(M.SIGN), () => { c.assign(candy(value.mul(3).add(step(p.y, 35.5).mul(2)).add(turn))); c.assign(select(n.z.greaterThan(0.5), c, vec3(INK.r, INK.g, INK.b))); flat.assign(1); });
        If(is(M.PIXEL), () => {
            const cell = floor(p.xy.div(0.52)), wobble = mix(h1(cell.add(floor(now.mul(0.8)).mul(3.1))), h1(cell.add(floor(now.mul(0.8).add(1)).mul(3.1))), smoothstep(0, 1, fract(now.mul(0.8)))), v = mix(value, wobble, attack).toVar();
            c.assign(mix(hex(0x29bdff), hex(0x0f6fe0), step(0.24, v))); c.assign(mix(c, hex(0xffd21f), step(0.36, v))); c.assign(mix(c, hex(0xff4f9a), step(0.52, v))); c.assign(mix(c, vec3(1), step(0.72, v))); c.assign(mix(c, hex(0xff4438), step(0.9, v)));
        });
        If(is(M.POSTER), () => {
            const slot = floor(value.add(0.5)), cell = vec2(slot.mod(4), floor(slot.div(4))); flat.assign(1);
            c.assign(texture(atlas, cell.add(vec2(uv.x, float(1).sub(uv.y)).mul(0.985).add(0.0075)).div(vec2(4, 3))).rgb);
        });
        If(is(M.SCREEN), () => {
            const film = texture(atlas, vec2(uv.x, float(1).sub(uv.y)).mul(vec2(0.25, 0.3333))).r, row = floor(uv.y.mul(11)), run = now.mul(0.32).add(row.mul(0.09)), line = h1(vec2(row, floor(run))).mul(0.6).add(0.25);
            const ray = step(0.5, fract(atan(uv.y.sub(0.5).mul(0.73), uv.x.sub(0.5)).div(6.2832).mul(14).add(now.mul(0.06))));
            const words = step(0.28, h1(vec2(floor(uv.x.mul(34)), row.add(floor(run).mul(7))))).mul(step(abs(fract(uv.y.mul(11)).sub(0.5)), 0.22)).mul(step(uv.x, min(line, fract(run).mul(1.6)))).mul(step(0.05, uv.x)); flat.assign(1);
            c.assign(select(value.lessThan(0.5), mix(mix(hex(0xff4f9a), hex(0xff7ab4), ray), vec3(1), smoothstep(0.35, 0.6, film)), mix(hex(0x2b1a66), candy(row.add(floor(run))), words)));
        });
        If(is(M.METAL), () => { c.assign(mix(hex(0xff4438), hex(0xfff3e0), step(0.5, fract(p.x.add(p.y).add(p.z).div(2.4))))); c.assign(select(p.x.lessThan(-100), mix(hex(0xff7a1f), hex(0xfff3e0), step(0.5, fract(p.y.div(7)))), c)); If(p.x.greaterThan(142).and(p.x.lessThan(158)).and(p.y.greaterThan(20)), () => { c.assign(mix(hex(0xe9e6ff), hex(0x8b5cff), value)); }); });
        If(is(M.LED), () => { c.assign(candy(value.add(floor(now.mul(1.5))))); flat.assign(1); });
        If(is(M.BEACON), () => { c.assign(mix(hex(0xff4438), hex(0xffd21f), step(0, sin(now.mul(5))))); flat.assign(1); });
        If(is(M.WIRE), () => { c.assign(candy(floor(p.x.add(p.z).mul(14).add(now.mul(2.5))))); flat.assign(1); });
        If(is(M.BOOK), () => { c.assign(candy(value.mul(3).add(turn))); c.assign(select(abs(n.x).greaterThan(0.6).or(up), c, mix(c, vec3(1), step(0.5, h1(vec2(value, 4))).mul(step(0.3, uv.y)).mul(step(uv.y, 0.7))))); });
        If(is(M.TRAIN), () => { c.assign(mix(candy(floor(now.mul(0)).add(2)), CANDY[1], step(0.48, fract(p.y.div(2.1))))); });
        If(is(M.CARD), () => {
            const g = vec2(uv.x.mul(2), uv.y.mul(5)), i = floor(g.y).mul(2).add(floor(g.x)), pip = step(length(fract(g).sub(0.5).mul(vec2(1, 0.72))), 0.27).mul(step(i, value.sub(0.5)));
            c.assign(select(value.lessThan(0.5), vec3(1), select(up, mix(vec3(1), mix(hex(0xff2f4e), hex(0x1b1030), step(0.5, fract(value.mul(0.5)))), pip), vec3(1))));
        });
        If(is(M.FILM), () => {
            const f = filmFrame(uv).toVar(); flat.assign(1); c.assign(max(f.rgb.mul(1.08), hex(0x1b1030))); c.assign(mix(c, hex(0xfff3e0), f.a));
        });
        If(is(M.PERSON), () => {
            const t = texture(me, vec2(uv.x, float(1).sub(uv.y))); Discard(t.a.lessThan(0.5)); flat.assign(1);
            const grey = dot(t.rgb, vec3(0.3, 0.59, 0.11)); c.assign(mix(vec3(grey), t.rgb, 1.35).mul(1.22).add(0.02).clamp(0, 1));      // a little more colour, like everything else here
        });
        If(is(M.FUR), () => {                                                             // a proper grey and white husky, blue eyes
            c.assign(mix(hex(0x7f8fb5), vec3(1), smoothstep(0.6, 0.75, value))); c.assign(select(value.lessThan(0.15), hex(0x1b1030), c)); c.assign(mix(c, hex(0xff8fb8), step(0.5, value).mul(step(value, 0.58)))); c.assign(mix(c, hex(0x19b8ff), step(1.5, value)));
        });

        // one sun, two tones, and real shadows walked through the height map
        const lit = step(0.08, dot(n, normalize(SUN))).toVar();
        If(lit.greaterThan(0.5).and(flat.lessThan(0.5)).and(dist.lessThan(260)), () => {
            Loop(14, ({ i }) => { const t = float(i).mul(float(i)).mul(0.16).add(0.9), q = p.add(n.mul(0.25)).add(normalize(SUN).mul(t)); lit.mulAssign(step(roofAt(q.xz), q.y.add(0.35))); });
        });
        const room = p.x.greaterThan(142.5).and(p.x.lessThan(157.5)).and(p.y.greaterThan(19.9)).and(p.y.lessThan(23.7)).and(p.z.greaterThan(2)).and(p.z.lessThan(13.6));
        const station = p.z.greaterThan(49).and(p.z.lessThan(58)).and(p.y.lessThan(5.1)).and(p.x.greaterThan(66)).and(p.x.lessThan(158));
        If(room.or(station), () => { lit.assign(step(-0.2, dot(n, normalize(vec3(0.2, 0.6, 0.75))))); If(is(M.PLAIN), () => { c.assign(select(n.z.greaterThan(0.5), mix(hex(0xffd21f), hex(0xffde55), step(0.5, fract(p.x.mul(station.select(float(0.5), float(1.6)))))), select(up, hex(0xff9ccb), hex(0xfff3e0)))); }); });
        const shade = c.mul(vec3(0.66, 0.6, 0.86));
        c.assign(mix(c, mix(shade, c, lit), float(1).sub(flat))); c.assign(mix(c, vec3(1), smoothstep(0.35, 0.8, wave.x).mul(0.85)));        // the wave itself is a stroke of white
        c.assign(mix(c, hex(0xffe9f4), smoothstep(48, 260, dist).mul(above.oneMinus().mul(0.64).add(0.1))));                                                                // far things are paler
        return vec4(c, float(1).div(max(dist, 0.05)));
    })();
    return m;
}

// ink lines and the sky, in one pass over the picture
export function joyPicture({ seen, screenUV, screenSize, now, sunAt, thick }) {
    return Fn(() => {
        const c = seen.sample(screenUV).toVar(), px = vec2(1).div(screenSize).mul(thick), o = vec3(px, 0), z = abs(c.w).toVar();
        const l = seen.sample(screenUV.sub(o.xz)).toVar(), r = seen.sample(screenUV.add(o.xz)).toVar(), t = seen.sample(screenUV.sub(o.zy)).toVar(), b = seen.sample(screenUV.add(o.zy)).toVar();
        const solid = step(-0.0001, min(min(c.w, min(l.w, r.w)), min(t.w, b.w)));                                    // paper in the air has no ink around it
        const nearest = max(max(z, max(l.w, r.w)), max(t.w, b.w)).toVar(), bend = abs(l.w.add(r.w).sub(z.mul(2))).add(abs(t.w.add(b.w).sub(z.mul(2)))).div(max(nearest, 0.0008));
        const line = smoothstep(0.016, 0.06, bend).mul(smoothstep(0.0022, 0.009, nearest)).mul(solid).toVar();
        // sunburst
        const d = screenUV.sub(sunAt).mul(vec2(screenSize.x.div(screenSize.y), 1)).toVar(), a = atan(d.y, d.x), far = length(d);
        const rays = smoothstep(0.47, 0.53, abs(fract(a.div(6.2832).mul(11).add(now.mul(0.02))).sub(0.5)).mul(2)), sky = mix(hex(0x59d0ff), hex(0x9be6ff), rays).toVar();
        const face = step(far, 0.115), smile = step(abs(length(d.sub(vec2(0, 0.012))).sub(0.055)), 0.0055).mul(step(0.026, d.y)), eyes = step(length(abs(d.sub(vec2(0, -0.022))).sub(vec2(0.036, 0))), 0.0125);
        const petal = step(far, sin(a.mul(12).add(now.mul(0.6))).mul(0.014).add(0.152));
        sky.assign(mix(sky, hex(0xff9a1f), petal)); sky.assign(mix(sky, hex(0xffd21f), face)); sky.assign(mix(sky, vec3(INK.r, INK.g, INK.b), max(max(smile, eyes), step(abs(far.sub(0.115)), 0.0035))));
        const isSky = step(z, 0.0009);
        const air = c.rgb.add(sky.mul(float(1).sub(max(max(c.r, c.g), c.b).clamp(0, 1))));                       // confetti in front of open sky
        return vec4(mix(mix(c.rgb, air, isSky), hex(0x1b1030), line), 1);
    })();
}

// confetti in place of rain
export const confettiColour = candy;
