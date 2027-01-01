// The city. Units are metres: x = east, y = up, z = south (towards the first camera).
// Geometry only; world.js decides how it is heard and drawn.
import { Shape, rng } from "./kit.js";

export const M = { PLAIN: 0, WINDOWS: 1, SEA: 2, SIGN: 3, PIXEL: 4, SCREEN: 5, METAL: 6, FUR: 7, LED: 8, TRAIN: 9, CARD: 10, BEACON: 11, BOOK: 12, WIRE: 13, POSTER: 14, FILM: 15, PERSON: 16 };

// Real work, hung in the city. Order = slot in the picture atlas.
export const PICTURES = [
    "niveuler_logo.webp", "headless_kali_architecture.webp", "mendikot_paper_preview.webp", "CS50cy_final.webp",
    "NetFortress_CC.webp", "Certificate_of_Completion_Internship_at_ONGC.webp", "CS50_Cybersecurity.webp", "Cyber_Kill_Chains.jpeg",
    "OSINT.jpeg", "Offensive_Security_Operations.webp", "Reconnaissance_Enumeration_Basics.jpeg", "NIDS.webp"
];

// Limelight: the lettering of Art Deco cinemas, which Mumbai is full of
const SIGN_FONT = '400 SIZE "Limelight", "Broadway", "Arial Black", sans-serif';

// CIFAR-10 pictures are 32 by 32, and "ship" is one of its ten classes. Drawn by hand, pixel by pixel.
function ship() {
    const c = document.createElement("canvas"); c.width = c.height = 32;
    const g = c.getContext("2d", { willReadFrequently: true });
    const r = (v, x, y, w, h) => { g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, w, h); };
    r(34, 0, 0, 32, 32); r(66, 0, 22, 32, 10); r(105, 2, 27, 9, 1); r(105, 17, 29, 11, 1); r(100, 24, 25, 6, 1); r(95, 1, 24, 3, 1);
    g.fillStyle = "rgb(235,235,235)"; g.beginPath(); g.moveTo(2, 17); g.lineTo(30, 17); g.lineTo(27, 24); g.lineTo(6, 24); g.fill();
    r(150, 6, 21, 21, 1); r(205, 8, 13, 15, 4); [10, 13, 16, 19].forEach(x => r(70, x, 14, 1, 1));
    r(240, 11, 10, 9, 3); r(255, 12, 5, 3, 5); r(255, 17, 6, 3, 4); r(120, 12, 6, 3, 1); r(120, 17, 7, 3, 1);
    r(170, 26, 9, 1, 8); r(110, 10, 2, 3, 2); r(85, 7, 1, 3, 2); r(95, 15, 3, 3, 2); r(70, 13, 1, 3, 1);
    const d = g.getImageData(0, 0, 32, 32).data;
    return Array.from({ length: 1024 }, (_, i) => d[i * 4] / 255);
}

const PERSON_SHAPE = 0.293;              // width over height of bhushan_standing.webp

export function buildCity() {
    const s = new Shape(), R = rng(1986), hoardings = [];

    const building = (x, z, w, d, h, bare) => {
        s.box(x, 0, z, w, h, d, M.WINDOWS, R());
        s.box(x, h, z + d / 2 - 0.12, w, 0.9, 0.24, M.PLAIN); s.box(x, h, z - d / 2 + 0.12, w, 0.9, 0.24, M.PLAIN);
        s.box(x - w / 2 + 0.12, h, z, 0.24, 0.9, d, M.PLAIN); s.box(x + w / 2 - 0.12, h, z, 0.24, 0.9, d, M.PLAIN);
        if (bare) return;
        s.box(x + (R() - 0.5) * w * 0.4, h, z + (R() - 0.5) * d * 0.4, 3, 2.6, 2.6, M.PLAIN);          // stair head
        for (let t = 0, n = 1 + (R() * 3 | 0); t < n; t++) tank(x + (R() - 0.5) * (w - 3), h, z + (R() - 0.5) * (d - 3), 0.72);
        if (R() < 0.5) {
            const a = x + (R() - 0.5) * w * 0.7; s.bar([a, h, z], [a, h + 3.5 + R() * 3, z], 0.04, 0.03, 3, M.METAL);
            for (let t = 0; t < 4; t++) s.box(a, h + 2.6 + t * 0.28, z, 1.1 - t * 0.2, 0.04, 0.04, M.METAL);
        }
        for (let f = 3.4; f < h - 2; f += 3) if (R() < 0.7) {                                            // window shades against the rain
            const side = R() < 0.5 ? 1 : -1, sw = w * (0.35 + R() * 0.5);
            s.box(x + (R() - 0.5) * (w - sw), f + 2.05, z + side * (d / 2 + 0.3), sw, 0.1, 0.7, M.PLAIN);
        }
    };
    const tank = (x, y, z, r) => {                                                                        // the black water tank on every roof here
        s.box(x, y, z, r * 2.1, r, r * 2.1, M.PLAIN);
        s.bar([x, y + r, z], [x, y + r * 2.9, z], r, r, 14, M.METAL); s.bar([x, y + r * 2.9, z], [x, y + r * 3.3, z], r, r * 0.35, 14, M.METAL);
    };
    const hoarding = (slot, x, y, z, w, turn, link, legs = y) => {                                        // a picture on a steel frame
        const h = w * 0.75, c = Math.cos(turn), n = Math.sin(turn), at = (i, j, k) => [x + i * c + k * n, y + j, z - i * n + k * c];
        s.box(x, y - 0.25, z, w + 0.5, h + 0.5, 0.22, M.METAL, 0, turn);
        s.quad(at(-w / 2, 0, 0.13), at(w / 2, 0, 0.13), at(w / 2, h, 0.13), at(-w / 2, h, 0.13), M.POSTER, slot);
        if (legs > 0.3) [-0.4, 0, 0.4].forEach(e => { s.bar(at(e * w, -legs, -0.15), at(e * w, h, -0.15), 0.08, 0.08, 4, M.METAL); s.bar(at(e * w, -legs, -2.4), at(e * w, h * 0.7, -0.2), 0.05, 0.05, 4, M.METAL); });
        hoardings.push({ link, corners: [at(-w / 2, 0, 0.2), at(w / 2, 0, 0.2), at(w / 2, h, 0.2), at(-w / 2, h, 0.2)] });
    };

    // land, sea, sea wall
    s.quad([-70, 0, 200], [330, 0, 200], [330, 0, -330], [-70, 0, -330], M.PLAIN);
    s.quad([-900, -1.5, 500], [-70, -1.5, 500], [-70, -1.5, -700], [-900, -1.5, -700], M.SEA);
    s.quad([-70, -1.5, 200], [-70, 0, 200], [-70, 0, -330], [-70, -1.5, -330], M.PLAIN);
    for (let i = 0; i < 150; i++) {
        const a = [-72 - R() * 5, -1.6 + R() * 1.2, -150 + i * 1.8 + R()];
        for (let k = 0; k < 4; k++) { const q = R() * 6.28; s.bar(a, [a[0] + Math.cos(q) * 1.1, a[1] + R() * 2 - 0.7, a[2] + Math.sin(q) * 1.1], 0.36, 0.24, 5, M.PLAIN); }
    }

    // the roof with the name on it
    building(0, 0, 27, 13, 30, true);
    s.word("BHUSHAN", SIGN_FONT, 0, 36.45, 0, 3.95, 0.6, M.SIGN, 23.8, 4.5);
    s.word("LADGAONKAR", SIGN_FONT, 0, 31.95, 0, 3.95, 0.6, M.SIGN, 23.8, 4.5);
    for (let i = -5; i <= 5; i++) { s.box(i * 2.35, 30, -0.28, 0.14, 11, 0.14, M.METAL); s.bar([i * 2.35, 30, -4], [i * 2.35, 37.5, -0.35], 0.06, 0.06, 4, M.METAL); }
    [31.45, 35.7, 40.95].forEach(y => s.box(0, y, -0.28, 24.6, 0.14, 0.18, M.METAL));
    tank(-9.4, 30, -4.4, 0.95); tank(9.4, 30, -4.4, 0.95);
    s.bar([12.4, 30, 3.5], [12.4, 43, 3.5], 0.07, 0.04, 5, M.METAL); s.box(12.4, 43, 3.5, 0.5, 0.5, 0.5, M.BEACON);
    s.bar([-8.2, 30.9, 6.35], [-7.1, 32.25, 6.25], 0.02, 0.025, 6, M.SIGN);                                // a white cane, left leaning on the parapet
    building(8, 25, 20, 9, 31.4, true);                                                                    // the ledge where Thomas sits

    // the sea link, and an offshore rig for the ONGC summer
    const bx = -128;
    s.box(bx, 11, -60, 9, 1.1, 620, M.METAL);
    for (let i = -12; i <= 9; i++) s.box(bx, -1.5, i * 26 - 20, 3, 12.5, 2, M.PLAIN);
    for (const z of [-95, 25]) {
        for (const e of [-1, 1]) s.bar([bx + e * 8, -1.5, z], [bx + e * 1.1, 56, z], 1.25, 0.8, 4, M.PLAIN);
        s.bar([bx, 54, z], [bx, 72, z], 1.5, 0.7, 4, M.PLAIN); s.box(bx, 14, z, 15, 1.2, 1.8, M.PLAIN);
        for (let c = 1; c <= 13; c++) for (const d of [-1, 1]) for (const e of [-1, 1]) s.bar([bx + e * 0.3, 70 - c * 0.95, z], [bx + e * 4, 12, z + d * (c * 4.3 + 3)], 0.09, 0.09, 3, M.METAL);
    }
    const gx = -182, gz = -34;
    for (const [a, b] of [[-9, -7], [9, -7], [-9, 7], [9, 7]]) {
        s.bar([gx + a * 1.25, -2, gz + b * 1.25], [gx + a, 15, gz + b], 0.8, 0.8, 8, M.METAL);
        s.bar([gx + a * 1.2, 1, gz + b * 1.2], [gx - a, 14, gz + b], 0.25, 0.25, 4, M.METAL); s.bar([gx + a * 1.2, 1, gz + b * 1.2], [gx + a, 14, gz - b], 0.25, 0.25, 4, M.METAL);
    }
    s.box(gx, 15, gz, 25, 1.4, 20, M.METAL); s.box(gx - 6, 16.4, gz - 4, 9, 5, 8, M.WINDOWS, 0.4); s.box(gx + 7, 16.4, gz + 5, 7, 3.4, 6, M.METAL); s.box(gx - 9, 22.5, gz + 7, 9, 0.5, 9, M.METAL);
    for (const a of [-1, 1]) for (const b of [-1, 1]) s.bar([gx + 4 + a * 3, 16.4, gz - 3 + b * 3], [gx + 4 + a * 0.54, 47, gz - 3 + b * 0.54], 0.24, 0.16, 4, M.METAL);
    for (let k = 0; k < 9; k++) {
        const y = 16.4 + k * 3.4, a = 3 * (1 - 0.82 * k / 9), b = 3 * (1 - 0.82 * (k + 1) / 9);
        for (const [p, q, r, t] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) s.bar([gx + 4 + p * a, y, gz - 3 + q * a], [gx + 4 + r * b, y + 3.4, gz - 3 + t * b], 0.1, 0.1, 3, M.METAL);
    }
    s.bar([gx + 12, 16, gz - 9], [gx + 27, 31, gz - 18], 0.28, 0.2, 4, M.METAL); s.box(gx + 27, 31, gz - 18, 1.1, 1.6, 1.1, M.BEACON, 1);
    s.box(gx + 4, 47, gz - 3, 0.7, 0.7, 0.7, M.BEACON);
    building(-60, -6, 12, 12, 13, true); hoarding(4, -60, 15.4, -5, 8.4, 0.95, "netfortress", 2.4);
    building(-61, -32, 11, 11, 10, true); hoarding(5, -61, 12.6, -32, 7.8, 0.85, "ongc", 2.6);

    // the picture made of 1,024 blocks
    building(44, -62, 24, 12, 24, true);
    const px = ship();
    for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { const L = px[j * 32 + i]; s.box(44 + (i - 15.5) * 0.52, 26 + (31 - j) * 0.52, -58 + L * 0.5, 0.47, 0.47, 0.3 + L * 1.1, M.PIXEL, L); }
    for (let i = -3; i <= 3; i++) { s.box(44 + i * 2.7, 24, -59, 0.16, 19, 0.16, M.METAL); s.bar([44 + i * 2.7, 24, -64], [44 + i * 2.7, 38, -59.1], 0.07, 0.07, 4, M.METAL); }

    // the single-screen cinema
    const cx = 96, cz = -58;
    s.box(cx, 0, cz - 9, 34, 25, 16, M.PLAIN); s.box(cx, 25, cz - 9, 30, 2, 14, M.PLAIN); s.box(cx, 27, cz - 9, 24, 2, 12, M.PLAIN);
    s.box(cx, 9, cz - 0.9, 23.2, 17, 0.5, M.METAL);
    s.quad([cx - 11, 9.4, cz - 0.55], [cx + 11, 9.4, cz - 0.55], [cx + 11, 25.4, cz - 0.55], [cx - 11, 25.4, cz - 0.55], M.SCREEN, 0);
    hoardings.push({ link: "niveuler", corners: [[cx - 11, 9.4, cz - 0.5], [cx + 11, 9.4, cz - 0.5], [cx + 11, 25.4, cz - 0.5], [cx - 11, 25.4, cz - 0.5]] });
    s.box(cx, 5.6, cz + 2.2, 30, 1.5, 6, M.PLAIN); s.box(cx, 7.1, cz + 5, 30, 0.2, 0.3, M.METAL);
    for (let i = -4; i <= 4; i++) if (i) s.bar([cx + i * 3.4, 0, cz + 4.4], [cx + i * 3.4, 5.6, cz + 4.4], 0.34, 0.34, 10, M.PLAIN);
    for (let i = -3; i <= 3; i++) s.box(cx + i * 4, 0.2, cz - 0.9, 2.6, 4.4, 0.16, M.METAL);
    for (let i = 0; i < 46; i++) s.box(cx - 14.8 + i * 0.66, 6.2, cz + 5.25, 0.22, 0.22, 0.1, M.LED, i);
    for (const e of [-1, 1]) { s.box(cx + e * 15.4, 8, cz - 0.4, 2.2, 21, 1.6, M.PLAIN); for (let k = 0; k < 6; k++) s.box(cx + e * 15.4, 9.5 + k * 3.2, cz + 0.45, 1.5, 2.3, 0.15, M.METAL); }

    // one room. It is dry in here, so only the machines give it away
    const hx = 150, hy = 20, hz = 8, ty = hy + 0.78, tz = hz - 3.9;
    s.box(hx, 0, hz, 15, hy - 0.3, 11, M.WINDOWS, 0.3); s.box(hx, hy - 0.3, hz, 15, 0.3, 11, M.PLAIN);
    for (const [x, y, w, h] of [[0, 0, 2.4, 3.6], [-5.35, 0, 4.3, 3.6], [5.35, 0, 4.3, 3.6], [0, 0, 15, 1.15], [0, 2.75, 15, 0.85]]) s.box(hx + x, hy + y, hz - 5.35, w, h, 0.3, M.PLAIN);
    for (let i = -9; i <= 9; i++) if (Math.abs(i) > 3) s.box(hx + i * 0.36, hy + 1.15, hz - 5.2, 0.05, 1.6, 0.05, M.METAL);
    for (const e of [-7.35, 7.35]) s.box(hx + e, hy, hz, 0.3, 3.6, 11, M.PLAIN);
    s.box(hx, hy + 3.6, hz, 15, 0.3, 11, M.PLAIN);
    s.box(hx, ty - 0.06, tz, 7.4, 0.06, 1.5, M.PLAIN);
    for (const x of [-3.5, -1.2, 1.2, 3.5]) for (const z of [-0.6, 0.6]) s.box(hx + x, hy, tz + z, 0.07, 0.72, 0.07, M.METAL);
    for (let i = 0; i < 9; i++) s.box(hx - 2.6 + (R() - 0.5) * 0.12, ty + i * 0.085, tz + 0.02, 0.62 - R() * 0.1, 0.078, 0.84 - R() * 0.1, M.BOOK, i, (R() - 0.5) * 0.35);
    for (let i = 0; i < 6; i++) s.box(hx - 1.86 + (R() - 0.5) * 0.1, ty + i * 0.07, tz + 0.1, 0.56, 0.064, 0.76, M.BOOK, i + 9, 0.35 + (R() - 0.5) * 0.3);
    s.box(hx - 0.1, ty, tz + 0.1, 0.98, 0.035, 0.7, M.METAL, 1, 0.1); s.box(hx - 0.1, ty + 0.037, tz + 0.1, 0.98, 0.022, 0.7, M.METAL, 1, 0.1);   // the Kali laptop, lid closed
    s.box(hx + 0.33, ty + 0.01, tz + 0.43, 0.06, 0.016, 0.02, M.LED, 90, 0.1);
    s.bar([hx - 0.55, ty + 0.03, tz - 0.28], [hx - 0.75, ty + 0.01, tz - 0.72], 0.012, 0.012, 5, M.WIRE);
    s.box(hx + 2, ty, tz - 0.1, 0.13, 0.42, 0.1, M.METAL); s.box(hx + 2, ty, tz - 0.1, 0.5, 0.02, 0.34, M.METAL); s.box(hx + 2, ty + 0.32, tz - 0.02, 1.35, 0.8, 0.035, M.METAL);
    s.quad([hx + 1.36, ty + 0.35, tz + 0.02], [hx + 2.64, ty + 0.35, tz + 0.02], [hx + 2.64, ty + 1.09, tz + 0.02], [hx + 1.36, ty + 1.09, tz + 0.02], M.SCREEN, 1);
    s.box(hx + 2, ty, tz + 0.42, 0.92, 0.025, 0.28, M.METAL);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 13; i++) s.box(hx + 1.6 + i * 0.066, ty + 0.025, tz + 0.33 + j * 0.063, 0.053, 0.012, 0.05, M.CARD, 0);
    s.box(hx + 2.98, ty, tz + 0.1, 0.3, 0.045, 0.2, M.METAL, 0, -0.2); s.box(hx + 3.08, ty + 0.045, tz + 0.17, 0.025, 0.008, 0.025, M.LED, 91);       // the drive that remembers
    s.bar([hx + 2.84, ty + 0.02, tz + 0.1], [hx + 2.5, ty + 0.02, tz - 0.05], 0.012, 0.012, 5, M.WIRE);
    s.bar([hx + 1.05, ty, tz + 0.45], [hx + 1.05, ty + 0.13, tz + 0.45], 0.05, 0.062, 12, M.METAL);                                                  // chai
    hoarding(1, hx - 0.05, hy + 1.72, hz - 5.16, 1.7, 0, "kali", 0);

    // four hands of Mendikot on a terrace table
    const mx = 206, mz = -34, my = 20;
    building(mx, mz, 18, 15, my, true);
    s.bar([mx, my, mz], [mx, my + 0.74, mz], 0.12, 0.09, 8, M.METAL); s.bar([mx, my + 0.74, mz], [mx, my + 0.8, mz], 1.25, 1.25, 40, M.PLAIN);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, x = mx + Math.cos(a) * 1.95, z = mz + Math.sin(a) * 1.95; s.bar([x, my, z], [x, my + 0.46, z], 0.27, 0.27, 14, M.PLAIN); }
    for (let k = 0; k < 4; k++) for (let i = 0; i < 7; i++) {                                              // each hand is a fan
        const a = k * Math.PI / 2 + (i - 3) * 0.17; s.box(mx + Math.sin(a) * 0.84, my + 0.803 + i * 0.006, mz + Math.cos(a) * 0.84, 0.2, 0.004, 0.3, M.CARD, 1 + (i * 5 + k * 3) % 13, a);
    }
    for (let i = 0; i < 4; i++) s.box(mx + Math.sin(i * 1.7) * 0.13, my + 0.803 + i * 0.006, mz + Math.cos(i * 1.7) * 0.13, 0.2, 0.004, 0.3, M.CARD, 10, i * 1.62 + 0.3);   // the trick: four tens
    hoarding(2, mx + 1.6, my + 0.95, mz - 6.4, 4.0, -0.12, "mendikot", 0.95);

    // the railway, its platform, and what is pinned up there
    const rz = 62;
    for (let i = -60; i < 320; i += 0.9) s.box(i, 0, rz, 0.26, 0.18, 2.7, M.PLAIN);
    for (const d of [-0.84, 0.84]) s.box(130, 0.18, rz + d, 400, 0.16, 0.08, M.METAL);
    for (let i = -40; i < 320; i += 26) { s.box(i, 0, rz + 3.4, 0.3, 7.6, 0.3, M.METAL); s.bar([i, 7.2, rz + 3.4], [i, 6.5, rz - 0.5], 0.07, 0.07, 4, M.METAL); }
    for (const y of [6.3, 7]) s.bar([-60, y, rz], [330, y, rz], 0.03, 0.03, 3, M.METAL);
    s.box(112, 0, rz - 8.4, 90, 1.1, 7.4, M.PLAIN);
    for (let i = 0; i < 9; i++) { s.box(59.25 + i * 12.3, 1.1, rz - 10.6, 0.3, 4.1, 0.3, M.METAL); s.bar([59.25 + i * 12.3, 3.9, rz - 10.6], [59.25 + i * 12.3, 5, rz - 6.2], 0.08, 0.08, 4, M.METAL); }
    s.box(112, 5.1, rz - 9, 90, 0.12, 7, M.METAL); s.box(112, 1.1, rz - 12, 90, 4, 0.2, M.PLAIN);
    [[7, "killchain"], [8, "osint"], [6, "cs50"], [3, "cve"], [9, "offsec"], [10, "recon"]].forEach(([slot, link], i) => hoarding(slot, 90 + i * 4.1, 2.05, rz - 11.8, 3.3, 0, link, 0));
    for (let i = 0; i < 3; i++) { s.box(74 + i * 5, 1.1, rz - 10, 3.2, 0.5, 0.6, M.PLAIN); s.box(74 + i * 5, 1.6, rz - 10.3, 3.2, 0.5, 0.08, M.PLAIN); }

    // everything else, kept clear of the lines of sight
    const keep = [[-16, -9, 22, 46], [28, -72, 60, -16], [72, -78, 120, -10], [138, -1, 162, 34], [192, -46, 222, -14], [-70, 44, 330, 92], [-70, -48, -18, 36]];
    for (let X = -58; X < 300; X += 17) for (let Z = -320; Z < 150; Z += 17) {
        const x = X + (R() - 0.5) * 5, z = Z + (R() - 0.5) * 5, w = 9 + R() * 5, d = 9 + R() * 5, far = Math.max(0, (-Z - 90) / 200);
        let h = 7 + R() * 15 + (R() < 0.12 + far * 0.3 ? 14 + R() * 42 * (0.25 + far) : 0);
        if (keep.some(b => x + w / 2 > b[0] && x - w / 2 < b[2] && z + d / 2 > b[1] && z - d / 2 < b[3])) continue;
        if (Z > -80 && Z < 60) h = Math.min(h, 20);
        if (Z > 86) h = Math.min(h, 13);
        building(x, z, w, d, h);
    }

    // a local train: six coaches, doors open, as they always are
    const t = new Shape();
    for (let k = 0; k < 6; k++) {
        const o = k * 21.4;
        t.box(o, 1.05, 0, 20.6, 0.5, 3.1, M.TRAIN); t.box(o, 3.7, 0, 20.6, 0.5, 3.1, M.TRAIN); t.box(o, 4.2, 0, 20, 0.16, 2.4, M.TRAIN);
        for (const z of [-1.5, 1.5]) {
            for (let j = 0; j <= 20; j++) if (![4, 5, 15, 16].includes(j)) t.box(o - 10.2 + j * 1.02, 1.55, z, 0.24, 2.15, 0.1, M.TRAIN);
            for (const [a, b] of [[-10.3, -6.6], [-4.6, 4.6], [6.6, 10.3]]) { t.box(o + (a + b) / 2, 1.55, z, b - a, 0.85, 0.1, M.TRAIN); for (let j = 0; j < 3; j++) t.box(o + (a + b) / 2, 2.6 + j * 0.26, z, b - a, 0.035, 0.05, M.TRAIN); }
            for (const e of [-5.6, 5.6]) t.box(o + e, 1.55, z * 0.9, 0.05, 2.15, 0.05, M.TRAIN);
        }
        for (const e of [-10.3, 10.3]) t.box(o + e, 1.5, 0, 0.1, 2.3, 3, M.TRAIN);
        for (const e of [-7.5, -5.2, 5.2, 7.5]) for (const d of [-0.84, 0.84]) t.bar([o + e, 0.72, d - 0.07], [o + e, 0.72, d + 0.07], 0.44, 0.44, 14, M.TRAIN);
        for (let i = 0; i < 9; i++) t.box(o - 8.6 + i * 2.15, 3.55, 0, 0.9, 0.05, 0.16, M.LED, 95);
    }
    for (const z of [-0.9, 0.9]) t.box(-10.4, 1.9, z, 0.1, 0.34, 0.34, M.LED, 96);

    // a loop of film for the person on the roof: frames from the original film photo. [radius, height, how high, tilt back, tilt sideways]
    const film = [[2.08, 0.66, 2.42, 0.2, 0.1]].map(([r, h, y, tilt, lean]) => {
        const f = new Shape(), n = 120;
        for (let i = 0; i < n; i++) {
            const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, p = (q, up) => [Math.sin(q) * r, y + up - Math.cos(q) * r * tilt + Math.sin(q) * r * lean, Math.cos(q) * r];
            const A = p(a, 0), B = p(b, 0), C = p(b, h), D = p(a, h), nn = [Math.sin((a + b) / 2), 0, Math.cos((a + b) / 2)];
            f.vert(A, nn, M.FILM, r, i / n, 0); f.vert(B, nn, M.FILM, r, (i + 1) / n, 0); f.vert(C, nn, M.FILM, r, (i + 1) / n, 1);
            f.vert(A, nn, M.FILM, r, i / n, 0); f.vert(C, nn, M.FILM, r, (i + 1) / n, 1); f.vert(D, nn, M.FILM, r, i / n, 1);
        }
        return f;
    });
    const person = new Shape(), tall = 5.1, half = tall * PERSON_SHAPE / 2;
    person.quad([-half, 0, 0], [half, 0, 0], [half, tall, 0], [-half, tall, 0], M.PERSON);

    return { still: s, train: t, hoardings, film, person };
}

// How high is the first thing a raindrop meets, for every 35 cm of the city? (seen from straight above)
export const MAP = { x0: -104, z0: -134, w: 1056, h: 704, cell: 0.35 };
export function heightMap(shape) {
    const { x0, z0, w, h, cell } = MAP, out = new Float32Array(w * h).fill(-1.5), P = shape.pos;
    for (let i = 0; i < P.length; i += 9) {
        const ax = (P[i] - x0) / cell, az = (P[i + 2] - z0) / cell, bx = (P[i + 3] - x0) / cell, bz = (P[i + 5] - z0) / cell, cx = (P[i + 6] - x0) / cell, cz = (P[i + 8] - z0) / cell;
        const area = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
        if (Math.abs(area) < 1e-4) continue;
        const i0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), i1 = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx) - 0.5));
        const j0 = Math.max(0, Math.ceil(Math.min(az, bz, cz) - 0.5)), j1 = Math.min(h - 1, Math.floor(Math.max(az, bz, cz) - 0.5));
        for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) {
            const x = k + 0.5, z = j + 0.5;
            const u = ((bx - x) * (cz - z) - (bz - z) * (cx - x)) / area, v = ((cx - x) * (az - z) - (cz - z) * (ax - x)) / area;
            if (u < -1e-3 || v < -1e-3 || u + v > 1.001) continue;
            const y = u * P[i + 1] + v * P[i + 4] + (1 - u - v) * P[i + 7];
            if (y > out[j * w + k]) out[j * w + k] = y;
        }
    }
    return out;
}
