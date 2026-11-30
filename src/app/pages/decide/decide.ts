import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { I18n } from '../../core/i18n';
import { AiService } from '../../core/ai.service';
import { MascotService } from '../../core/mascot.service';
import { confetti } from '../../shared/confetti';
import { SoundService } from '../../core/sound.service';
import { GameService } from '../../core/game.service';

const COLORS = ['#ff3cac', '#7c4dff', '#00d084', '#ffcf3f', '#00b8d9', '#ff6b00', '#ff2e63', '#22c55e'];

@Component({
  selector: 'app-decide',
  imports: [FormsModule],
  template: `
  <h1 class="page-title"><i class="fa-solid fa-dice"></i> {{ i18n.t('decide') }}</h1>
  <p class="muted">{{ i18n.isAr() ? 'محتار؟ اكتب اختياراتك وسيب القدر (وأنا) نقرر' : 'Stuck? Write your options and let fate (and me) decide' }}</p>

  <div class="decide">
    <div class="wheel-box">
      <div class="pointer">▼</div>
      <svg viewBox="-110 -110 220 220" class="wheel" [style.transform]="'rotate(' + angle() + 'deg)'"
           [style.transition]="spinning() ? 'transform 4s cubic-bezier(.15,.85,.2,1)' : 'none'">
        @for (o of opts(); track $index; let i = $index) {
          <path [attr.d]="slice(i)" [attr.fill]="color(i)" stroke="#fff" stroke-width="2"/>
          <text [attr.transform]="labelT(i)" text-anchor="middle" dominant-baseline="middle" fill="#fff" font-size="11" font-weight="800" font-family="Cairo, Fredoka, sans-serif" text-rendering="geometricPrecision">{{ short(o) }}</text>
        }
        <circle r="16" fill="#fff"/><circle r="7" fill="#ff3cac"/>
      </svg>
    </div>

    <div class="card">
      <label class="lbl">{{ i18n.t('options') }}</label>
      <textarea class="input" rows="6" [(ngModel)]="raw" (ngModelChange)="rawS.set($event)"></textarea>
      <button class="btn mega" (click)="spin()" [disabled]="spinning() || opts().length < 2"><i class="fa-solid fa-rotate"></i> {{ i18n.t('spin') }}</button>
      @if (result()) {
        <div class="verdict pop-in">
          <small>{{ i18n.t('verdict') }}</small>
          <h2 class="grad-text">{{ result() }}</h2>
          <p>{{ verdict() }}</p>
        </div>
      }
    </div>
  </div>
  `,
})
export class DecidePage {
  readonly i18n = inject(I18n);
  private ai = inject(AiService);
  private mascot = inject(MascotService);
  private sound = inject(SoundService);
  private game = inject(GameService);
  raw = this.i18n.isAr() ? 'كشري\nبيتزا\nشاورما\nأطبخ في البيت' : 'Pizza\nSushi\nBurger\nCook at home';
  readonly rawS = signal(this.raw);
  readonly opts = computed(() => this.rawS().split('\n').map(x => x.trim()).filter(Boolean).slice(0, 12));
  readonly angle = signal(0);
  readonly spinning = signal(false);
  readonly result = signal('');
  readonly verdict = signal('');
  private tickTimer?: ReturnType<typeof setInterval>;

  color(i: number) { return COLORS[i % COLORS.length]; }
  short(s: string) { return s.length > 12 ? s.slice(0, 11) + '…' : s; }

  slice(i: number) {
    const n = this.opts().length, r = 100;
    const a0 = (i / n) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2;
    const large = 1 / n > 0.5 ? 1 : 0;
    return `M0 0 L${r * Math.cos(a0)} ${r * Math.sin(a0)} A${r} ${r} 0 ${large} 1 ${r * Math.cos(a1)} ${r * Math.sin(a1)}Z`;
  }

  labelT(i: number) {
    const n = this.opts().length;
    const deg = ((i + 0.5) / n) * 360 - 90;
    const flip = deg > 90 && deg < 270;
    return `rotate(${deg}) translate(62 0)${flip ? ' rotate(180)' : ''}`;
  }

  spin() {
    const o = this.opts();
    const idx = Math.floor(Math.random() * o.length);
    const seg = 360 / o.length;
    // pointer at top: rotate so that segment center lands at 0deg (top)
    const target = 360 - (idx + 0.5) * seg;
    const base = this.angle() - (this.angle() % 360);
    this.result.set('');
    this.verdict.set('');
    this.spinning.set(true);
    this.sound.whoosh();
    this.tickTimer = setInterval(() => this.sound.pop(), 160);
    this.angle.set(base + 360 * 6 + target);
    this.mascot.say(this.i18n.isAr() ? 'لِف لِف لِف... 🌀' : 'Spinning... 🌀', 'thinking', false);
    setTimeout(async () => {
      clearInterval(this.tickTimer);
      this.spinning.set(false);
      this.result.set(o[idx]);
      this.game.addXp(3);
      confetti(window.innerWidth / 2, window.innerHeight / 3, 70);
      const v = await this.ai.verdict(o, o[idx]);
      this.verdict.set(v);
      this.mascot.say(v, 'dance');
    }, 4100);
  }
}
