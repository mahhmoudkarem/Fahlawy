import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { I18n } from '../../core/i18n';
import { StoreService, today } from '../../core/store.service';
import { AiService } from '../../core/ai.service';
import { MascotService, Expr } from '../../core/mascot.service';
import { GameService } from '../../core/game.service';
import { SoundService } from '../../core/sound.service';
import { MascotComponent } from '../../shared/mascot.component';
import { confetti } from '../../shared/confetti';

interface Q { key: string; ar: string; en: string; opts: { v: string; e: string; ar: string; en: string; x: Expr }[]; }

const QS: Q[] = [
  {
    key: 'energy', ar: 'طاقتك عاملة إيه النهارده؟', en: "How's your energy today?",
    opts: [
      { v: 'high', e: 'bolt', ar: 'فُل الفُل', en: 'Full power', x: 'dance' },
      { v: 'mid', e: 'face-smile', ar: 'نص نص', en: 'So-so', x: 'wink' },
      { v: 'low', e: 'battery-quarter', ar: 'فاصل شحن', en: 'Low battery', x: 'sleepy' },
    ],
  },
  {
    key: 'focus', ar: 'ناوي على إيه النهارده؟', en: "What's today about?",
    opts: [
      { v: 'work', e: 'briefcase', ar: 'شغل / مذاكرة', en: 'Work / study', x: 'cool' },
      { v: 'home', e: 'house', ar: 'قاعد في البيت', en: 'Staying home', x: 'happy' },
      { v: 'out', e: 'champagne-glasses', ar: 'خروج وفسحة', en: 'Going out', x: 'excited' },
      { v: 'fit', e: 'dumbbell', ar: 'رياضة وصحة', en: 'Fitness', x: 'excited' },
      { v: 'rest', e: 'spa', ar: 'راحة وفصلان', en: 'Rest day', x: 'sleepy' },
    ],
  },
  {
    key: 'budget', ar: 'والمحفظة؟', en: 'And the wallet?',
    opts: [
      { v: 'broke', e: 'coins', ar: 'مفلس رسمي', en: 'Broke', x: 'cry' },
      { v: 'ok', e: 'money-bill-wave', ar: 'عادي', en: 'Okay', x: 'wink' },
      { v: 'rich', e: 'gem', ar: 'مرتاح', en: 'Comfy', x: 'cool' },
    ],
  },
];

@Component({
  selector: 'app-checkin',
  imports: [FormsModule, MascotComponent],
  template: `
  <section class="checkin">
    <div class="steps">@for (q of qs; track q.key; let i = $index) { <i [class.on]="i <= step()"></i> }<i [class.on]="step() >= 3"></i></div>
    <app-mascot [size]="150" />

    @if (step() < 3) {
      <h1 class="q-title pop-in">{{ i18n.isAr() ? q().ar : q().en }}</h1>
      <div class="answers">
        @for (o of q().opts; track o.v; let i = $index) {
          <button class="answer pop-in" [style.animation-delay.ms]="i * 70" (click)="pick(o.v, o.x)">
            <span class="ans-ic" [style.--ac]="colors[i % colors.length]"><i [class]="'fa-solid fa-' + o.e"></i></span>{{ i18n.isAr() ? o.ar : o.en }}
          </button>
        }
      </div>
    } @else if (step() === 3) {
      <h1 class="q-title pop-in">{{ i18n.isAr() ? 'في حاجة معينة نفسك تعملها النهارده؟' : 'Anything specific you want to do today?' }}</h1>
      <input class="input big-input" [(ngModel)]="wish" [placeholder]="i18n.isAr() ? 'اختياري... مثلاً: أخلّص التاسك بتاع الشغل' : 'Optional... e.g. finish that task'" (keyup.enter)="build()" />
      <button class="btn mega" (click)="build()"><i class="fa-solid fa-wand-magic-sparkles"></i> {{ i18n.isAr() ? 'اعملي الخطة' : 'Make my plan' }}</button>
    } @else {
      <h1 class="q-title">{{ i18n.isAr() ? 'بطبخلك الخطة...' : 'Cooking your plan...' }}</h1>
      <div class="loader"><span></span><span></span><span></span></div>
    }
  </section>
  `,
})
export class CheckinPage implements OnInit {
  readonly i18n = inject(I18n);
  private store = inject(StoreService);
  private ai = inject(AiService);
  private mascot = inject(MascotService);
  private game = inject(GameService);
  private sound = inject(SoundService);
  private router = inject(Router);
  readonly qs = QS;
  readonly colors = ['#ff3cac', '#7c4dff', '#00b8d9', '#ff9800', '#00c853'];
  readonly step = signal(0);
  readonly q = computed(() => QS[Math.min(this.step(), QS.length - 1)]);
  answers: Record<string, string> = {};
  wish = '';

  ngOnInit() {
    const n = this.store.profile().name;
    this.mascot.say(this.i18n.isAr() ? `صباحك فل يا ${n || 'معلم'} ☀️ 3 أسئلة بس!` : `Morning ${n || 'boss'} ☀️ just 3 taps!`, 'excited');
  }

  pick(v: string, x: Expr) {
    this.answers[this.q().key] = v;
    this.sound.pop();
    this.mascot.react(x, 1800);
    this.step.update(s => s + 1);
  }

  async build() {
    if (this.wish.trim()) this.answers['wish'] = this.wish.trim();
    this.step.set(4);
    this.mascot.setExpr('thinking');
    const { summary, plan } = await this.ai.dayPlan(this.answers);
    this.store.checkin.set({ day: today(), answers: this.answers, plan, done: [], summary });
    confetti(window.innerWidth / 2, window.innerHeight / 3, 70);
    this.game.addXp(20);
    this.mascot.say(summary, 'dance');
    this.router.navigateByUrl('/');
  }
}
