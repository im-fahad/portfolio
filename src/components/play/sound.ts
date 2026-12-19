// Every sound on /play, made on the fly with the Web Audio API: no audio files
// to download. Off until the visitor turns it on (browsers also require a
// click before any audio can play).

// A major pentatonic scale, so discovery chimes always sound pleasant together.
const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];

export class Sound {
    private ctx?: AudioContext;
    private master?: GainNode;
    private seaGain?: GainNode;
    private noise?: AudioBuffer;
    private engineGain?: GainNode;
    private engineOsc?: OscillatorNode;
    private engineLfo?: OscillatorNode;
    private engineFilter?: BiquadFilterNode;
    private engineAt = 0;
    enabled = false;

    setEnabled(on: boolean) {
        this.enabled = on;
        if (on) {
            if (!this.ctx) this.init();
            void this.ctx?.resume();
            this.master?.gain.setTargetAtTime(0.9, this.ctx!.currentTime, 0.2);
        } else if (this.ctx && this.master) {
            this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
        }
    }

    private init() {
        const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctx) return;
        const ctx = new Ctx();
        this.ctx = ctx;
        this.master = ctx.createGain();
        this.master.gain.value = 0;
        this.master.connect(ctx.destination);

        // Two seconds of white noise, reused by the sea and the splashes.
        const length = ctx.sampleRate * 2;
        this.noise = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = this.noise.getChannelData(0);
        for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;

        // The sea: soft filtered noise that swells slowly.
        const sea = ctx.createBufferSource();
        sea.buffer = this.noise;
        sea.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 420;
        this.seaGain = ctx.createGain();
        this.seaGain.gain.value = 0.05;
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 0.12;
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = 0.025;
        lfo.connect(lfoGain).connect(this.seaGain.gain);
        sea.connect(filter).connect(this.seaGain).connect(this.master);
        sea.start();
        lfo.start();

        // The engine: a low buzz chopped into a putt-putt by a square wave,
        // quicker and brighter as the boat speeds up.
        const engine = ctx.createOscillator();
        engine.type = "sawtooth";
        engine.frequency.value = 48;
        this.engineFilter = ctx.createBiquadFilter();
        this.engineFilter.type = "lowpass";
        this.engineFilter.frequency.value = 240;
        const chop = ctx.createGain();
        chop.gain.value = 0.5;
        const putt = ctx.createOscillator();
        putt.type = "square";
        putt.frequency.value = 6;
        const puttDepth = ctx.createGain();
        puttDepth.gain.value = 0.5;
        putt.connect(puttDepth).connect(chop.gain);
        this.engineGain = ctx.createGain();
        this.engineGain.gain.value = 0;
        engine.connect(this.engineFilter).connect(chop).connect(this.engineGain).connect(this.master);
        engine.start();
        putt.start();
        this.engineOsc = engine;
        this.engineLfo = putt;
    }

    // Called every frame with the boat's speed as 0..1.5, or -1 when idle.
    engine(level: number) {
        if (!this.ready() || !this.engineGain) return;
        const t = this.ctx!.currentTime;
        if (t - this.engineAt < 0.08) return;
        this.engineAt = t;
        const on = level >= 0;
        const k = Math.max(0, level);
        this.engineGain.gain.setTargetAtTime(on ? 0.02 + k * 0.05 : 0, t, 0.15);
        this.engineOsc!.frequency.setTargetAtTime(44 + k * 34, t, 0.2);
        this.engineLfo!.frequency.setTargetAtTime(5 + k * 10, t, 0.2);
        this.engineFilter!.frequency.setTargetAtTime(220 + k * 520, t, 0.2);
    }

    private ready() {
        return this.enabled && this.ctx && this.master && this.ctx.state === "running";
    }

    // A soft two-note bell; index picks the notes, so each island has its own.
    chime(index: number) {
        if (!this.ready()) return;
        const ctx = this.ctx!;
        const t = ctx.currentTime;
        [NOTES[index % NOTES.length], NOTES[(index + 2) % NOTES.length] * 2].forEach((freq, i) => {
            const start = t + i * 0.12;
            const osc = ctx.createOscillator();
            osc.type = "sine";
            osc.frequency.value = freq;
            const gain = ctx.createGain();
            gain.gain.setValueAtTime(0, start);
            gain.gain.linearRampToValueAtTime(0.16, start + 0.01);
            gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.4);
            osc.connect(gain).connect(this.master!);
            osc.start(start);
            osc.stop(start + 1.5);
        });
    }

    // A rising arpeggio for exploring every island.
    fanfare() {
        if (!this.ready()) return;
        [0, 2, 4, 5, 7].forEach((n, i) => window.setTimeout(() => this.chime(n), i * 140));
    }

    // A dull thud when the boat bumps into something.
    bump(strength: number) {
        if (!this.ready()) return;
        const ctx = this.ctx!;
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(140, t);
        osc.frequency.exponentialRampToValueAtTime(55, t + 0.18);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(Math.min(0.35, 0.08 + strength * 0.04), t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
        osc.connect(gain).connect(this.master!);
        osc.start(t);
        osc.stop(t + 0.3);
    }

    // The tugboat's horn: two reedy notes through a low-pass filter.
    horn() {
        if (!this.ready()) return;
        const ctx = this.ctx!;
        const t = ctx.currentTime;
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 900;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.12, t + 0.04);
        gain.gain.setValueAtTime(0.12, t + 0.45);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
        filter.connect(gain).connect(this.master!);
        [196, 247].forEach((freq) => {
            const osc = ctx.createOscillator();
            osc.type = "sawtooth";
            osc.frequency.value = freq;
            osc.connect(filter);
            osc.start(t);
            osc.stop(t + 0.75);
        });
    }

    // A buoy's bell: a few inharmonic partials ringing out.
    bell() {
        if (!this.ready()) return;
        const ctx = this.ctx!;
        const t = ctx.currentTime;
        [
            [740, 0.09],
            [740 * 2.76, 0.035],
            [740 * 5.4, 0.015],
        ].forEach(([freq, level]) => {
            const osc = ctx.createOscillator();
            osc.type = "sine";
            osc.frequency.value = freq;
            const gain = ctx.createGain();
            gain.gain.setValueAtTime(0, t);
            gain.gain.linearRampToValueAtTime(level, t + 0.005);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
            osc.connect(gain).connect(this.master!);
            osc.start(t);
            osc.stop(t + 2.3);
        });
    }

    // A gull taking off: two quick, falling squawks.
    gull() {
        if (!this.ready()) return;
        const ctx = this.ctx!;
        const t = ctx.currentTime;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.value = 1500;
        filter.Q.value = 3;
        filter.connect(this.master!);
        [0, 0.22].forEach((at) => {
            const osc = ctx.createOscillator();
            osc.type = "sawtooth";
            osc.frequency.setValueAtTime(1500, t + at);
            osc.frequency.exponentialRampToValueAtTime(900, t + at + 0.18);
            const gain = ctx.createGain();
            gain.gain.setValueAtTime(0, t + at);
            gain.gain.linearRampToValueAtTime(0.05, t + at + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + at + 0.2);
            osc.connect(gain).connect(filter);
            osc.start(t + at);
            osc.stop(t + at + 0.22);
        });
    }

    // A short burst of filtered noise, for splashes. strength 0..1.
    splash(strength = 0.5) {
        if (!this.ready() || !this.noise) return;
        const ctx = this.ctx!;
        const t = ctx.currentTime;
        const src = ctx.createBufferSource();
        src.buffer = this.noise;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.value = 800 + strength * 900;
        filter.Q.value = 0.8;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.04 + strength * 0.12, t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25 + strength * 0.2);
        src.connect(filter).connect(gain).connect(this.master!);
        src.start(t, Math.random());
        src.stop(t + 0.4);
    }

    dispose() {
        void this.ctx?.close();
        this.ctx = undefined;
    }
}
