// Thomas, sitting. A sculpture written as distances, then skinned with surface nets.
import { Shape } from "./kit.js";

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
function ball(p, c, r) {
    const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2];
    const k0 = Math.hypot(x, y, z), k1 = Math.hypot(x / r[0], y / r[1], z / r[2]);
    return k1 ? k0 * (k0 - 1) / k1 : -Math.min(...r);
}
function limb(p, a, b, r0, r1) {
    const b0 = b[0] - a[0], b1 = b[1] - a[1], b2 = b[2] - a[2], x = p[0] - a[0], y = p[1] - a[1], z = p[2] - a[2];
    const h = Math.max(0, Math.min(1, (x * b0 + y * b1 + z * b2) / (b0 * b0 + b1 * b1 + b2 * b2)));
    return Math.hypot(x - b0 * h, y - b1 * h, z - b2 * h) - (r0 + (r1 - r0) * h);
}

function body(p) {
    const q = [Math.abs(p[0]), p[1], p[2]];
    let d = limb(p, [0, 0.24, -0.13], [0, 0.56, 0.05], 0.205, 0.165);
    d = smin(d, ball(q, [0.15, 0.17, -0.1], [0.115, 0.175, 0.2]), 0.08);              // haunches
    d = smin(d, ball(p, [0, 0.52, 0.12], [0.15, 0.2, 0.13]), 0.08);                   // chest
    d = smin(d, limb(p, [0, 0.58, 0.07], [0, 0.76, 0.12], 0.155, 0.12), 0.08);        // ruff
    d = smin(d, limb(q, [0.085, 0.44, 0.15], [0.085, 0.05, 0.2], 0.06, 0.042), 0.05); // front legs
    d = smin(d, ball(q, [0.087, 0.036, 0.235], [0.05, 0.036, 0.075]), 0.03);
    return smin(d, ball(q, [0.19, 0.036, 0.1], [0.055, 0.036, 0.115]), 0.04);         // back feet
}
const nose = p => ball(p, [0, -0.03, 0.268], [0.025, 0.018, 0.016]);
function head(p) {
    const q = [Math.abs(p[0]), p[1], p[2]];
    let d = ball(p, [0, 0.02, 0], [0.142, 0.125, 0.135]);
    d = smin(d, ball(q, [0.085, -0.035, 0.025], [0.07, 0.075, 0.085]), 0.06);         // cheeks
    d = smin(d, limb(p, [0, -0.02, 0.09], [0, -0.045, 0.235], 0.066, 0.042), 0.05);   // muzzle
    d = smin(d, limb([q[0], q[1], (q[2] + 0.02) * 1.9], [0.083, 0.1, 0], [0.108, 0.262, 0], 0.056, 0.006), 0.03); // ears
    return smin(d, nose(p), 0.025);
}
function tail(p) {                                                                     // the husky curl
    let d = 9, a = [0, 0, 0];
    for (let i = 1; i <= 9; i++) {
        const t = i / 9, ang = -1.65 + t * 4.3, r = 0.2 - t * 0.085, b = [0.05 * t, 0.17 + Math.sin(ang) * r, -0.08 - Math.cos(ang) * r];
        const w = e => 0.045 + 0.035 * Math.sin(Math.min(1, e) * 3);
        d = smin(d, limb(p, a, b, w(t), w(t + 0.1)), 0.03); a = b;
    }
    return d;
}
function face(p) {                                                                     // how brightly each part of the face answers
    const x = Math.abs(p[0]);
    if (nose(p) < 0.006) return 0.05;
    if (Math.hypot(x - 0.058, p[1] - 0.045, (p[2] - 0.118) * 0.6) < 0.018) return 2;   // eyes
    if (p[1] > 0.1 && p[2] > -0.02 && x > 0.05) return 0.55;                           // inner ears
    if (Math.hypot(x - 0.05, p[1] - 0.088) < 0.026) return 1;                          // the eyebrows
    return (p[2] > 0.03 && p[1] < (x < 0.03 ? 0.065 : 0.035)) || (x > 0.11 && p[1] < 0.03) ? 1 : 0.26;
}

function skin(f, lo, hi, n, shade, material) {
    const s = [0, 1, 2].map(k => (hi[k] - lo[k]) / n), N = n + 1, F = new Float32Array(N ** 3), V = new Int32Array(n ** 3).fill(-1), P = [];
    const id = (a, b, c) => (c * N + b) * N + a, at = (a, b, c) => [lo[0] + a * s[0], lo[1] + b * s[1], lo[2] + c * s[2]];
    for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) F[id(i, j, k)] = f(at(i, j, k));
    for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        let c = 0, x = 0, y = 0, z = 0;
        for (let e = 0; e < 12; e++) {
            const ax = e >> 2, A = [0, 0, 0]; A[(ax + 1) % 3] = e & 1; A[(ax + 2) % 3] = (e >> 1) & 1;
            const B = A.slice(); B[ax] = 1;
            const a = F[id(i + A[0], j + A[1], k + A[2])], b = F[id(i + B[0], j + B[1], k + B[2])];
            if ((a < 0) !== (b < 0)) { const t = a / (a - b); x += A[0] + (B[0] - A[0]) * t; y += A[1] + (B[1] - A[1]) * t; z += A[2] + (B[2] - A[2]) * t; c++; }
        }
        if (c) { V[(k * n + j) * n + i] = P.length; P.push(at(i + x / c, j + y / c, k + z / c)); }
    }
    const h = 0.004, normals = P.map(p => {
        const g = [0, 1, 2].map(k => { const a = p.slice(), b = p.slice(); a[k] += h; b[k] -= h; return f(a) - f(b); }), l = Math.hypot(...g) || 1;
        return g.map(e => e / l);
    });
    const out = new Shape();
    for (let k = 1; k < n; k++) for (let j = 1; j < n; j++) for (let i = 1; i < n; i++) for (let d = 0; d < 3; d++) {
        const D = [0, 0, 0], u = [0, 0, 0], r = [0, 0, 0]; D[d] = u[(d + 1) % 3] = r[(d + 2) % 3] = 1;
        const f0 = F[id(i, j, k)], f1 = F[id(i + D[0], j + D[1], k + D[2])];
        if ((f0 < 0) === (f1 < 0)) continue;
        const q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(o => V[((k - o[0] * u[2] - o[1] * r[2]) * n + (j - o[0] * u[1] - o[1] * r[1])) * n + (i - o[0] * u[0] - o[1] * r[0])]);
        if (Math.min(...q) < 0) continue;
        for (const e of f0 < 0 ? [0, 1, 2, 0, 2, 3] : [2, 1, 0, 3, 2, 0]) out.vert(P[q[e]], normals[q[e]], material, shade(P[q[e]]));
    }
    return out;
}

export function sculptThomas(material) {
    return {
        body: skin(body, [-0.3, -0.02, -0.4], [0.3, 0.94, 0.36], 40, p => p[2] > 0.06 || p[1] < 0.1 ? 1 : 0.32, material),
        head: skin(head, [-0.22, -0.18, -0.2], [0.22, 0.33, 0.32], 44, face, material),
        tail: skin(tail, [-0.16, -0.14, -0.42], [0.2, 0.5, 0.22], 28, p => p[1] > 0.2 ? 0.9 : 0.35, material)
    };
}
