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
    <div class="tile-stat"><small>{{ i18n.t('streak') }}</small><b><i class="fa-solid fa-fire"></i> {{ store.gamify().streak }}</b></div>
    <div class="tile-stat"><small>{{ i18n.t('best') }}</small><b><i class="fa-solid fa-medal"></i> {{ store.gamify().bestStreak }}</b></div>
    <div class="tile-stat"><small>{{ i18n.t('weekXp') }}</small><b><i class="fa-solid fa-bolt"></i> {{ store.gamify().weekXp }}</b></div>
  </section>

  <nav class="menu card">
    <a routerLink="/wardrobe"><span><i class="fa-solid fa-crown"></i></span>{{ i18n.t('wardrobe') }}<i class="fa-solid fa-chevron-left chev"></i></a>
    <a routerLink="/mood"><span><i class="fa-solid fa-chart-line"></i></span>{{ i18n.t('moodGraph') }}<i class="fa-solid fa-chevron-left chev"></i></a>
    <a routerLink="/duel"><span><i class="fa-solid fa-bolt"></i></span>{{ i18n.t('duel') }}<i class="fa-solid fa-chevron-left chev"></i></a>
    <a routerLink="/roast"><span><i class="fa-solid fa-fire-flame-curved"></i></span>{{ i18n.t('roast') }}<i class="fa-solid fa-chevron-left chev"></i></a>
    <a routerLink="/suggest"><span><i class="fa-solid fa-lightbulb"></i></span>{{ i18n.t('suggest') }}<i class="fa-solid fa-chevron-left chev"></i></a>
    <a routerLink="/reminders"><span><i class="fa-solid fa-bell"></i></span>{{ i18n.t('reminders') }}<i class="fa-solid fa-chevron-left chev"></i></a>
    <a routerLink="/profile"><span><i class="fa-solid fa-user-pen"></i></span>{{ i18n.t('profile') }}<i class="fa-solid fa-chevron-left chev"></i></a>
    <a routerLink="/settings"><span><i class="fa-solid fa-gear"></i></span>{{ i18n.t('settings') }}<i class="fa-solid fa-chevron-left chev"></i></a>
  </nav>
  `,
})
export class MePage {
  readonly i18n = inject(I18n);
  readonly store = inject(StoreService);
  readonly game = inject(GameService);
}
