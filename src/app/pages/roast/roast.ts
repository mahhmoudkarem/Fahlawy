import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { I18n } from '../../core/i18n';
import { StoreService } from '../../core/store.service';
import { AiService } from '../../core/ai.service';
import { MascotService } from '../../core/mascot.service';
import { GameService } from '../../core/game.service';
import { SoundService } from '../../core/sound.service';
import { NotifyService } from '../../core/notify.service';
import { MascotComponent } from '../../shared/mascot.component';
import { renderCard, shareImage } from '../../shared/share-card';
import { NoEmojiPipe } from '../../shared/no-emoji.pipe';
import { stripEmoji } from '../../core/icons';

@Component({
  selector: 'app-roast',
  imports: [MascotComponent, NoEmojiPipe],
  template: `
  <section class="roast">
    <h1 class="page-title"><i class="fa-solid fa-fire-flame-curved"></i> {{ i18n.t('roast') }}</h1>
    <p class="muted">{{ i18n.isAr() ? 'فهلوي هيتريق عليك بحب على حسب اللي يعرفه عنك... وبعدين شيّرها ستوري' : 'Fahlawy roasts you (lovingly) — then share it as a story' }}</p>

    <div class="roast-stage card">
      @if (text()) {
        <div class="roast-bubble pop-in"><i class="fa-solid fa-quote-right q"></i>{{ text() | noEmoji }}</div>
      }
      <app-mascot [size]="200" [showBubble]="false" />
    </div>

    <!-- hidden still mascot used to render the story image -->
    <div class="offscreen" #still><app-mascot [size]="300" [static]="true" expr="laugh" [interactive]="false" /></div>

    <div class="row-btns center-row">
      <button class="btn mega" (click)="go()" [disabled]="ai.busy()">
        {{ ai.busy() ? i18n.t('thinking') : text() ? (i18n.isAr() ? 'اتريق تاني' : 'Roast me again') : (i18n.isAr() ? 'يلا اتريق عليا' : 'Roast me') }}
      </button>
      @if (text()) {
        <button class="btn share-btn" (click)="share()" [disabled]="sharing()"><i class="fa-solid fa-share-nodes"></i> {{ i18n.isAr() ? 'شيّرها ستوري' : 'Share as story' }} <small>+15 XP</small></button>
      }
    </div>
  </section>
  `,
})
export class RoastPage {
  readonly i18n = inject(I18n);
  readonly ai = inject(AiService);
  private store = inject(StoreService);
  private mascot = inject(MascotService);
  private game = inject(GameService);
  private sound = inject(SoundService);
  private notify = inject(NotifyService);
  readonly still = viewChild<ElementRef<HTMLDivElement>>('still');
  readonly text = signal('');
  readonly sharing = signal(false);
  private sharedToday = false;

  async go() {
    this.mascot.setExpr('thinking');
    const r = await this.ai.roast();
    this.text.set(r);
    this.sound.laugh();
    this.mascot.react('laugh', 3000);
  }

  async share() {
    const svg = this.still()?.nativeElement.querySelector('svg');
    if (!svg) return;
    this.sharing.set(true);
    try {
      const ar = this.i18n.isAr();
      const blob = await renderCard({
        svg, rtl: ar,
        title: ar ? 'فهلوي اتريق عليا' : 'Fahlawy roasted me',
        text: stripEmoji(this.text()),
        footer: `${ar ? 'جرّب إنت كمان' : 'Try it'} · ${location.host}`,
      });
      const r = await shareImage(blob, 'fahlawy-roast.png', `${this.text()}\n${location.origin}`);
      if (r === 'downloaded') this.notify.toast(ar ? 'الصورة نزلت، ارفعها ستوري 📲' : 'Saved! Post it as a story 📲', 'download');
      if (!this.sharedToday) { this.sharedToday = true; this.game.addXp(15); }
      this.mascot.react('cool');
    } catch (e) {
      console.warn(e);
    } finally {
      this.sharing.set(false);
    }
  }
}
