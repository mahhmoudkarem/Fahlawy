import { Injectable, inject } from '@angular/core';
import { StoreService } from './store.service';

/**
 * Cartoon sound engine — 100% synthesized with Web Audio (no files, no API).
 * - blip(): "Animalese"-style gibberish voice (like Animal Crossing) while the mascot "talks"
 * - sfx: pop, boing, ding, whoosh, levelUp, chest, sad, laugh
 * Also handles haptics (vibration) on phones.
 */
@Injectable({ providedIn: 'root' })
export class SoundService {
  private store = inject(StoreService);
  private ctx?: AudioContext;
  private master?: GainNode;
  private blipCount = 0;

  constructor() {
    const unlock = () => { this.ac()?.resume().catch(() => {}); };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock);
  }

  private get on() { return this.store.settings().sound; }

  private ac(): AudioContext | undefined {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (!AC) return undefined;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      this.master.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private ready(): AudioContext | undefined {
    if (!this.on) return undefined;
    const c = this.ac();
    if (!c || c.state !== 'running') { c?.resume().catch(() => {}); return c?.state === 'running' ? c : undefined; }
    return c;
  }

  private tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.3, endFreq?: number) {
    const c = this.ctx!;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, start);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol, start + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g).connect(this.master!);
    o.start(start);
    o.stop(start + dur + 0.02);
  }

  /** One syllable of gibberish voice. Pitch follows the character so the same text always "sounds" the same. */
  blip(ch: string, pitch = 1) {
    if (!ch.trim() || /[\p{P}\p{Extended_Pictographic}]/u.test(ch)) return;
    if (this.blipCount++ % 2) return; // one syllable every 2 letters
    const c = this.ready();
    if (!c) return;
    const t = c.currentTime;
    const code = ch.codePointAt(0) ?? 0;
    const scale = [0, 2, 4, 7, 9, 12, 14]; // pentatonic-ish → always cute
    const semi = scale[code % scale.length];
    const base = 430 * pitch * Math.pow(2, semi / 12) * (0.97 + Math.random() * 0.06);
    // voice = square through a low-pass "mouth" filter + soft sine body
    const o = c.createOscillator();
    const f = c.createBiquadFilter();
    const g = c.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(base, t);
    o.frequency.linearRampToValueAtTime(base * 1.06, t + 0.05);
    f.type = 'lowpass';
    f.frequency.setValueAtTime(1800 + (code % 5) * 300, t);
    f.Q.value = 6;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.09, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    o.connect(f).connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + 0.09);
    this.tone(base / 2, t, 0.06, 'sine', 0.08);
  }

  pop() { const c = this.ready(); if (c) this.tone(700, c.currentTime, 0.07, 'triangle', 0.25, 1100); this.vibrate(8); }
  boing() { const c = this.ready(); if (!c) return; const t = c.currentTime; this.tone(180, t, 0.12, 'sine', 0.35, 520); this.tone(520, t + 0.12, 0.25, 'sine', 0.25, 260); }

  ding() {
    const c = this.ready(); this.vibrate([12, 40, 12]);
    if (!c) return;
    const t = c.currentTime;
    this.tone(1046, t, 0.35, 'sine', 0.3);
    this.tone(1568, t + 0.08, 0.5, 'sine', 0.25);
  }

  whoosh() {
    const c = this.ready();
    if (!c) return;
    const t = c.currentTime;
    const len = 0.45;
    const buf = c.createBuffer(1, c.sampleRate * len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = c.createBufferSource();
    const f = c.createBiquadFilter();
    const g = c.createGain();
    src.buffer = buf;
    f.type = 'bandpass';
    f.frequency.setValueAtTime(400, t);
    f.frequency.exponentialRampToValueAtTime(4000, t + len);
    g.gain.value = 0.35;
    src.connect(f).connect(g).connect(this.master!);
    src.start(t);
  }

  levelUp() {
    const c = this.ready(); this.vibrate([30, 60, 30, 60, 80]);
    if (!c) return;
    const t = c.currentTime;
    [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, t + i * 0.09, 0.22, 'square', 0.12));
    this.tone(1046, t + 0.5, 0.6, 'triangle', 0.25);
  }

  chest() {
    const c = this.ready(); this.vibrate([20, 30, 20, 30, 20]);
    if (!c) return;
    const t = c.currentTime;
    [784, 988, 1175, 1568, 1976, 2349].forEach((f, i) => this.tone(f, t + i * 0.06, 0.25, 'sine', 0.18));
  }

  sad() { const c = this.ready(); if (!c) return; const t = c.currentTime; [392, 370, 349, 311].forEach((f, i) => this.tone(f, t + i * 0.28, 0.32, 'triangle', 0.2, f * 0.97)); }

  laugh() {
    const c = this.ready(); if (!c) return;
    const t = c.currentTime;
    [700, 660, 620, 580, 540].forEach((f, i) => this.tone(f, t + i * 0.11, 0.08, 'square', 0.07, f * 1.1));
  }

  vibrate(p: number | number[]) {
    if (this.store.settings().haptics && 'vibrate' in navigator) { try { navigator.vibrate(p); } catch { /* ignore */ } }
  }
}
