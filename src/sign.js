// The name, letter by letter, hung from a rail like the sign on the roof. Push it and it swings.
export function hangSign(box, rows, calm) {
    const letters = [];
    box.innerHTML = rows.map(row => `<div class="rail">${[...row].map(c => `<span class="letter"><i></i><b>${c}</b></span>`).join("")}</div>`).join("");
    box.querySelectorAll(".letter").forEach((el, i) => { el.style.setProperty("--n", i); letters.push({ el, a: 0, v: 0, drop: 1, i }); });
    let running = false, seen = false, last = 0, mx = 0, t0 = 0;

    function frame(t) {
        const dt = Math.min(0.033, (t - last) / 1000 || 0.016); last = t; let busy = false;
        for (const l of letters) {
            const wind = Math.sin(t / 1400 + l.i * 0.7) * 0.22 + Math.sin(t / 530 + l.i * 1.9) * 0.1;
            l.v += (-26 * l.a - 1.5 * l.v + wind) * dt; l.a += l.v * dt;
            const k = Math.max(0, Math.min(1, (t - t0 - l.i * 45) / 620)), fall = k === 1 ? 0 : 1 - (1 - Math.pow(1 - k, 3)) * (1 + Math.sin(k * 9) * 0.08 * (1 - k));
            l.el.style.transform = `translateY(${(-130 * fall).toFixed(2)}%) rotate(${l.a.toFixed(4)}rad)`; l.el.style.opacity = k > 0 ? 1 : 0; busy = true;
        }
        if (busy && seen && running) requestAnimationFrame(frame); else running = false;
    }
    function go() { if (!running && seen && !calm()) { running = true; last = 0; requestAnimationFrame(t => { if (!t0) t0 = t; frame(t); }); } }
    new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen && !calm()) go(); else if (seen) letters.forEach(l => { l.el.style.transform = ""; l.el.style.opacity = 1; }); }).observe(box);
    box.addEventListener("pointermove", e => {
        const push = Math.max(-60, Math.min(60, e.clientX - mx)); mx = e.clientX; if (Math.abs(push) > 55) return;
        for (const l of letters) { const r = l.el.getBoundingClientRect(), near = Math.hypot(e.clientX - (r.x + r.width / 2), (e.clientY - (r.y + r.height / 2)) * 0.7); if (near < 90) l.v += push * 0.045 * (1 - near / 90); }
    });
    box.addEventListener("pointerdown", e => { const el = e.target.closest(".letter"), l = letters.find(x => x.el === el); if (l) letters.forEach(o => { const d = o.i - l.i; if (Math.abs(d) < 5 && o.el.parentNode === el.parentNode) o.v += (d === 0 ? 7 : Math.sign(d) * 5 / (1 + Math.abs(d))); }); });
    return { go, still() { running = false; letters.forEach(l => { l.el.style.transform = ""; l.el.style.opacity = 1; }); } };
}
