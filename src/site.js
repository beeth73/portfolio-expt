// The page on top of the world: sheets, braille, Thomas's talk, sound, plain mode.
import { PLACES } from "./places.js";
import { QUOTES } from "./quotes.js";
import { ABOUT, BACK, HELLO, RULES, TOUR, WRITING } from "./thomas-lines.js";
import { createAudio } from "./audio.js";
import { hangSign } from "./sign.js";

const $ = id => document.getElementById(id), root = document.documentElement, calm = matchMedia("(prefers-reduced-motion: reduce)");
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
// motion: your choice here wins, then the setting of your computer
const still = { get matches() { const m = store.get("motion"); return m ? m === "off" : calm.matches; } };
let joy = root.classList.contains("joy");
const sections = [...document.querySelectorAll("[data-place]")];

/* ── titles in braille (uncontracted), raised on the paper ── */
const DOTS = { a: "1", b: "12", c: "14", d: "145", e: "15", f: "124", g: "1245", h: "125", i: "24", j: "245", k: "13", l: "123", m: "134", n: "1345", o: "135", p: "1234", q: "12345", r: "1235", s: "234", t: "2345", u: "136", v: "1236", w: "2456", x: "1346", y: "13456", z: "1356", "-": "36", "#": "3456", "^": "6" };
function braille(text) {
    const cells = [];
    let digits = false;
    for (const ch of text) {
        if (/\d/.test(ch)) { if (!digits) cells.push(DOTS["#"]); cells.push(DOTS["abcdefghij"[(+ch + 9) % 10]]); digits = true; continue; }
        if (digits && /[a-j]/i.test(ch)) cells.push("56");                     // letter sign: this is not another digit
        digits = false;
        if (/[A-Z]/.test(ch)) cells.push(DOTS["^"]);
        cells.push(ch === " " ? "" : DOTS[ch.toLowerCase()] || "");
    }
    let dots = "";
    cells.forEach((cell, i) => { for (const d of cell) { const n = +d - 1, x = i * 15 + (n > 2 ? 6 : 0) + 3, y = (n % 3) * 6.2 + 3; dots += `<circle cx="${x + 0.5}" cy="${y + 0.8}" r="2.3" fill="#6f6c66"/><circle cx="${x}" cy="${y}" r="2.1" fill="#d6d3cc"/><circle cx="${x - 0.45}" cy="${y - 0.5}" r="1.15" fill="#fff"/>`; } });
    return `<svg class="braille" viewBox="0 0 ${cells.length * 15} 19" preserveAspectRatio="xMinYMid meet" aria-hidden="true" focusable="false">${dots}</svg>`;
}
document.querySelectorAll(".sheet > h2").forEach(h => h.insertAdjacentHTML("beforebegin", braille(h.textContent)));

/* ── menu ── */
const menu = $("menu"); menu.hidden = !matchMedia("(max-width: 760px)").matches;
matchMedia("(max-width: 760px)").addEventListener("change", e => { menu.hidden = !e.matches; menu.setAttribute("aria-expanded", "false"); });
const setMenu = open => menu.setAttribute("aria-expanded", String(open));
menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
$("nav").addEventListener("click", e => { if (e.target.closest("a")) setMenu(false); });
addEventListener("keydown", e => { if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") { setMenu(false); menu.focus(); } });

/* ── pictures ── */
const picture = $("picture");
function openPicture(button) {
    $("picture-title").textContent = button.dataset.title; picture.querySelector("p").textContent = button.dataset.text || "";
    const img = picture.querySelector("img"); img.src = "./images/" + button.dataset.picture; img.alt = button.dataset.alt || "Certificate: " + button.dataset.title; picture.showModal();
}
document.querySelectorAll("[data-picture]").forEach(b => b.addEventListener("click", () => openPicture(b)));
for (const d of document.querySelectorAll("dialog")) d.addEventListener("click", e => { if (e.target === d) d.close(); });

/* ── videos: nothing is asked of YouTube until someone presses play ── */
function video(id, title) {
    const f = document.createElement("iframe");
    f.title = title; f.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture"; f.allowFullscreen = true; f.referrerPolicy = "strict-origin-when-cross-origin";
    f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&playsinline=1&rel=0`; return f;
}
document.querySelectorAll(".film").forEach(box => box.querySelector("button").addEventListener("click", () => { const f = video(box.dataset.video, box.dataset.title); box.replaceChildren(f); f.focus(); }));
$("red").addEventListener("click", () => { $("prank").querySelector("div").replaceChildren(video("dQw4w9WgXcQ", "Music video (YouTube)")); $("prank").showModal(); });
$("prank").addEventListener("close", () => $("prank").querySelector("div").replaceChildren());

/* ── Credly frames arrive without a name; give them one ── */
document.querySelectorAll(".badge").forEach(b => new MutationObserver((_, o) => { const f = b.querySelector("iframe"); if (f) { f.title = b.dataset.badgeTitle; o.disconnect(); } }).observe(b, { childList: true, subtree: true }));

/* ── quote, chosen by the second you arrived, and my clock ── */
{
    const t = new Date(), asked = new URLSearchParams(location.search).get("q");
    const i = /^[1-9]\d*$/.test(asked || "") ? (+asked - 1) % QUOTES.length : (t.getHours() * 3600 + t.getMinutes() * 60 + t.getSeconds()) % QUOTES.length, q = QUOTES[i];
    $("quote").textContent = `“${q.text}”${q.source ? ` ${q.source}` : ""}`;
    const tick = () => {
        const d = new Date(), ahead = 330 + d.getTimezoneOffset(), h = Math.floor(Math.abs(ahead) / 60), m = Math.abs(ahead) % 60;
        $("clock").textContent = d.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" });
        $("delta").textContent = ahead ? `, ${h ? h + " h" : ""}${h && m ? " " : ""}${m ? m + " min" : ""} ${ahead > 0 ? "ahead of" : "behind"} you` : "";
    };
    tick(); setInterval(tick, 10000);
}

/* ── state ── */
let world = null, loading = null, shown = -1, before = 0, indoors = false, moving = false, mapped = false, riding = 0;
const flat = () => root.classList.contains("flat"), canvas = $("world"), audio = createAudio(), status = $("status");
const ease = t => t * t * (3 - 2 * t), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), wait = ms => new Promise(r => setTimeout(r, ms));

/* ── every section has a window on its place in the city. The flat page shows it, and the city itself appears in the one you are reading ── */
const windows = sections.map((s, i) => {
    const w = document.createElement("div"); w.className = "window";
    w.innerHTML = `<img alt="" loading="lazy"><button type="button">Step inside<span class="sr">: ${PLACES[i].name}</span></button>`;
    s.prepend(w); w.addEventListener("click", () => openCity(i)); return w;
});
const dress = () => windows.forEach((w, i) => { w.firstChild.src = `./places/${joy ? "day" : "night"}-${PLACES[i].id}.webp`; });
const sign = hangSign($("sign"), ["BHUSHAN", "LADGAONKAR"], () => still.matches);

/* ── where are we? ── */
function placeNow() {
    const vh = innerHeight;
    if (flat()) { let best = 0, near = 1e9; windows.forEach((w, i) => { const r = w.getBoundingClientRect(), d = Math.abs(r.y + r.height / 2 - vh * 0.45); if (d < near) { near = d; best = i; } }); return best; }
    let p = 0;
    for (let i = 1; i < sections.length; i++) p += ease(clamp((vh * 0.5 - sections[i].getBoundingClientRect().top) / (vh * 1.25) + 0.5));
    return p;
}
const topOf = el => { const sheet = el.matches("section") ? el.querySelector(".sheet") : el; return el.id === "top" ? 0 : scrollY + sheet.getBoundingClientRect().top - Math.max(84, (innerHeight - 56 - sheet.offsetHeight) / 2); };
const stopOf = el => sections.indexOf(el.closest("[data-place]"));

function goTo(el, how) {                                                      // in the city this is one flight; on the flat page, a scroll
    if (flat()) return (el.matches("section") ? el : el.closest("section") === el.parentNode ? el : el).scrollIntoView({ behavior: still.matches ? "instant" : "smooth", block: "start" });
    const to = stopOf(el), near = shown === to && !mapped;
    if (!world || still.matches || how === "instant" || near) { if (mapped) setMap(false, true); scrollTo({ top: topOf(el), behavior: near && !still.matches && how !== "instant" ? "smooth" : "instant" }); return; }
    const arrive = world.depart(); if (mapped) setMap(false, true); scrollTo({ top: topOf(el), behavior: "instant" }); arrive(to);
}
document.addEventListener("click", e => {
    const a = e.target.closest?.('a[href^="#"]'); if (!a) return;
    const to = document.querySelector(a.getAttribute("href")); if (!to || to.id === "main") return;
    e.preventDefault(); stopRide(); goTo(to);
    const title = to.querySelector("h1, h2, h3") || to; title.tabIndex = -1; title.focus({ preventScroll: true });             // the keyboard goes along
    history.replaceState(null, "", a.getAttribute("href"));
});

/* ── Thomas talks ── */
const bubble = $("bubble"), heard = new Set(); let talking = 0, quiet = 0;
const fresh = list => { const l = (list || []).filter(x => !heard.has(x)); return l[Math.floor(Math.random() * l.length)]; };
const about = topic => topic === "blog" ? WRITING : (RULES.find(([re]) => re.test(topic)) || [])[1];
function say(line) {
    if (!line || !world || flat() || mapped) return;
    heard.add(line); bubble.textContent = line; bubble.hidden = false; talking = performance.now() + 2200 + line.length * 58;
    if (still.matches) { placeBubble(); clearTimeout(quiet); quiet = setTimeout(hush, 2200 + line.length * 58); }      // no animation loop to do it
}
function hush() { bubble.hidden = true; }
const HERE = { top: ABOUT, work: TOUR.experience, paper: about("benchmarking resilience"), niveuler: about("niveuler"), kali: about("headless"), tisd: about("tisd"), gemma: about("gemma"), mendikot: about("mendikot"), learning: TOUR.certifications, contact: TOUR.contact };
function placeBubble() {
    if (bubble.hidden) return;
    // on the first roof he talks from below, so he never covers the name
    const under = shown === 0, t = world.thomasOnScreen(under);
    if (performance.now() > talking || !t.seen) return hush();
    const w = bubble.offsetWidth, h = bubble.offsetHeight, x = clamp(t.x - w / 2, 10, innerWidth - w - 10), y = under ? Math.min(innerHeight - h - 76, t.y + 14) : Math.max(70, t.y - h - 14); bubble.classList.toggle("under", under);
    bubble.style.transform = `translate(${x}px,${y}px)`; bubble.style.setProperty("--tail", clamp(t.x - x, 14, w - 14) + "px");
}
document.addEventListener("click", e => { const el = e.target.closest?.("[data-topic]"); if (el) say(fresh(about(el.dataset.topic))); });

/* ── settings ── */
const themeButton = $("theme"), motionButton = $("motion"), soundButton = $("sound"), modeButton = $("mode"), more = $("more"), extras = $("extras");
const narrow = matchMedia("(max-width: 760px)"), controls = $("controls");
const settle = () => { narrow.matches ? $("nav").append(controls) : $("bar").append(controls); setMore(false); };   // on a phone the settings live in the menu
function setMore(open) { more.setAttribute("aria-expanded", String(open)); extras.hidden = !open && !narrow.matches; }
settle(); narrow.addEventListener("change", () => { settle(); rideLabel(!!riding); });
more.addEventListener("click", () => setMore(extras.hidden));
addEventListener("keydown", e => { if (e.key !== "Escape") return; if (mapped) setMap(false); else if (!narrow.matches && !extras.hidden) { setMore(false); more.focus(); } });
function labels() {
    themeButton.textContent = joy ? "Bring back the rain" : "Let the sun out"; motionButton.textContent = still.matches ? "Start motion" : "Stop motion"; modeButton.textContent = flat() ? "Enter the city" : "Read as a page";
    document.querySelector('meta[name="theme-color"]').content = joy ? "#59d0ff" : "#000000";
}
soundButton.addEventListener("click", async () => { const on = await audio.toggle(); soundButton.textContent = on ? "Turn sound off" : "Turn sound on"; audio.indoors(indoors); });
function setJoy(on) {
    const change = () => { joy = on; root.classList.toggle("joy", on); dress(); world?.setJoy(on); audio.setJoy(on); labels(); hush(); if (still.matches) drawStill(true); };
    store.set("joy", on ? "1" : "0");
    if (!document.startViewTransition || still.matches) return change();
    const r = themeButton.getBoundingClientRect(); root.style.setProperty("--x", r.x + r.width / 2 + "px"); root.style.setProperty("--y", r.y + "px");
    document.startViewTransition(async () => { change(); await world?.frame(0.016); });
}
themeButton.addEventListener("click", () => setJoy(!joy));
motionButton.addEventListener("click", () => { const stop = !still.matches; store.set("motion", stop ? "off" : "on"); world?.setStill(stop); labels(); stopRide(); if (stop) { hush(); sign.still(); drawStill(true); } else sign.go(); });

/* ── the window opens into the city, and folds back into the page ── */
const box = el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
function frameWith(r, open) { const W = innerWidth, H = canvas.clientHeight || innerHeight; canvas.style.clipPath = `inset(${r.y}px ${W - r.x - r.w}px ${H - r.y - r.h}px ${r.x}px round ${14 * (1 - open)}px)`; world.setPane({ ...r, open }); }
async function fold(from, to, opening) {
    const time = 950, t0 = performance.now(); let t = 0;
    while (t < 1) { t = clamp((performance.now() - t0) / time); const e = 1 - Math.pow(1 - t, 4), r = {}; for (const k of "xywh") r[k] = from[k] + (to[k] - from[k]) * e; frameWith(r, opening ? e : 1 - e); await new Promise(requestAnimationFrame); }
}
function setFlat(on) { root.classList.toggle("flat", on); store.set("flat", on ? "1" : "0"); labels(); }
async function openCity(i) {
    if (moving || !flat()) return; moving = true; stopRide(); await begin();
    if (!world) { moving = false; return; }
    const w = windows[i], r = box(w); setShown(i); world.view.place = i; host(null); world.setFramed(false); world.resize();
    root.classList.add("opening"); setFlat(false); scrollTo({ top: topOf(sections[i]), behavior: "instant" }); frameWith(r, 0);
    if (!still.matches) await fold(r, { x: 0, y: 0, w: innerWidth, h: canvas.clientHeight || innerHeight }, true);
    world.setPane(null); canvas.style.clipPath = ""; root.classList.remove("opening"); moving = false; shown = -1; if (still.matches) drawStill(true); modeButton.focus({ preventScroll: true });
}
async function closeCity() {
    if (moving || flat()) return; moving = true; stopRide(); setMap(false, true); hush();
    const i = Math.round(placeNow()); setFlat(true); if (i) scrollTo({ top: scrollY + sections[i].getBoundingClientRect().top - 70, behavior: "instant" }); else scrollTo({ top: 0, behavior: "instant" });
    world.view.place = i; world.turn.yaw = world.turn.pitch = 0; root.classList.add("opening");
    if (!still.matches) await fold({ x: 0, y: 0, w: innerWidth, h: canvas.clientHeight || innerHeight }, box(windows[i]), false);
    world.setPane(null); canvas.style.clipPath = ""; root.classList.remove("opening"); moving = false; shown = -1; if (still.matches) drawStill(true); else sign.go();
}
modeButton.addEventListener("click", () => flat() ? openCity(placeNow()) : closeCity());
// the one canvas is moved to where it is needed
let hosted = null;
function host(w) { if (hosted === w) return; windows.forEach(x => x.classList.toggle("live", x === w)); if (w) w.insertBefore(canvas, w.lastChild); else $("main").before(canvas); hosted = w; if (world) { world.setFramed(!!w); world.resize(); } }

/* ── the line: ten stops ── */
const stops = $("stops");
stops.innerHTML = PLACES.map((p, i) => `<li><button type="button" data-stop="${i}"><span>${p.name}</span></button></li>`).join("");
stops.addEventListener("click", e => { const b = e.target.closest("[data-stop]"); if (!b) return; stopRide(); goTo(sections[+b.dataset.stop]); if (flat()) return; say(fresh(HERE[PLACES[+b.dataset.stop].id])); });
const SAY = ["All aboard! I'm Thomas. Ten stops, and everything here is Bhushan's.", "Out to sea. The oil rig is for ONGC, where Bhushan built an intrusion detector.", "This ship is 32 by 32 blocks, like a CIFAR-10 picture. Watch it get attacked!",
    "Now showing: niveuler, Bhushan's film library for Python.", "Indoors, out of the rain. That laptop runs Kali with its lid shut.", "All these books stand for the 4,656 pages TISD answers from.", "This one writes all day. It's an AI agent that never leaves the desk.",
    "Four hands of Mendikot. Bhushan's agent taught itself to play.", "Mind the gap! Certificates on the wall, and a train if you wait.", "Last stop: the whole city. Say hello to Bhushan!"];
async function ride() {
    if (riding) return stopRide();
    if (flat()) await openCity(placeNow()); if (!world) return;
    if (mapped) setMap(false, true);
    const me = riding = performance.now(), on = () => riding === me; rideLabel(true); root.classList.add("riding");
    let i = Math.round(placeNow()); if (i === PLACES.length - 1) i = 0;
    goTo(sections[i]); await wait(still.matches ? 100 : 1200);
    for (; on() && i < PLACES.length; i++) {
        status.textContent = `Stop ${i + 1} of ${PLACES.length}: ${PLACES[i].name}`; say(SAY[i]); await wait(i ? 6800 : 5200); if (!on() || i === PLACES.length - 1) break;
        const a = scrollY, b = topOf(sections[i + 1]), far = Math.hypot(...PLACES[i].eye.map((v, k) => v - PLACES[i + 1].eye[k])), time = still.matches ? 1 : clamp(1500 + far * 42, 1700, 7000), t0 = performance.now(); hush();
        for (let t = 0; t < 1 && on();) { t = clamp((performance.now() - t0) / time); scrollTo({ top: a + (b - a) * t * t * t * (t * (t * 6 - 15) + 10), behavior: "instant" }); await new Promise(requestAnimationFrame); }
    }
    if (on()) { await wait(1500); if (on()) stopRide(); }
}
function rideLabel(on) { $("ride").textContent = narrow.matches ? (on ? "Stop" : "Tour") : on ? "Stop the tour" : "Take the tour"; }
function stopRide() { if (!riding) return; riding = 0; rideLabel(false); root.classList.remove("riding"); }
$("ride").addEventListener("click", ride);
for (const type of ["wheel", "touchmove"]) addEventListener(type, stopRide, { passive: true });
addEventListener("keydown", e => { if (/^(Arrow|Page|Home|End| )/.test(e.key) && !e.target.closest?.("button")) stopRide(); });

/* ── the map: pull back until the whole city fits, then pick a place ── */
const pins = $("pins"), mapButton = $("map"), PINNED = PLACES.map((p, i) => i).filter(i => !["tisd", "gemma", "contact"].includes(PLACES[i].id));
pins.insertAdjacentHTML("beforeend", PINNED.map(i => `<button type="button" data-pin="${i}">${PLACES[i].id === "kali" ? "The desk: Kali, TISD, gemma" : PLACES[i].name}</button>`).join(""));
pins.addEventListener("click", e => { const b = e.target.closest("[data-pin]"); if (b) { goTo(sections[+b.dataset.pin]); mapButton.focus({ preventScroll: true }); } });
async function setMap(on, now = false) {
    if (on && flat()) { await openCity(placeNow()); } if (!world || mapped === on) return;
    stopRide(); hush(); mapped = on; world.setMap(on, now); root.classList.toggle("mapped", on); pins.hidden = !on; mapButton.setAttribute("aria-pressed", String(on)); mapButton.textContent = on ? "Close the map" : "Whole city"; if (still.matches) drawStill(true);
}
mapButton.addEventListener("click", () => setMap(!mapped));
function placePins() {
    if (!mapped) return; const show = world.map > 0.55; pins.classList.toggle("on", show); if (!show) return;
    pins.querySelectorAll("button").forEach(b => { const p = world.pin(+b.dataset.pin); b.style.transform = `translate(${clamp(p.x, 70, innerWidth - 70)}px,${clamp(p.y, 90, innerHeight - 110)}px) translate(-50%,-100%)`; });
    pins.querySelector("polyline").setAttribute("points", world.line());
}

/* ── the world ── */
function follow(link) {                                                       // a picture hanging in the city was clicked
    const byPicture = { netfortress: "NetFortress_CC.webp", ongc: "Certificate_of_Completion_Internship_at_ONGC.webp", kali: "headless_kali_architecture.webp", mendikot: "mendikot_paper_preview.webp", cs50: "CS50_Cybersecurity.webp", killchain: "Cyber_Kill_Chains.jpeg", osint: "OSINT.jpeg", offsec: "Offensive_Security_Operations.webp", recon: "Reconnaissance_Enumeration_Basics.jpeg" };
    const button = byPicture[link] && document.querySelector(`[data-picture="${byPicture[link]}"]`);
    if (link === "cve") goTo($("certifications")); else if (link === "niveuler") goTo($("projects")); else if (button) button.click();
}
// the graphics died: the words must not die with them
function giveUp(why) {
    console.warn("The city stopped, showing the flat page instead.", why); if (root.classList.contains("nocity")) return;
    stopRide(); setMap(false, true); host(null); world = null; root.classList.add("flat", "nocity"); root.classList.remove("opening", "ready"); modeButton.hidden = true; $("tour").hidden = true; labels();
    status.textContent = "The 3D city stopped working. Everything is still here as a page.";
}
async function begin() {
    if (world || loading) return loading;
    loading = (async () => {
        try {
            if (!navigator.gpu && !document.createElement("canvas").getContext("webgl2")) throw new Error("no WebGPU or WebGL2");
            await Promise.race([document.fonts.load('80px "Limelight"'), wait(2500)]);
            const { createWorld } = await import("./world.js");
            world = await createWorld(canvas, { still: still.matches, small: matchMedia("(max-width: 760px), (hover: none)").matches, forceWebGL: /[?&]webgl\b/.test(location.search) });
        } catch (err) { return giveUp(err); }
        window.portfolio = world; world.renderer.onDeviceLost = giveUp; audio.setJoy(joy); world.setJoy(joy);
        const wanted = /^#[\w-]+$/.test(location.hash) && $(location.hash.slice(1));
        if (wanted && wanted.id !== "main") {                 // arrived by a link to a section: show its words, unless the visitor has scrolled already
            let touched = false; const mine = () => { if (!touched) flat() ? wanted.scrollIntoView({ behavior: "instant" }) : goTo(wanted, "instant"); };
            for (const type of ["wheel", "touchmove", "keydown", "pointerdown"]) addEventListener(type, () => { touched = true; }, { once: true, passive: true });
            mine(); const settling = new ResizeObserver(mine); settling.observe($("main")); setTimeout(() => settling.disconnect(), 8000);      // fonts and badges that arrive late move the page: stay with the words
        }
        root.classList.add("ready"); $("tour").hidden = false; drawStill(true); requestAnimationFrame(loop);
        if (!still.matches && innerWidth > 760) setTimeout(() => { if (!flat() && !riding && placeNow() < 0.3) say(fresh(HELLO)); }, 3200);
    })();
    return loading;
}

function setShown(here) {
    if (here === shown) return; shown = here; hush(); indoors = here >= 4 && here <= 6; audio.indoors(indoors); root.classList.toggle("away", here > 0); root.dataset.at = PLACES[here].id;
    const ids = { work: "experience", paper: "publications", niveuler: "projects", kali: "projects", tisd: "projects", gemma: "projects", mendikot: "projects", learning: "certifications", contact: "contact" };
    document.querySelectorAll("#nav a").forEach(a => a.getAttribute("href") === "#" + ids[PLACES[here].id] ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
    stops.querySelectorAll("button").forEach((b, i) => i === here ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current"));
}
function update(place) {
    const here = Math.round(place); if (!moving) { world.view.place = place; setShown(here); host(flat() ? windows[here] : null); }
    stops.style.setProperty("--at", place / (PLACES.length - 1));
    const arrived = !moving && !mapped && !world.flying; sections.forEach((s, i) => s.classList.toggle("here", still.matches || (arrived && Math.abs(place - i) < 0.16)));
}
async function loop(t) {
    const dt = clamp((t - before) / 1000, 0, 0.05); before = t;
    if (!world) return;
    if (!still.matches && !document.hidden && !document.querySelector("dialog[open]")) {
        update(placeNow()); world.view.mx += (mouse.x - world.view.mx) * Math.min(1, dt * 3); world.view.my += (mouse.y - world.view.my) * Math.min(1, dt * 3);
        try { await world.frame(dt); if (!world) return; placeBubble(); placePins(); } catch (err) { return giveUp(err); }
    }
    requestAnimationFrame(loop);
}
// reduced motion: no rain falling and no flying. One finished picture per place.
function drawStill(force) {
    if (!world || !still.matches) return;
    const here = Math.round(placeNow()); if (here === shown && force !== true) return; update(here);
    const v = PLACES[here].voice; world.turn.yaw = world.turn.pitch = 0;
    const far = Math.hypot(...v.at.map((c, i) => c - PLACES[here].look[i])) + Math.hypot(...PLACES[here].eye.map((c, i) => c - PLACES[here].look[i])) * 0.35;
    world.silence(); world.sound(v.at, v.strength * 1.5, v.speed, v.width, joy ? -40 : -far / v.speed); world.frame(0).then(() => world?.frame(0)).then(placePins);
}
addEventListener("scroll", () => { if (still.matches) drawStill(); if (!riding) world?.letGo(); }, { passive: true });
addEventListener("resize", () => { if (world) { world.resize(); drawStill(true); } });
document.addEventListener("visibilitychange", () => { audio.sleep(document.hidden); if (document.hidden) stopRide(); });

/* looking around without dragging: two buttons */
$("look").addEventListener("click", e => {
    const side = +e.target.closest("button")?.dataset.look; if (!side || !world) return;
    if (still.matches) { world.turn.yaw += side * -0.3; world.frame(0); } else world.turn.vy = side * -1.25;
});

/* ── hands: a click sounds, a drag looks around ── */
const mouse = { x: 0, y: 0 }; let down = null;
const onWorld = e => world && !flat() && !moving && !e.target.closest?.(".here .sheet, header, #bar, #pins button, dialog");
addEventListener("pointerdown", e => { if (e.button === 0 && e.isPrimary && onWorld(e)) down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), moved: false }; });
addEventListener("pointermove", e => {
    if (!world) return;
    if (e.pointerType === "mouse") { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; world.attend(e.clientX, e.clientY, 1); }
    if (!down || !e.isPrimary) return;
    const dx = e.clientX - down.lx, dy = e.clientY - down.ly, now = performance.now(), dt = Math.max(0.008, (now - down.t) / 1000);
    if (!down.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) return;
    down.moved = true; root.classList.add("turning");
    const k = 2.6 / innerWidth; world.turn.yaw -= dx * k; world.turn.pitch -= dy * k * 0.7;
    world.turn.vy = -dx * k / dt * 0.5; world.turn.vp = -dy * k * 0.7 / dt * 0.5; down.lx = e.clientX; down.ly = e.clientY; down.t = now;
    if (still.matches) world.frame(0);
});
function up(e) {
    root.classList.remove("turning"); const d = down; down = null;
    if (!d || d.moved || e.type === "pointercancel" || !world || mapped) return;
    const hit = world.touch(e.clientX, e.clientY);
    if (hit.thomas) { say(fresh(HERE[PLACES[shown].id]) || fresh(ABOUT) || fresh(BACK)); world.sound(hit.at, 0.8, indoors ? 2.5 : 14, indoors ? 0.14 : 0.8); return; }
    if (hit.fellow && !hit.link) say(fresh(["That's Bhushan, my amigo! Face to the rain, as usual.", "Those are real film frames going round Bhushan: boats, a bonfire, and friends."]));
    const close = indoors || PLACES[shown].id === "mendikot";
    world.sound(hit.at, 1.5, close ? 3.2 : 22, close ? 0.16 : 1.1, 0, joy ? 1 : 0); audio.tap(mouse.x); if (still.matches) { world.sound(hit.at, 1.5, 22, 1.1, -0.4, joy ? 1 : 0); world.frame(0); }
    if (hit.link) setTimeout(() => follow(hit.link), 260);
}
addEventListener("pointerup", up); addEventListener("pointercancel", up);
document.documentElement.addEventListener("mouseleave", () => world?.attend(0, 0, 0));

rideLabel(false);
[themeButton, modeButton, more].forEach(b => { b.hidden = false; }); dress(); labels(); setShown(0); begin();
