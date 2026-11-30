import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { I18n } from '../../core/i18n';
import { StoreService } from '../../core/store.service';
import { MascotService } from '../../core/mascot.service';
import { NotifyService } from '../../core/notify.service';
import { MascotComponent } from '../../shared/mascot.component';
import { confetti } from '../../shared/confetti';
import { Profile } from '../../core/models';
import { SoundService } from '../../core/sound.service';
import { GameService } from '../../core/game.service';

const INTERESTS = {
  ar: ['أكل', 'رياضة', 'جيمز', 'أفلام', 'مزيكا', 'قراية', 'سفر', 'تكنولوجيا', 'موضة', 'طبخ', 'فن', 'بيزنس'],
  en: ['Food', 'Sports', 'Gaming', 'Movies', 'Music', 'Reading', 'Travel', 'Tech', 'Fashion', 'Cooking', 'Art', 'Business'],
};
const GOALS = {
  ar: ['أخس', 'أحوش فلوس', 'أنظم وقتي', 'أتعلم حاجة جديدة', 'أنام كويس', 'أبقى أهدى', 'أترقى في شغلي', 'أخرج أكتر'],
  en: ['Lose weight', 'Save money', 'Manage time', 'Learn something', 'Sleep better', 'Be calmer', 'Grow my career', 'Go out more'],
};

@Component({
  selector: 'app-onboarding',
  imports: [FormsModule, MascotComponent],
  template: `
  <section class="onb">
    <div class="onb-top">
      <app-mascot [size]="150" />
      <div class="progress"><span [style.width.%]="(step() + 1) / 5 * 100"></span></div>
    </div>

    <div class="card onb-card pop-in">
      @switch (step()) {
        @case (0) {
          <h2 class="grad-text">{{ i18n.t('name') }}</h2>
          <input class="input big" [(ngModel)]="p.name" [placeholder]="i18n.isAr() ? 'مثلاً: أحمد' : 'e.g. Alex'" (keyup.enter)="next()" />
          <label class="lbl">{{ i18n.t('gender') }}</label>
          <div class="chips">
            <button class="chip" [class.on]="p.gender === 'male'" (click)="p.gender = 'male'"><i class="fa-solid fa-person"></i> {{ i18n.t('male') }}</button>
            <button class="chip" [class.on]="p.gender === 'female'" (click)="p.gender = 'female'"><i class="fa-solid fa-person-dress"></i> {{ i18n.t('female') }}</button>
          </div>
          <div class="row2">
            <div><label class="lbl">{{ i18n.t('age') }}</label><input class="input" type="number" [(ngModel)]="p.age" /></div>
            <div><label class="lbl">{{ i18n.t('city') }}</label><input class="input" [(ngModel)]="p.city" /></div>
          </div>
          <label class="lbl">{{ i18n.t('job') }}</label>
          <input class="input" [(ngModel)]="p.job" />
        }
        @case (1) {
          <h2 class="grad-text">{{ i18n.t('interests') }}</h2>
          <div class="chips">
            @for (x of interests(); track x) {
              <button class="chip" [class.on]="p.interests.includes(x)" (click)="toggle(p.interests, x)">{{ x }}</button>
            }
          </div>
        }
        @case (2) {
          <h2 class="grad-text">{{ i18n.t('goals') }}</h2>
          <div class="chips">
            @for (x of goals(); track x) {
              <button class="chip" [class.on]="p.goals.includes(x)" (click)="toggle(p.goals, x)">{{ x }}</button>
            }
          </div>
        }
        @case (3) {
          <h2 class="grad-text">{{ i18n.t('budget') }}</h2>
          <div class="chips">
            <button class="chip" [class.on]="p.budget === 'low'" (click)="p.budget = 'low'">{{ i18n.t('bLow') }}</button>
            <button class="chip" [class.on]="p.budget === 'mid'" (click)="p.budget = 'mid'">{{ i18n.t('bMid') }}</button>
            <button class="chip" [class.on]="p.budget === 'high'" (click)="p.budget = 'high'">{{ i18n.t('bHigh') }}</button>
          </div>
          <div class="row2">
            <div><label class="lbl">{{ i18n.t('diet') }}</label><input class="input" [(ngModel)]="p.diet" [placeholder]="i18n.isAr() ? 'باكل أي حاجة' : 'I eat anything'" /></div>
            <div><label class="lbl">{{ i18n.t('sleep') }}</label><input class="input" [(ngModel)]="p.sleep" placeholder="1:00 AM" /></div>
          </div>
          <label class="lbl">{{ i18n.t('notes') }}</label>
          <textarea class="input" rows="3" [(ngModel)]="p.notes"></textarea>
        }
        @case (4) {
          <h2 class="grad-text">{{ i18n.t('humor') }}</h2>
          <div class="answers">
            <button class="answer" [class.on]="humor === 1" (click)="pickHumor(1)"><span class="ans-ic" style="--ac:#00b8d9"><i class="fa-solid fa-user-tie"></i></span>{{ i18n.t('h1') }}</button>
            <button class="answer" [class.on]="humor === 2" (click)="pickHumor(2)"><span class="ans-ic" style="--ac:#ff9800"><i class="fa-solid fa-face-laugh-beam"></i></span>{{ i18n.t('h2') }}</button>
            <button class="answer" [class.on]="humor === 3" (click)="pickHumor(3)"><span class="ans-ic" style="--ac:#ff3cac"><i class="fa-solid fa-face-grin-tongue-wink"></i></span>{{ i18n.t('h3') }}</button>
          </div>
          <button class="btn ghost full-w" (click)="notify.requestPermission()"><i class="fa-solid fa-bell"></i> {{ i18n.t('enableNotif') }}</button>
        }
      }

      <div class="onb-nav">
        @if (step() > 0) { <button class="btn ghost" (click)="step.set(step() - 1)">{{ i18n.t('back') }}</button> }
        <span class="spacer"></span>
        @if (step() < 4) {
          <button class="btn" (click)="next()">{{ i18n.t('next') }} <i class="fa-solid fa-arrow-left flip-ltr"></i></button>
        } @else {
          <button class="btn mega" (click)="finish($event)">{{ i18n.t('start') }}</button>
        }
      </div>
    </div>
  </section>
  `,
})
export class OnboardingPage implements OnInit {
  readonly i18n = inject(I18n);
  readonly notify = inject(NotifyService);
  private store = inject(StoreService);
  private mascot = inject(MascotService);
  private router = inject(Router);
  readonly step = signal(0);
  private sound = inject(SoundService);
  private game = inject(GameService);
  p: Profile = structuredClone(this.store.profile());
  humor: 1 | 2 | 3 = this.store.settings().humor;

  private lines = {
    ar: ['أهلاً! أنا فهلوي 🤖 مساعدك اللي هيقترح عليك في كل حاجة. عرّفني بنفسك!', 'قولّي بتحب إيه عشان اقتراحاتي تبقى على مزاجك 😋', 'وإيه أحلامك؟ أنا هزن عليك لحد ما تحققها 😤', 'شوية تفاصيل كمان وأبقى عارفك أكتر من أمك 😂', 'آخر خطوة! أهزر معاك قد إيه؟ 😏'],
    en: ["Hi! I'm Fahlawy 🤖 your sidekick for literally everything. Introduce yourself!", 'What do you love? So my ideas match your vibe 😋', "Your goals? I'll nag you until you get there 😤", "A few more details and I'll know you better than your mom 😂", 'Last step! How savage should I be? 😏'],
  };

  interests = () => INTERESTS[this.i18n.lang()];
  goals = () => GOALS[this.i18n.lang()];
  pickHumor(h: 1 | 2 | 3) {
    this.humor = h;
    this.sound.pop();
    const ar = this.i18n.isAr();
    if (h === 1) this.mascot.say(ar ? 'تحت أمرك يا فندم 🎩' : 'At your service 🎩', 'happy');
    if (h === 2) this.mascot.say(ar ? 'ده أنا هموّتك من الضحك 😄' : "I'll make you laugh 😄", 'wink');
    if (h === 3) this.mascot.say(ar ? 'إنت اللي جبته لنفسك 😈🤪' : 'You asked for it 😈🤪', 'laugh');
  }

  ngOnInit() { setTimeout(() => this.mascot.say(this.lines[this.i18n.lang()][0], 'excited'), 500); }

  toggle(arr: string[], x: string) {
    const i = arr.indexOf(x);
    i >= 0 ? arr.splice(i, 1) : arr.push(x);
  }

  next() {
    this.step.update(s => s + 1);
    this.sound.pop();
    const line = this.lines[this.i18n.lang()][this.step()];
    this.mascot.say(this.step() === 1 && this.p.name ? `${this.p.name}! ${line}` : line, this.step() === 3 ? 'love' : 'happy');
  }

  finish(e: MouseEvent) {
    this.store.profile.set(this.p);
    this.store.settings.update(s => ({ ...s, humor: this.humor, onboarded: true }));
    this.game.addXp(10);
    confetti(e.clientX, e.clientY, 60);
    this.router.navigateByUrl('/');
  }
}
