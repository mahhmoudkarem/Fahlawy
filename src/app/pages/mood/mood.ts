import { Component, computed, inject, signal } from '@angular/core';
import { I18n } from '../../core/i18n';
import { StoreService, dayKey } from '../../core/store.service';
import { AiService } from '../../core/ai.service';
import { MascotService } from '../../core/mascot.service';
import { MascotComponent } from '../../shared/mascot.component';
import { MOODS, MOOD_SCORE } from '../../core/models';
import { MOOD_META } from '../../core/icons';

interface Pt { day: string; label: string; mood: string; score: number; x: number; y: number; }

/** 30-day mood graph: one series, thin line, emoji markers, tap tooltip, stat tiles, distribution. */
@Component({
  selector: 'app-mood',
  imports: [MascotComponent],
  template: `
  <h1 class="page-title"><i class="fa-solid fa-chart-line"></i> {{ i18n.t('moodGraph') }}</h1>

  <section class="stat-tiles">
    <div class="tile-stat"><small>{{ i18n.isAr() ? 'متوسط المود' : 'Average mood' }}</small><b>@if (avgEmoji() !== '—') { <i [class]="'fa-solid fa-' + mm(avgEmoji()).icon" [style.color]="mm(avgEmoji()).color"></i> } @else { — }</b></div>
    <div class="tile-stat"><small>{{ i18n.isAr() ? 'أكتر مود' : 'Most common' }}</small><b>@if (top()) { <i [class]="'fa-solid fa-' + mm(top()).icon" [style.color]="mm(top()).color"></i> } @else { — }</b></div>
    <div class="tile-stat"><small>{{ i18n.isAr() ? 'أيام سجلتها' : 'Days logged' }}</small><b>{{ pts().length }}<span>/30</span></b></div>
  </section>

  <section class="card chart-card">
    <h3>{{ i18n.isAr() ? 'آخر 30 يوم' : 'Last 30 days' }}</h3>
    @if (pts().length < 2) {
      <div class="empty"><app-mascot [size]="110" [showBubble]="false" expr="thinking" />
        <p>{{ i18n.isAr() ? 'سجّل مودك كل يوم من الرئيسية، والرسمة هتظهر هنا' : 'Log your mood daily on Home and the chart appears here' }}</p></div>
    } @else {
      <div class="chart-wrap">
        <svg [attr.viewBox]="'0 0 ' + W + ' ' + H" class="mood-chart" direction="ltr" role="img" [attr.aria-label]="i18n.t('moodGraph')">
          <!-- recessive grid -->
          @for (s of [1, 4, 7]; track s) {
            <line [attr.x1]="PAD" [attr.x2]="W - 8" [attr.y1]="yOf(s)" [attr.y2]="yOf(s)" class="grid" />
          }
          <text [attr.x]="2" [attr.y]="yOf(7) + 4" class="axis small">{{ i18n.isAr() ? 'طاير' : 'Great' }}</text>
          <text [attr.x]="2" [attr.y]="yOf(4) + 4" class="axis small">{{ i18n.isAr() ? 'عادي' : 'Meh' }}</text>
          <text [attr.x]="2" [attr.y]="yOf(1) + 4" class="axis small">{{ i18n.isAr() ? 'زعلان' : 'Sad' }}</text>
          <defs><linearGradient id="moodArea" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stop-color="#ff3cac" stop-opacity=".28"/><stop offset="1" stop-color="#ff3cac" stop-opacity="0"/></linearGradient></defs>
          <path [attr.d]="area()" fill="url(#moodArea)" />
          <path [attr.d]="line()" class="mline" />
          @for (p of pts(); track p.day) {
            <circle [attr.cx]="p.x" [attr.cy]="p.y" r="14" class="hit" (click)="sel.set(p)" (pointerenter)="sel.set(p)" />
            <circle [attr.cx]="p.x" [attr.cy]="p.y" r="5" class="dot" [class.on]="sel()?.day === p.day" />
          }
          <text [attr.x]="PAD" [attr.y]="H - 4" class="axis small">{{ first() }}</text>
          <text [attr.x]="W - 8" [attr.y]="H - 4" class="axis small" text-anchor="end">{{ i18n.isAr() ? 'النهارده' : 'Today' }}</text>
        </svg>
        @if (sel(); as p) {
          <div class="tip" [style.left.%]="(p.x / W) * 100" [style.top.%]="(p.y / H) * 100"><i [class]="'fa-solid fa-' + mm(p.mood).icon"></i> <small>{{ p.label }}</small></div>
        }
      </div>
    }
  </section>

  <section class="card">
    <h3>{{ i18n.isAr() ? 'توزيع المود' : 'Mood mix' }}</h3>
    <div class="dist">
      @for (d of dist(); track d.mood) {
        <div class="drow"><span><i [class]="'fa-solid fa-' + mm(d.mood).icon" [style.color]="mm(d.mood).color"></i></span><div class="dbar"><i [style.width.%]="d.pct"></i></div><b>{{ d.n }}</b></div>
      }
    </div>
  </section>

  <section class="card comment-card">
    <app-mascot [size]="80" [showBubble]="false" [expr]="avg() >= 5 ? 'dance' : avg() >= 4 ? 'wink' : 'love'" />
    <div>
      <p>{{ comment() || (i18n.isAr() ? 'عايز رأيي في مودك الشهر ده؟' : 'Want my take on your month?') }}</p>
      <button class="chip" (click)="ask()" [disabled]="ai.busy() || pts().length < 2"><i class="fa-solid" [class.fa-brain]="!ai.busy()" [class.fa-spinner]="ai.busy()" [class.fa-spin]="ai.busy()"></i> {{ i18n.isAr() ? 'قولّي رأيك' : 'Tell me' }}</button>
    </div>
  </section>
  `,
})
export class MoodPage {
  readonly i18n = inject(I18n);
  readonly ai = inject(AiService);
  private store = inject(StoreService);
  private mascot = inject(MascotService);
  mm(m: string) { return MOOD_META[m] ?? MOOD_META['🙂']; }
  readonly W = 340; readonly H = 190; readonly PAD = 26;
  readonly sel = signal<Pt | null>(null);
  readonly comment = signal('');

  yOf(score: number) { return 16 + ((7 - score) / 6) * (this.H - 44); }

  /** last mood of each day, last 30 days */
  readonly pts = computed<Pt[]>(() => {
    const byDay = new Map<string, string>();
    this.store.moods().forEach(m => byDay.set(dayKey(new Date(m.at)), m.mood));
    const out: Pt[] = [];
    const fmt = new Intl.DateTimeFormat(this.i18n.isAr() ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short' });
    for (let i = 29; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const k = dayKey(d);
      const mood = byDay.get(k);
      if (!mood) continue;
      const score = MOOD_SCORE[mood] ?? 4;
      out.push({ day: k, label: fmt.format(d), mood, score, x: this.PAD + ((29 - i) / 29) * (this.W - this.PAD - 12), y: this.yOf(score) });
    }
    return out;
  });

  readonly line = computed(() => this.pts().map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' '));
  readonly area = computed(() => {
    const p = this.pts();
    if (!p.length) return '';
    return `${this.line()} L${p.at(-1)!.x} ${this.H - 28} L${p[0].x} ${this.H - 28}Z`;
  });
  readonly first = computed(() => {
    const fmt = new Intl.DateTimeFormat(this.i18n.isAr() ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short' });
    return fmt.format(new Date(Date.now() - 29 * 86400000));
  });
  readonly avg = computed(() => {
    const p = this.pts();
    return p.length ? p.reduce((s, x) => s + x.score, 0) / p.length : 0;
  });
  readonly avgEmoji = computed(() => {
    const a = Math.round(this.avg());
    return a ? Object.entries(MOOD_SCORE).find(([, v]) => v === a)?.[0] ?? '🙂' : '—';
  });
  readonly dist = computed(() => {
    const p = this.pts();
    const max = Math.max(1, ...MOODS.map(m => p.filter(x => x.mood === m).length));
    return MOODS.map(m => { const n = p.filter(x => x.mood === m).length; return { mood: m, n, pct: (n / max) * 100 }; });
  });
  readonly top = computed(() => [...this.dist()].sort((a, b) => b.n - a.n).find(d => d.n)?.mood ?? '');

  async ask() {
    this.mascot.setExpr('thinking');
    const summary = this.pts().map(p => `${p.day}:${p.mood}`).join(', ');
    const c = await this.ai.moodComment(summary, this.avg());
    this.comment.set(c);
    this.mascot.react(this.avg() >= 4 ? 'wink' : 'love');
  }
}
