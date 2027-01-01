// The modelling kit the city is made with. No model files: every shape is written in code.
// One vertex = position(3) normal(3) data(4: material, value, u, v)

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export class Shape {
    constructor() { this.pos = []; this.nor = []; this.data = []; }

    vert(p, n, m, x, u = 0, v = 0) {
        this.pos.push(p[0], p[1], p[2]); this.nor.push(n[0], n[1], n[2]); this.data.push(m, x, u, v);
    }
    tri(a, b, c, n, m, x = 0) { this.vert(a, n, m, x); this.vert(b, n, m, x); this.vert(c, n, m, x); }
    quad(a, b, c, d, m, x = 0) {
        const n = unit(cross(sub(b, a), sub(d, a)));
        this.vert(a, n, m, x, 0, 0); this.vert(b, n, m, x, 1, 0); this.vert(c, n, m, x, 1, 1);
        this.vert(a, n, m, x, 0, 0); this.vert(c, n, m, x, 1, 1); this.vert(d, n, m, x, 0, 1);
    }
    // centre of the base, size, turn around the upright axis
    box(cx, y, cz, w, h, d, m, x = 0, turn = 0) {
        const c = Math.cos(turn), s = Math.sin(turn), a = w / 2, e = d / 2;
        const p = (i, j, k) => [cx + i * c + k * s, y + j, cz - i * s + k * c];
        const A = p(-a, 0, e), B = p(a, 0, e), C = p(a, 0, -e), D = p(-a, 0, -e);
        const E = p(-a, h, e), F = p(a, h, e), G = p(a, h, -e), H = p(-a, h, -e);
        this.quad(A, B, F, E, m, x); this.quad(B, C, G, F, m, x); this.quad(C, D, H, G, m, x);
        this.quad(D, A, E, H, m, x); this.quad(E, F, G, H, m, x); this.quad(D, C, B, A, m, x);
    }
    // a bar between two points
    bar(a, b, r0, r1, sides, m, x = 0) {
        const d = unit(sub(b, a)), u = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), w = cross(d, u);
        const ring = (c, r, k) => {
            const q = k / sides * Math.PI * 2, e = Math.cos(q) * r, f = Math.sin(q) * r;
            return [c[0] + u[0] * e + w[0] * f, c[1] + u[1] * e + w[1] * f, c[2] + u[2] * e + w[2] * f];
        };
        const back = [-d[0], -d[1], -d[2]];
        for (let k = 0; k < sides; k++) {
            const a0 = ring(a, r0, k), a1 = ring(a, r0, k + 1), b0 = ring(b, r1, k), b1 = ring(b, r1, k + 1);
            this.quad(a1, a0, b0, b1, m, x);
            if (r0 > 0.15) { this.tri(a, a0, a1, back, m, x); this.tri(b, b1, b0, d, m, x); }
        }
    }
    // draw a word, trace its outline (marching squares), give it depth. oy = baseline, height = a capital H, widest = never wider than this, bolder = extra weight so hairlines survive at a distance
    word(text, font, ox, oy, oz, height, depth, m, widest = Infinity, bolder = 0) {
        const R = 76, c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true });
        const setup = () => { g.font = font.replace("SIZE", R * 1.4 + "px"); if ("letterSpacing" in g) g.letterSpacing = 2 + bolder + "px"; };
        setup();
        const tw = Math.ceil(g.measureText(text).width) + 8, th = Math.ceil(R * 1.9);
        c.width = tw; c.height = th; setup();
        g.fillStyle = g.strokeStyle = "#fff"; g.fillText(text, 4, R * 1.45);
        if (bolder) { g.lineWidth = bolder; g.lineJoin = "round"; g.strokeText(text, 4, R * 1.45); }
        const px = g.getImageData(0, 0, tw, th).data;
        const f = (x, y) => x < 0 || y < 0 || x >= tw || y >= th ? 0 : px[(y * tw + x) * 4 + 3] / 255;
        let top = th, bot = 0, left = tw, right = 0;
        for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) if (f(i, j) > 0.5) { top = Math.min(top, j); bot = Math.max(bot, j); left = Math.min(left, i); right = Math.max(right, i); }
        const ends = [...text].map((_, i) => 4 + g.measureText(text.slice(0, i + 1)).width), letter = x => { const i = ends.findIndex(e => x < e); return i < 0 ? text.length - 1 : i; };
        const cap = g.measureText("H").actualBoundingBoxAscent, base = R * 1.45, s = Math.min(height / cap, widest / (right - left)), width = (right - left) * s;
        const P = (p, z) => [ox - width / 2 + (p[0] - left) * s, oy + (base - p[1]) * s, oz + z];
        for (let j = top - 1; j <= bot; j++) for (let i = left - 1; i <= right; i++) {
            const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], v = q.map(e => f(e[0], e[1])), poly = [], cut = [];
            for (let k = 0; k < 4; k++) {
                const n = (k + 1) % 4, a = v[k] > 0.5, b = v[n] > 0.5;
                if (a) poly.push(q[k]);
                if (a !== b) { const t = (0.5 - v[k]) / (v[n] - v[k]), e = [q[k][0] + (q[n][0] - q[k][0]) * t, q[k][1] + (q[n][1] - q[k][1]) * t]; poly.push(e); cut.push([e, a]); }
            }
            const no = letter(i);
            for (let k = 1; k < poly.length - 1; k++) {
                this.tri(P(poly[0], depth), P(poly[k + 1], depth), P(poly[k], depth), [0, 0, 1], m, no);
                this.tri(P(poly[0], 0), P(poly[k], 0), P(poly[k + 1], 0), [0, 0, -1], m, no);
            }
            if (cut.length === 2) {
                const A = cut[0][1] ? cut[0][0] : cut[1][0], B = cut[0][1] ? cut[1][0] : cut[0][0];
                this.quad(P(A, 0), P(A, depth), P(B, depth), P(B, 0), m, no);
            }
        }
        return width;
    }
    get count() { return this.pos.length / 3; }
}

export function rng(seed) {                 // mulberry32: the same city on every visit
    return () => {
        seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
