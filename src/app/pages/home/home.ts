import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { I18n } from '../../core/i18n';
import { StoreService, today } from '../../core/store.service';
import { AiService } from '../../core/ai.service';
import { MascotService, Expr } from '../../core/mascot.service';
import { GameService } from '../../core/game.service';
import { SoundService } from '../../core/sound.service';
import { MascotComponent } from '../../shared/mascot.component';
import { SuggestionListComponent } from '../../shared/suggestion-list.component';
import { confetti } from '../../shared/confetti';
import { Offline } from '../../core/offline';
import { occasionsFor } from '../../core/occasions';
import { MOODS } from '../../core/models';
import { MOOD_META, iconFor, stripEmoji } from '../../core/icons';

@Component({
  selector: 'app-home',
  imports: [MascotComponent, SuggestionListComponent, RouterLink],
  template: `
  <!-- HERO -->
  <section class="hero2">
    <div class="hero2-text">
      <p class="hello"><i [class]="'fa-solid fa-' + greetIcon()"></i> {{ greeting() }}</p>
      <h1 class="title-xl"><span class="grad-text">{{ store.profile().name || i18n.t('appName') }}</span> <span class="wave"><i class="fa-solid fa-hand"></i></span></h1>
      <div class="hero-stats">
        <div class="ring" [style.--p]="game.progress()">
          <b>{{ game.level() }}</b><small>{{ i18n.t('level') }}</small>
        </div>
        <div class="stat-col">
          <span class="flame" [class.hot]="store.gamify().streak >= 3"><i class="fa-solid fa-fire"></i> {{ store.gamify().streak }} <small>{{ i18n.t('streak') }}</small></span>
          <span class="xp-line"><i class="fa-solid fa-star"></i> {{ store.gamify().xp }} XP</span>
        </div>
        <button class="chest-btn" [class.ready]="game.chestReady()" (click)="chest()" [attr.aria-label]="i18n.t('chest')">
          <i class="fa-solid" [class.fa-gift]="game.chestReady()" [class.fa-box]="!game.chestReady()"></i>
        </button>
      </div>
    </div>
    <div class="hero2-mascot"><app-mascot [size]="mascotSize" bubbleSide="corner" /></div>
  </section>

  <!-- OCCASION -->
  @if (occasion(); as o) {
    <section class="occasion pop-in" [style.background]="o.grad" (click)="mascot.say(i18n.isAr() ? o.msgAr : o.msgEn, 'love')">
      <div class="decor">@for (d of o.decor; track $index) { <span [style.animation-delay.s]="$index * .5" [style.inset-inline-start.%]="10 + $index * 18"><i [class]="'fa-solid fa-' + d"></i></span> }</div>
      <b><i [class]="'fa-solid fa-' + o.icon"></i> {{ i18n.isAr() ? o.ar : o.en }}</b>
      <p>{{ noEmoji(i18n.isAr() ? o.msgAr : o.msgEn) }}</p>
    </section>
  }

  <!-- CHECK-IN / DAY PLAN -->
  @if (store.checkin().day !== todayKey) {
    <a routerLink="/checkin" class="card checkin-cta pop-in">
      <span class="big-emoji"><i class="fa-solid fa-sun"></i></span>
      <div>
        <b>{{ i18n.isAr() ? '3 أسئلة سريعة وأعملك خطة النهارده' : '3 quick taps your plan for today' }}</b>
        <small>+20 XP · {{ i18n.isAr() ? '10 ثواني بس' : '10 seconds' }}</small>
      </div>
      <span class="go"><i class="fa-solid fa-arrow-left"></i></span>
    </a>
  } @else {
    <section class="card plan-card">
      <div class="sec-head tight">
        <h2><i class="fa-solid fa-calendar-check"></i> {{ i18n.t('dayPlan') }}</h2>
        <span class="pill">{{ store.checkin().done.length }}/{{ store.checkin().plan.length }}</span>
      </div>
      @if (store.checkin().summary) { <p class="muted small">{{ noEmoji(store.checkin().summary) }}</p> }
      <div class="pbar"><span [style.width.%]="planPct()"></span></div>
      <ol class="timeline">
        @for (p of store.checkin().plan; track $index; let i = $index) {
          <li [class.done]="store.checkin().done.includes(i)" (click)="togglePlan(i, $event)">
            <span class="t">{{ p.time }}</span>
            <span class="dot"><i [class]="'fa-solid fa-' + (store.checkin().done.includes(i) ? 'circle-check' : iconFor(p.icon || p.emoji, 'clock'))"></i></span>
            <div><b>{{ noEmoji(p.title) }}</b><small>{{ noEmoji(p.tip) }}</small></div>
          </li>
        }
      </ol>
    </section>
  }

  <!-- MOOD -->
  <section class="card mood-card">
    <div class="sec-head tight"><h2>{{ i18n.t('howMood') }}</h2><a routerLink="/mood" class="chip small-chip"><i class="fa-solid fa-chart-line"></i></a></div>
    <div class="moods">
      @for (m of moods; track m) {
        <button class="mood" [class.on]="store.currentMood() === m" [style.--mc]="mood(m).color" (click)="setMood(m, $event)" [attr.aria-label]="i18n.isAr() ? mood(m).ar : mood(m).en"><i [class]="'fa-solid fa-' + mood(m).icon"></i></button>
      }
    </div>
  </section>

  <!-- DAILY CHALLENGE -->
  <section class="card fun-card c1" [class.done]="store.daily().challengeDone">
    <h3><i class="fa-solid fa-bullseye"></i> {{ i18n.t('challenge') }} <small>+15 XP</small></h3>
    <p class="big-line">{{ noEmoji(store.daily().challenge) }}</p>
    <button class="chip light" (click)="doneChallenge($event)" [disabled]="store.daily().challengeDone">
      @if (store.daily().challengeDone) { <i class="fa-solid fa-trophy"></i> } @else { <i class="fa-solid fa-check"></i> {{ i18n.t('done') }} }
    </button>
  </section>

  <!-- IDEAS -->
  <section>
    <div class="sec-head">
      <h2><i class="fa-solid fa-wand-magic-sparkles"></i> {{ i18n.t('todayIdeas') }}</h2>
      <button class="chip" (click)="load(true)" [disabled]="ai.busy()"><i class="fa-solid fa-rotate" [class.fa-spin]="ai.busy()"></i></button>
    </div>
    @if (ai.busy() && !store.daily().pack) { <div class="skeleton-row"><i></i><i></i></div> }
    <app-suggestion-list [items]="store.daily().pack?.items ?? []" [scroll]="true" />
  </section>

  <!-- FUN TILES -->
  <section class="tiles">
    <a routerLink="/snap" [queryParams]="{ m: 'fridge' }" class="tile t1"><span><i class="fa-solid fa-kitchen-set"></i></span>{{ i18n.isAr() ? 'صوّر التلاجة' : 'Snap your fridge' }}</a>
    <a routerLink="/snap" [queryParams]="{ m: 'outfit' }" class="tile t2"><span><i class="fa-solid fa-shirt"></i></span>{{ i18n.isAr() ? 'قيّم لبسي' : 'Rate my outfit' }}</a>
    <a routerLink="/roast" class="tile t3"><span><i class="fa-solid fa-fire-flame-curved"></i></span>{{ i18n.t('roast') }}</a>
    <a routerLink="/decide" class="tile t4"><span><i class="fa-solid fa-dice"></i></span>{{ i18n.t('decide') }}</a>
    <a routerLink="/duel" class="tile t5"><span><i class="fa-solid fa-bolt"></i></span>{{ i18n.t('duel') }}</a>
    <a routerLink="/wardrobe" class="tile t6"><span><i class="fa-solid fa-crown"></i></span>{{ i18n.t('wardrobe') }}</a>
  </section>

  <section class="card fun-card c2" (click)="newJoke()">
    <h3><i class="fa-solid fa-face-laugh-squint"></i> {{ i18n.t('joke') }}</h3>
    <p class="big-line">{{ noEmoji(joke()) }}</p>
  </section>
  `,
})
export class HomePage implements OnInit {
  readonly i18n = inject(I18n);
  readonly store = inject(StoreService);
  readonly ai = inject(AiService);
  readonly game = inject(GameService);
  readonly router = inject(Router);
  readonly mascot = inject(MascotService);
  private sound = inject(SoundService);
  readonly moods = MOODS;
  readonly iconFor = iconFor;
  readonly noEmoji = stripEmoji;
  mood(m: string) { return MOOD_META[m]; }
  greetIcon = computed(() => { const h = new Date().getHours(); return h < 5 ? 'moon' : h < 12 ? 'sun' : h < 18 ? 'cloud-sun' : 'moon'; });
  readonly todayKey = today();
  readonly mascotSize = window.innerWidth < 600 ? 140 : 210;
  readonly joke = signal(Offline.joke(this.store.lang()));
  readonly occasion = computed(() => occasionsFor(new Date(), this.store.settings())[0]);
  readonly planPct = computed(() => {
    const c = this.store.checkin();
    return c.plan.length ? (c.done.length / c.plan.length) * 100 : 0;
  });

  greeting = computed(() => {
    const h = new Date().getHours();
    const n = this.store.profile().name;
    if (h < 5) return `${this.i18n.t('night')} ${n}?`;
    if (h < 12) return this.i18n.t('morning');
    if (h < 18) return this.i18n.t('afternoon');
    return this.i18n.t('evening');
  });

  ngOnInit() {
    this.store.touchDay();
    if (this.store.daily().day !== today()) {
      this.store.daily.set({ day: today(), pack: null, challenge: Offline.challenge(this.store.lang()), challengeDone: false });
      this.load(false);
    }
    const o = this.occasion();
    if (o?.item) this.game.unlockSpecial(o.item, this.i18n.isAr() ? `هدية ${o.ar}!` : `${o.en} gift!`);
    const n = this.store.profile().name;
    const hi = o
      ? (this.i18n.isAr() ? o.msgAr : o.msgEn)
      : this.i18n.isAr()
        ? `منوّر يا ${n || 'باشا'}! ${this.game.chestReady() ? 'صندوق النهارده مستنيك 🎁' : 'يلا نكسّر الدنيا النهارده 💪'}`
        : `Hey ${n || 'boss'}! ${this.game.chestReady() ? "Today's chest is waiting 🎁" : "Let's crush today 💪"}`;
    setTimeout(() => this.mascot.say(hi, o ? 'love' : 'excited', false), 500);
  }

  async load(force: boolean) {
    if (!force && this.store.daily().pack) return;
    this.mascot.setExpr('thinking');
    const pack = await this.ai.suggestions(undefined, '', 5);
    this.store.daily.update(d => ({ ...d, pack }));
    if (pack.joke) this.joke.set(pack.joke);
    this.mascot.react('excited');
  }

  chest() {
    if (!this.game.chestReady()) {
      this.mascot.say(this.i18n.isAr() ? 'فتحته النهارده خلاص 😏 تعالى بكرة' : 'Already opened today 😏 come back tomorrow', 'wink');
      return;
    }
    confetti(window.innerWidth / 2, window.innerHeight / 3, 60);
    this.sound.whoosh();
    this.game.openChest();
    this.mascot.react('excited');
  }

  togglePlan(i: number, e: MouseEvent) {
    const c = this.store.checkin();
    if (c.done.includes(i)) {
      this.store.checkin.set({ ...c, done: c.done.filter(x => x !== i) });
      this.sound.pop();
      return;
    }
    this.store.checkin.set({ ...c, done: [...c.done, i] });
    confetti(e.clientX, e.clientY, 22);
    this.game.addXp(10);
    if (c.done.length + 1 === c.plan.length) {
      this.mascot.say(this.i18n.isAr() ? 'خلّصت خطة النهارده كلها!! إنت أسطورة 👑' : 'You finished the whole plan!! Legend 👑', 'dance');
    } else this.mascot.react('excited');
  }

  doneChallenge(e: MouseEvent) {
    this.store.daily.update(d => ({ ...d, challengeDone: true }));
    confetti(e.clientX, e.clientY, 40);
    this.game.addXp(15);
    this.mascot.say(this.i18n.isAr() ? 'تحدي اتكسر! 💪🔥' : 'Challenge crushed! 💪🔥', 'cool');
  }

  setMood(m: string, e: MouseEvent) {
    this.store.moods.update(a => [...a, { mood: m, at: Date.now() }].slice(-200));
    // mood no longer triggers a new AI request — keeps replies fast on the free tier
    confetti(e.clientX, e.clientY, 16);
    if (this.store.gamify().moodXpDay !== today()) {
      this.store.gamify.update(g => ({ ...g, moodXpDay: today() }));
      this.game.addXp(5);
    } else this.sound.pop();
    const ar: Record<string, [string, Expr]> = {
      '🤩': ['يا سلاام! الطاقة دي لازم تتستغل 🚀', 'dance'], '😄': ['حلو أوي! خلينا نحافظ على المود ده 😎', 'cool'],
      '🙂': ['تمام، هنعلّي المود شوية 📈', 'wink'], '😐': ['ماشي... هطلعلك حاجة تفرفشك 😏', 'thinking'],
      '😴': ['شكلك محتاج قهوة أو قيلولة ☕', 'sleepy'], '😤': ['اهدى يا وحش... خد نفس عميق 🌬️', 'angry'],
      '😢': ['تعالى هنا 🤗 أنا معاك، ونطلع من ده سوا', 'cry'],
    };
    const en: Record<string, [string, Expr]> = {
      '🤩': ["Wooo! Let's use that energy 🚀", 'dance'], '😄': ['Love it! Keep it up 😎', 'cool'], '🙂': ["Nice, let's level it up 📈", 'wink'],
      '😐': ['Okay... let me find something fun 😏', 'thinking'], '😴': ['Coffee or a nap? ☕', 'sleepy'], '😤': ['Easy, tiger... deep breath 🌬️', 'angry'],
      '😢': ['Come here 🤗 I got you', 'cry'],
    };
    const [txt, ex] = (this.i18n.isAr() ? ar : en)[m];
    this.mascot.say(txt, ex);
    if (m === '😢') setTimeout(() => this.mascot.setExpr('love'), 3500);
  }

  newJoke() {
    this.joke.set(Offline.joke(this.store.lang()));
    this.sound.laugh();
    this.mascot.say(this.joke(), 'laugh');
  }
}
