import { Component, inject, input } from '@angular/core';
import { Suggestion } from '../core/models';
import { I18n } from '../core/i18n';
import { StoreService } from '../core/store.service';
import { NotifyService } from '../core/notify.service';
import { MascotService } from '../core/mascot.service';
import { confetti } from './confetti';
import { GameService } from '../core/game.service';
import { iconFor } from '../core/icons';
import { NoEmojiPipe } from './no-emoji.pipe';

@Component({
  selector: 'app-suggestion-list',
  imports: [NoEmojiPipe],
  template: `
    <div class="sugg-grid" [class.scroller]="scroll()">
      @for (s of items(); track s.title; let i = $index) {
        <article class="sugg card pop-in" [style.animation-delay.ms]="i * 90" [class.is-done]="isDone(s)">
          <div class="sugg-emoji" [style.--ic]="colors[i % colors.length]"><i [class]="'fa-solid fa-' + iconFor(s.icon || s.emoji)"></i></div>
          <div class="sugg-body">
            <h3>{{ s.title | noEmoji }}</h3>
            <p>{{ s.why | noEmoji }}</p>
            @if (s.action) { <p class="sugg-action"><i class="fa-solid fa-hand-point-left"></i> {{ s.action | noEmoji }}</p> }
            <div class="sugg-btns">
              <button class="chip" (click)="done(s, $event)" [disabled]="isDone(s)"><i class="fa-solid fa-check"></i> {{ i18n.t('done') }}</button>
              <button class="chip" (click)="remind(s)"><i class="fa-regular fa-clock"></i> {{ i18n.t('remindMe') }}</button>
              <button class="chip" (click)="copy(s)" [attr.aria-label]="i18n.t('copy')"><i class="fa-regular fa-copy"></i></button>
            </div>
          </div>
        </article>
      }
    </div>
  `,
})
export class SuggestionListComponent {
  readonly items = input<Suggestion[]>([]);
  readonly iconFor = iconFor;
  readonly colors = ['#ff3cac', '#7c4dff', '#00b8d9', '#ff9800', '#00c853'];
  /** horizontal swipe carousel on mobile */
  readonly scroll = input(false);
  readonly i18n = inject(I18n);
  readonly mascot = inject(MascotService);
  private store = inject(StoreService);
  private notify = inject(NotifyService);
  private game = inject(GameService);

  isDone(s: Suggestion) { return this.store.gamify().done.includes(s.title); }

  done(s: Suggestion, e: MouseEvent) {
    this.store.gamify.update(g => ({ ...g, done: [...g.done, s.title] }));
    confetti(e.clientX, e.clientY);
    this.game.addXp(10);
    this.mascot.react('dance');
  }

  remind(s: Suggestion) {
    this.store.reminders.update(r => [...r, {
      id: crypto.randomUUID(), title: s.title, at: Date.now() + 60 * 60_000, repeat: 'none', fired: false,
    }]);
    this.notify.toast(this.i18n.isAr() ? 'هفكرك كمان ساعة ⏰' : "I'll remind you in 1 hour ⏰", '⏰');
  }

  copy(s: Suggestion) {
    navigator.clipboard?.writeText(`${s.title}\n${s.why}${s.action ? '\n- ' + s.action : ''}`);
    this.notify.toast(this.i18n.t('copied'), 'copy');
  }
}
