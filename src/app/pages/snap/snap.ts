import { Component, ElementRef, OnInit, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { I18n } from '../../core/i18n';
import { AiService } from '../../core/ai.service';
import { MascotService } from '../../core/mascot.service';
import { GameService } from '../../core/game.service';
import { SoundService } from '../../core/sound.service';
import { NotifyService } from '../../core/notify.service';
import { MascotComponent } from '../../shared/mascot.component';
import { MdPipe } from '../../shared/md.pipe';
import { renderCard, shareImage } from '../../shared/share-card';
import { confetti } from '../../shared/confetti';
import { toJpeg } from '../../shared/image';
import { stripEmoji } from '../../core/icons';

type Mode = 'fridge' | 'outfit' | 'any';


@Component({
  selector: 'app-snap',
  imports: [FormsModule, MascotComponent, MdPipe],
  template: `
  <h1 class="page-title"><i class="fa-solid fa-camera"></i> {{ i18n.isAr() ? 'صوّر وأنا أقولك' : 'Snap & I tell you' }}</h1>
  <div class="mode-tabs">
    <button class="chip" [class.on]="mode() === 'fridge'" (click)="setMode('fridge')"><i class="fa-solid fa-kitchen-set"></i> {{ i18n.isAr() ? 'التلاجة' : 'Fridge' }}</button>
    <button class="chip" [class.on]="mode() === 'outfit'" (click)="setMode('outfit')"><i class="fa-solid fa-shirt"></i> {{ i18n.isAr() ? 'لبسي' : 'My outfit' }}</button>
    <button class="chip" [class.on]="mode() === 'any'" (click)="setMode('any')"><i class="fa-solid fa-wand-magic-sparkles"></i> {{ i18n.isAr() ? 'أي حاجة' : 'Anything' }}</button>
  </div>

  <section class="card snap-card">
    @if (img()) {
      <div class="preview"><img [src]="img()" alt="" />
        @if (score()) { <div class="score pop-in">{{ score() }}/10</div> }
        @if (ai.busy()) { <div class="scan"></div> }
      </div>
    } @else {
      <div class="snap-empty">
        <app-mascot [size]="130" [showBubble]="false" />
        <p>{{ hint() }}</p>
      </div>
    }
    <div class="row-btns center-row">
      <label class="btn"><i class="fa-solid fa-camera"></i> {{ i18n.isAr() ? 'صوّر' : 'Camera' }}
        <input type="file" accept="image/*" capture="environment" hidden (change)="onFile($event)" /></label>
      <label class="btn ghost"><i class="fa-solid fa-image"></i> {{ i18n.isAr() ? 'من الجاليري' : 'Gallery' }}
        <input type="file" accept="image/*" hidden (change)="onFile($event)" /></label>
    </div>
    <input class="input" [(ngModel)]="note" [placeholder]="i18n.isAr() ? 'ملاحظة (اختياري): مثلاً رايح فرح' : 'Note (optional): e.g. going to a wedding'" />
    <button class="btn mega" (click)="analyze()" [disabled]="!img() || ai.busy()">{{ ai.busy() ? i18n.t('thinking') : (i18n.isAr() ? 'حلّل يا فهلوي' : 'Analyze') }}</button>
  </section>

  @if (result()) {
    <section class="card result-card pop-in">
      <div class="md" [innerHTML]="result() | md"></div>
      @if (mode() === 'outfit' && score()) {
        <button class="btn share-btn" (click)="share()"><i class="fa-solid fa-share-nodes"></i> {{ i18n.isAr() ? 'شيّر التقييم' : 'Share rating' }}</button>
      }
    </section>
  }
  <div class="offscreen" #still><app-mascot [size]="300" [static]="true" [expr]="(score() ?? 0) >= 8 ? 'love' : (score() ?? 0) >= 5 ? 'wink' : 'shocked'" [interactive]="false" /></div>
  `,
})
export class SnapPage implements OnInit {
  readonly i18n = inject(I18n);
  readonly ai = inject(AiService);
  private mascot = inject(MascotService);
  private game = inject(GameService);
  private sound = inject(SoundService);
  private notify = inject(NotifyService);
  private route = inject(ActivatedRoute);
  readonly still = viewChild<ElementRef<HTMLDivElement>>('still');
  readonly mode = signal<Mode>('fridge');
  readonly img = signal('');
  readonly result = signal('');
  readonly score = signal<number | undefined>(undefined);
  note = '';

  ngOnInit() {
    const m = this.route.snapshot.queryParamMap.get('m') as Mode | null;
    if (m) this.mode.set(m);
  }

  hint() {
    const ar = this.i18n.isAr();
    return stripEmoji({
      fridge: ar ? 'صوّر التلاجة وأنا أقولك تطبخ إيه حالاً 🍳' : 'Snap your fridge and I tell you what to cook 🍳',
      outfit: ar ? 'صوّر لبسك (مراية أو حد يصوّرك) وأنا أقيّمه 😎' : 'Snap your outfit and I rate it 😎',
      any: ar ? 'صوّر أي حاجة وأنا أطلعلك اقتراحات عليها ✨' : 'Snap anything and get ideas ✨',
    }[this.mode()]);
  }

  setMode(m: Mode) { this.mode.set(m); this.result.set(''); this.score.set(undefined); this.sound.pop(); }

  async onFile(e: Event) {
    const f = (e.target as HTMLInputElement).files?.[0];
    (e.target as HTMLInputElement).value = '';
    if (!f) return;
    this.img.set(await toJpeg(f));
    this.result.set('');
    this.score.set(undefined);
    this.mascot.react('excited');
  }

  async analyze() {
    this.mascot.setExpr('thinking');
    try {
      const r = await this.ai.vision(this.img(), this.mode(), this.note);
      this.result.set(r.text);
      this.score.set(r.score);
      this.game.addXp(5);
      if (r.score) {
        if (r.score >= 8) { confetti(window.innerWidth / 2, 200, 60); this.mascot.say(this.i18n.isAr() ? `${r.score}/10 يا جامد 🔥` : `${r.score}/10 fire 🔥`, 'love'); }
        else if (r.score >= 5) this.mascot.say(`${r.score}/10 👌`, 'wink');
        else { this.sound.sad(); this.mascot.say(`${r.score}/10 😬`, 'shocked'); }
      } else this.mascot.react('excited');
    } catch (e) {
      this.mascot.react('cry');
      this.notify.toast((e as Error).message || 'Error', 'triangle-exclamation');
    }
  }

  async share() {
    const svg = this.still()?.nativeElement.querySelector('svg');
    if (!svg) return;
    const ar = this.i18n.isAr();
    const first = this.result().split('\n').map(l => l.replace(/[*#\-•]/g, '').trim()).filter(Boolean).slice(-1)[0] ?? '';
    const blob = await renderCard({
      svg, rtl: ar, badge: `${this.score()}/10`,
      title: ar ? 'فهلوي قيّم لبسي' : 'Fahlawy rated my fit',
      text: stripEmoji(first).slice(0, 180),
      footer: `${ar ? 'قيّم لبسك إنت كمان' : 'Rate yours'} · ${location.host}`,
    });
    await shareImage(blob, 'fahlawy-outfit.png', location.origin);
  }
}
