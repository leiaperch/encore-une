// Son : trois voix « carrées » comme la puce AY de l'Amstrad, tout est synthétisé.
// Thème : « Dans l'antre du roi de la montagne » (Edvard Grieg, 1875, domaine public) : à pas de loup quand Alfred
// est calme, au galop quand il est rouge.
const N = { 'C#': 1, D: 2, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11, C: 0 };
const midi = (s) => N[s.slice(0, -1)] + 12 * (Number(s.slice(-1)) + 1);
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

const MELODY = `B2 C#3 D3 E3 F#3 D3 F#3 -  F3 C#3 F3 - E3 C3 E3 -  B2 C#3 D3 E3 F#3 D3 F#3 B3  A3 F#3 D3 F#3 A3 - . .
B2 C#3 D3 E3 F#3 D3 F#3 -  F3 C#3 F3 - E3 C3 E3 -  B2 C#3 D3 E3 F#3 D3 F#3 B3  A3 F#3 D3 F#3 A3 - . .
F#3 G#3 A#3 B3 C#4 A#3 C#4 -  D4 A#3 D4 - C#4 A#3 C#4 -  F#3 G#3 A#3 B3 C#4 A#3 C#4 -  D4 A#3 D4 - C#4 - . .
B2 C#3 D3 E3 F#3 D3 F#3 -  F3 C#3 F3 - E3 C3 E3 -  B2 C#3 D3 E3 F#3 D3 F#3 B3  A3 F#3 D3 F#3 B3 - . .`.split(/\s+/);
const BASS = ['B1', 'B1', 'B1', 'D2', 'B1', 'B1', 'B1', 'D2', 'F#2', 'F#2', 'F#2', 'F#2', 'B1', 'B1', 'B1', 'B1'];

export class Sound {
  constructor() { this.on = true; this.mode = 'off'; this.step = 0; this.next = 0; }

  /** À appeler depuis un geste de l'utilisateur. */
  unlock() {
    if (this.ac) { if (this.ac.state !== 'running') this.ac.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ac = new AC();
    this.out = this.ac.createGain(); this.out.gain.value = this.on ? 0.5 : 0; 
    const comp = this.ac.createDynamicsCompressor();
    this.out.connect(comp); comp.connect(this.ac.destination);
    this.music = this.ac.createGain(); this.music.gain.value = 0.3; this.music.connect(this.out);
    const len = this.ac.sampleRate;
    this.noiseBuf = this.ac.createBuffer(1, len, len);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.timer = setInterval(() => this.tick(), 50);
    this.ac.resume().catch(() => {});
  }
  setOn(v) { this.on = v; if (this.out) this.out.gain.setTargetAtTime(v ? 0.5 : 0, this.ac.currentTime, 0.02); }
  setMode(m) { this.mode = m; }

  tone(f0, f1, d, { type = 'square', v = 0.3, at = 0, dest } = {}) {
    if (!this.ac) return;
    const t = Math.max(this.ac.currentTime, at || 0), o = this.ac.createOscillator(), g = this.ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g); g.connect(dest || this.out); o.start(t); o.stop(t + d + 0.02);
  }
  noise(d, freq, v = 0.4, { q = 1, to = freq, at = 0, type = 'bandpass' } = {}) {
    if (!this.ac) return;
    const t = Math.max(this.ac.currentTime, at || 0), s = this.ac.createBufferSource(), f = this.ac.createBiquadFilter(), g = this.ac.createGain();
    s.buffer = this.noiseBuf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    s.connect(f); f.connect(g); g.connect(this.out); s.start(t, Math.random() * 0.4); s.stop(t + d + 0.02);
  }

  tick() {
    const ac = this.ac;
    if (ac.state !== 'running' || this.mode === 'off') { this.next = 0; return; }
    if (!this.next || this.next < ac.currentTime) this.next = ac.currentTime + 0.05;
    while (this.next < ac.currentTime + 0.14) {
      const chase = this.mode === 'chase';
      const d = chase ? 0.118 : this.mode === 'title' ? 0.2 : 0.25;
      const i = this.step % MELODY.length, n = MELODY[i], b = midi(BASS[(i >> 3) % BASS.length]), dest = this.music, at = this.next;
      if (n !== '-' && n !== '.') {
        const long = MELODY[(i + 1) % MELODY.length] === '-';
        const f = hz(midi(n) + (chase ? 24 : 12));
        this.tone(f, f, d * (long ? 1.5 : 0.6), { v: chase ? 0.3 : 0.24, at, dest });
        if (chase) this.tone(f / 2, f / 2, d * 0.6, { v: 0.15, at, dest, type: 'sawtooth' });
      }
      if (i % 2 === 0) { const f = hz(b + (i % 4 ? 7 : 0)); this.tone(f, f, d * 1.1, { type: 'triangle', v: 0.6, at, dest }); }
      if (chase) this.noise(0.04, i % 2 ? 7000 : 2200, i % 2 ? 0.05 : 0.1, { at });
      this.step++; this.next += d;
    }
  }

  play(e) {
    if (!this.ac || !this.on) return;
    const T = this.ac.currentTime;
    const hit = {
      banane: () => { this.tone(400, 1700, 0.38, { type: 'triangle', v: 0.5 }); this.thud(T + 0.72); },
      flaque: () => { this.tone(500, 1500, 0.32, { type: 'triangle', v: 0.5 }); this.noise(0.3, 1800, 0.3, { to: 500 }); this.thud(T + 0.68); },
      rateau: () => { this.noise(0.08, 1200, 0.8); this.tone(880, 160, 0.4, { v: 0.35 }); this.tone(1320, 1280, 0.5, { type: 'sine', v: 0.2, at: T + 0.05 }); },
      tabouret: () => { for (let i = 0; i < 5; i++) this.noise(0.09, 260 + (i % 2) * 220, 0.8, { at: T + i * 0.1 }); },
      seau: () => { this.noise(0.7, 2600, 0.7, { to: 350 }); this.tone(520, 480, 0.5, { type: 'triangle', v: 0.4, at: T + 0.12 }); },
      tarte: () => { this.noise(0.22, 900, 0.9, { to: 180 }); this.tone(200, 70, 0.25, { type: 'sine', v: 0.6 }); },
      ballon: () => { this.tone(180, 620, 0.18, { type: 'sine', v: 0.7 }); this.tone(620, 240, 0.25, { type: 'sine', v: 0.4, at: T + 0.18 }); },
      caillou: () => { this.noise(0.05, 1900, 0.8); this.tone(1100, 700, 0.12, { v: 0.2 }); },
      billes: () => { for (let i = 0; i < 12; i++) this.tone(1500 + Math.random() * 1800, 1500, 0.05, { type: 'sine', v: 0.3, at: T + i * 0.1 + Math.random() * 0.05 }); this.thud(T + 1.6); },
      colle: () => { this.noise(0.4, 420, 0.8, { to: 1300, q: 5 }); this.tone(130, 260, 0.35, { type: 'sine', v: 0.5 }); },
      coussin: () => { for (let i = 0; i < 16; i++) this.tone(105 - i * 2 + Math.random() * 26, 62, 0.06, { type: 'sawtooth', v: 0.5, at: T + i * 0.05 }); },
    };
    const sfx = {
      hit: () => { hit[e.item]?.(); for (let i = 0; i < Math.min(e.mult, 5); i++) this.tone(660 * 1.189 ** i, 660 * 1.189 ** i, 0.12, { v: 0.16, at: T + 0.3 + i * 0.07 }); },
      pickup: () => { this.tone(660, 660, 0.07, { v: 0.2 }); this.tone(990, 990, 0.12, { v: 0.2, at: T + 0.07 }); },
      place: () => this.tone(300, 170, 0.12, { type: 'triangle', v: 0.5 }),
      jump: () => this.tone(260, 560, 0.16, { v: 0.14 }),
      throw: () => this.noise(0.18, 700, 0.35, { to: 2600 }),
      bounce: () => this.tone(230, 330, 0.09, { type: 'sine', v: 0.35 }),
      splat: () => this.noise(0.2, 700, 0.5, { to: 200 }),
      noise: () => { this.noise(0.05, 1500, 0.6); this.noise(0.05, 1300, 0.4, { at: T + 0.13 }); },
      door: () => this.noise(0.12, 320, 0.4, { to: 160 }),
      hide: () => this.tone(150, 210, 0.16, { type: 'triangle', v: 0.4 }),
      no: () => this.tone(170, 150, 0.16, { v: 0.2 }),
      seen: () => { this.tone(520, 520, 0.08, { v: 0.22 }); this.tone(520, 740, 0.16, { v: 0.22, at: T + 0.1 }); },
      seize: () => this.tone(420, 200, 0.25, { v: 0.2 }),
      rage: () => { this.tone(130, 330, 0.45, { type: 'sawtooth', v: 0.32 }); this.noise(0.5, 3000, 0.16, { to: 6000 }); },
      calm: () => { this.tone(520, 390, 0.2, { type: 'triangle', v: 0.35 }); this.tone(390, 260, 0.34, { type: 'triangle', v: 0.35, at: T + 0.2 }); },
      self: () => { this.tone(700, 130, 0.4, { v: 0.25 }); this.thud(T + 0.3); },
      caught: () => { for (let i = 0; i < 4; i++) this.tone(440 / 1.122 ** i, 400 / 1.122 ** i, 0.24, { v: 0.26, at: T + i * 0.2 }); },
      spill: () => this.tone(1200, 420, 0.13, { type: 'triangle', v: 0.35 }),
      over: () => { const w = e.how !== 'fail'; (w ? [523, 659, 784, 1047, 784, 1047] : [392, 370, 349, 330]).forEach((f, i) => this.tone(f, f, w ? 0.18 : 0.34, { v: 0.24, at: T + i * (w ? 0.12 : 0.27) })); },
      tap: () => this.tone(740, 740, 0.05, { v: 0.12 }),
    };
    sfx[e.type]?.();
  }
  thud(at) { this.tone(130, 45, 0.22, { type: 'sine', v: 0.9, at }); this.noise(0.1, 260, 0.6, { at }); }
}
