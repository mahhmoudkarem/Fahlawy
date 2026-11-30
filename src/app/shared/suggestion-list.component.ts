import { Component, inject, input } from '@angular/core';
import { Suggestion } from '../core/models';
import { I18n } from '../core/i18n';
import { StoreService } from '../core/store.service';
import { NotifyService } from '../core/notify.service';
import { MascotService } from '../core/mascot.service';
import { confetti } from './confetti';
import { GameService } from '../core/game.service';

@Component({
  selector: 'app-suggestion-list',
  template: `
    <div class="sugg-grid" [class.scroller]="scroll()">
      @for (s of items(); track s.title; let i = $index) {
        <article class="sugg card pop-in" [style.animation-delay.ms]="i * 90" [class.is-done]="isDone(s)">
          <div class="sugg-emoji">{{ s.emoji }}</div>
          <div class="sugg-body">
            <h3>{{ s.title }}</h3>
            <p>{{ s.why }}</p>
            @if (s.action) { <p class="sugg-action">👉 {{ s.action }}</p> }
            <div class="sugg-btns">
              <button class="chip" (click)="done(s, $event)" [disabled]="isDone(s)">{{ i18n.t('done') }}</button>
              <button class="chip" (click)="remind(s)">⏰ {{ i18n.t('remindMe') }}</button>
              <button class="chip" (click)="copy(s)">📋</button>
            </div>
          </div>
        </article>
      }
    </div>
  `,
})
export class SuggestionListComponent {
  readonly items = input<Suggestion[]>([]);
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
      id: crypto.randomUUID(), title: `${s.emoji} ${s.title}`, at: Date.now() + 60 * 60_000, repeat: 'none', fired: false,
    }]);
    this.notify.toast(this.i18n.isAr() ? 'هفكرك كمان ساعة ⏰' : "I'll remind you in 1 hour ⏰", '⏰');
  }

  copy(s: Suggestion) {
    navigator.clipboard?.writeText(`${s.emoji} ${s.title}\n${s.why}${s.action ? '\n👉 ' + s.action : ''}`);
    this.notify.toast(this.i18n.t('copied'), '📋');
  }
}
