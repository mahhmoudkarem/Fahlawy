import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n } from '../../core/i18n';
import { StoreService } from '../../core/store.service';
import { GameService } from '../../core/game.service';
import { MascotComponent } from '../../shared/mascot.component';

@Component({
  selector: 'app-me',
  imports: [RouterLink, MascotComponent],
  template: `
  <section class="me-hero card">
    <app-mascot [size]="130" />
    <div>
      <h1>{{ store.profile().name || i18n.t('appName') }}</h1>
      <p class="muted">Lv {{ game.level() }} · {{ store.gamify().xp }} XP</p>
      <div class="xpbar"><span [style.width.%]="game.progress()"></span></div>
    </div>
  </section>

  <section class="stat-tiles">
    <div class="tile-stat"><small>{{ i18n.t('streak') }}</small><b>🔥 {{ store.gamify().streak }}</b></div>
    <div class="tile-stat"><small>{{ i18n.t('best') }}</small><b>🏅 {{ store.gamify().bestStreak }}</b></div>
    <div class="tile-stat"><small>{{ i18n.t('weekXp') }}</small><b>⚡ {{ store.gamify().weekXp }}</b></div>
  </section>

  <nav class="menu card">
    <a routerLink="/wardrobe"><span>👑</span>{{ i18n.t('wardrobe') }}<i>›</i></a>
    <a routerLink="/mood"><span>📈</span>{{ i18n.t('moodGraph') }}<i>›</i></a>
    <a routerLink="/duel"><span>⚔️</span>{{ i18n.t('duel') }}<i>›</i></a>
    <a routerLink="/roast"><span>🔥</span>{{ i18n.t('roast') }}<i>›</i></a>
    <a routerLink="/suggest"><span>💡</span>{{ i18n.t('suggest') }}<i>›</i></a>
    <a routerLink="/reminders"><span>🔔</span>{{ i18n.t('reminders') }}<i>›</i></a>
    <a routerLink="/profile"><span>🧑‍🚀</span>{{ i18n.t('profile') }}<i>›</i></a>
    <a routerLink="/settings"><span>⚙️</span>{{ i18n.t('settings') }}<i>›</i></a>
  </nav>
  `,
})
export class MePage {
  readonly i18n = inject(I18n);
  readonly store = inject(StoreService);
  readonly game = inject(GameService);
}
