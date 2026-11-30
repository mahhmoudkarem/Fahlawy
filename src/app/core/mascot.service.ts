import { Injectable, inject, signal } from '@angular/core';
import { SoundService } from './sound.service';
import { stripEmoji } from './icons';

export type Expr =
  | 'happy' | 'excited' | 'wink' | 'laugh' | 'shocked' | 'cry' | 'cool'
  | 'dance' | 'love' | 'thinking' | 'sleepy' | 'listening' | 'angry';

/** @deprecated alias kept for older call sites */
export type MascotMood = Expr;

/**
 * Brain of the cartoon mascot: speech bubble with "Animalese" gibberish voice,
 * expressions, jumps. No human voice on purpose — cartoon characters are cuter in cartoon-speak.
 */
@Injectable({ providedIn: 'root' })
export class MascotService {
  private sound = inject(SoundService);
  readonly bubble = signal('');
  readonly talking = signal(false);
  readonly mood = signal<Expr>('happy');
  readonly jump = signal(0);
  /** increments on every spoken syllable → tiny squash-bounce */
  readonly beat = signal(0);

  private typeTimer?: ReturnType<typeof setInterval>;
  private hideTimer?: ReturnType<typeof setTimeout>;
  private exprTimer?: ReturnType<typeof setTimeout>;

  /** Show a speech bubble with typewriter + gibberish voice. */
  say(text: string, expr: Expr = 'happy', voice = true) {
    clearInterval(this.typeTimer);
    clearTimeout(this.hideTimer);
    this.setExpr(expr);
    this.jump.update(n => n + 1);
    if (voice) this.sound.boing();
    const chars = Array.from(stripEmoji(text.replace(/\*\*/g, '')));
    const pitch = expr === 'cry' || expr === 'sleepy' ? 0.8 : expr === 'excited' || expr === 'laugh' ? 1.2 : 1;
    let i = 0;
    this.bubble.set('');
    this.talking.set(true);
    this.typeTimer = setInterval(() => {
      const ch = chars[i] ?? '';
      i++;
      this.bubble.set(chars.slice(0, i).join(''));
      if (voice && i % 2 === 0) { this.sound.blip(ch, pitch); this.beat.update(b => b + 1); }
      if (i >= chars.length) {
        clearInterval(this.typeTimer);
        this.talking.set(false);
        this.hideTimer = setTimeout(() => this.bubble.set(''), Math.max(4500, chars.length * 65));
      }
    }, 32);
  }

  /** Temporary expression that returns to happy. */
  react(expr: Expr, ms = 2600) {
    this.setExpr(expr);
    this.jump.update(n => n + 1);
    clearTimeout(this.exprTimer);
    this.exprTimer = setTimeout(() => this.mood.set('happy'), ms);
  }

  setExpr(expr: Expr) {
    clearTimeout(this.exprTimer);
    this.mood.set(expr);
  }

  hush() {
    clearInterval(this.typeTimer);
    this.talking.set(false);
    this.bubble.set('');
  }
}
