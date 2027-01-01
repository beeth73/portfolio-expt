// Rain and echoes, made with Web Audio. Off until asked for; no sound files.
export function createAudio() {
    let ctx, out, echo, rain, level, joy = false, beat = 0, timer = 0;

    function start() {
        ctx = new AudioContext();
        out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);

        // rain: brown-ish noise for the distance, a brighter band for the drops nearby
        const len = ctx.sampleRate * 4, buf = ctx.createBuffer(2, len, ctx.sampleRate);
        for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); let b = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b = (b + 0.03 * w) / 1.03; d[i] = b * 2.2 + w * 0.06 + (Math.random() < 0.0009 ? w * 0.7 : 0); } }
        const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
        rain = ctx.createBiquadFilter(); rain.type = "lowpass"; rain.frequency.value = 5200;
        level = ctx.createGain(); level.gain.value = joy ? 0 : 0.32; src.connect(rain).connect(level).connect(out); src.start();

        // the city answering: a long, dark reverb
        const ir = ctx.createBuffer(2, ctx.sampleRate * 2.6, ctx.sampleRate);
        for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); }
        echo = ctx.createConvolver(); echo.buffer = ir; const wet = ctx.createGain(); wet.gain.value = 0.35; echo.connect(wet).connect(out);
    }

    // the day tune: a bouncy piano written for this page. Four chords, left hand on the beat, right hand skipping.
    const CHORDS = [[48, 64, 67, 72], [45, 64, 69, 72], [41, 65, 69, 72], [43, 62, 67, 71]], TUNE = [79, 0, 76, 79, 81, 79, 0, 76, 72, 0, 74, 76, 77, 0, 74, 0, 76, 0, 79, 84, 83, 0, 79, 0, 77, 76, 0, 74, 72, 0, 0, 0];
    function note(midi, when, loud, long = 0.32) {
        const f = 440 * 2 ** ((midi - 69) / 12), g = ctx.createGain(); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(loud, when + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, when + long); g.connect(out); g.connect(echo);
        for (const [k, v, type] of [[1, 1, "triangle"], [2, 0.35, "sine"], [3, 0.12, "sine"]]) { const o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.value = f * k * (k === 1 ? 1.0015 : 1); a.gain.value = v; o.connect(a).connect(g); o.start(when); o.stop(when + long + 0.02); }
    }
    function play() {                                       // look a little ahead so the beat never slips
        const step = 60 / 132 / 2; if (beat < ctx.currentTime) beat = ctx.currentTime + 0.06;
        while (beat < ctx.currentTime + 0.3) {
            const i = Math.round(play.i = (play.i ?? -1) + 1) % 64, c = CHORDS[Math.floor(i / 8) % 4], k = i % 8;
            if (k % 4 === 0) note(c[0] - (k ? 5 : 0), beat, 0.13, 0.4); else if (k % 2 === 0) for (const n of c.slice(1)) note(n, beat, 0.045, 0.16);
            const t = TUNE[i % 32]; if (t && i >= 16) note(t, beat, 0.07, 0.34); else if (i < 16 && (k === 3 || k === 6)) note(c[2] + 12, beat, 0.035, 0.2);
            beat += step;
        }
    }

    return {
        on: false,
        setJoy(v) { joy = v; if (!ctx) return; level.gain.setTargetAtTime(v ? 0 : 0.32, ctx.currentTime, 0.3); this.tune(); },
        tune() { clearInterval(timer); timer = 0; if (this.on && joy) { play.i = -1; beat = 0; timer = setInterval(play, 90); } },
        async toggle() {
            if (!ctx) start();
            this.on = !this.on;
            if (this.on) await ctx.resume();
            this.tune();
            out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(this.on ? 1 : 0, ctx.currentTime, 0.35);
            if (!this.on) setTimeout(() => { if (!this.on) ctx.suspend(); }, 1600);
            return this.on;
        },
        indoors(yes) { if (ctx) rain.frequency.setTargetAtTime(yes ? 480 : 5200, ctx.currentTime, 0.5); },
        tap(pan = 0, strength = 1) {                       // a cane on stone
            if (!this.on) return;
            if (joy) { [72, 76, 79, 84].forEach((n, i) => note(n, ctx.currentTime + i * 0.055, 0.09 * strength, 0.5)); return; }
            const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner();
            o.type = "triangle"; o.frequency.setValueAtTime(1900, t); o.frequency.exponentialRampToValueAtTime(420, t + 0.03);
            g.gain.setValueAtTime(0.3 * strength, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
            p.pan.value = Math.max(-1, Math.min(1, pan)); o.connect(g).connect(p); p.connect(out); p.connect(echo); o.start(t); o.stop(t + 0.1);
        },
        sleep(yes) { if (ctx && this.on) yes ? ctx.suspend() : ctx.resume(); }
    };
}
