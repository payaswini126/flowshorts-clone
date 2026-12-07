import type { Mood } from './api';

/** A tiny WebAudio sequencer that plays royalty-free generated background music. */
const SCALES: Record<Mood, { bpm: number; notes: number[]; wave: OscillatorType }> = {
  upbeat: { bpm: 118, notes: [0, 4, 7, 12, 7, 4, 9, 7], wave: 'square' },
  chill: { bpm: 84, notes: [0, 3, 7, 10, 12, 10, 7, 3], wave: 'triangle' },
  epic: { bpm: 96, notes: [0, 7, 12, 15, 12, 7, 5, 3], wave: 'sawtooth' },
};
const CHORDS = [0, -4, 5, -2];

export class Music {
  ctx: AudioContext;
  out: GainNode;
  private timer = 0;
  private step = 0;
  private next = 0;
  constructor(public mood: Mood) {
    this.ctx = new AudioContext();
    this.out = this.ctx.createGain();
    this.out.gain.value = 0.06;
    this.out.connect(this.ctx.destination);
  }
  private note(semi: number, at: number, len: number, wave: OscillatorType, vol = 1) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = wave;
    o.frequency.value = 220 * Math.pow(2, semi / 12);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g).connect(this.out);
    o.start(at);
    o.stop(at + len + 0.05);
  }
  start() {
    const cfg = SCALES[this.mood];
    const spb = 60 / cfg.bpm / 2;
    this.ctx.resume();
    this.next = this.ctx.currentTime + 0.05;
    const tick = () => {
      while (this.next < this.ctx.currentTime + 0.2) {
        const chord = CHORDS[Math.floor(this.step / 8) % 4];
        this.note(cfg.notes[this.step % 8] + chord + 12, this.next, spb * 0.9, cfg.wave, 0.5);
        if (this.step % 4 === 0) this.note(chord - 12, this.next, spb * 3.5, 'sine', 1);
        this.step++;
        this.next += spb;
      }
    };
    tick();
    this.timer = window.setInterval(tick, 50);
  }
  stop() {
    clearInterval(this.timer);
    this.ctx.close().catch(() => undefined);
  }
}
