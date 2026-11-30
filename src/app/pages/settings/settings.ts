import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { I18n } from '../../core/i18n';
import { StoreService } from '../../core/store.service';
import { AiService } from '../../core/ai.service';
import { NotifyService } from '../../core/notify.service';
import { MascotService } from '../../core/mascot.service';
import { SoundService } from '../../core/sound.service';
import { Settings } from '../../core/models';

@Component({
  selector: 'app-settings',
  imports: [FormsModule],
  template: `
  <h1 class="page-title"><i class="fa-solid fa-gear"></i> {{ i18n.t('settings') }}</h1>

  <div class="card status-card">
    <span class="pill" [class.ok]="ai.online()" [class.warn]="!ai.online()">
      <i class="fa-solid" [class.fa-brain]="ai.online()" [class.fa-plug-circle-xmark]="!ai.online()"></i> {{ ai.online() ? i18n.t('aiOnline') : i18n.t('aiOffline') }}
    </span>
    <button class="chip" (click)="ai.checkHealth()"><i class="fa-solid fa-rotate"></i></button>
  </div>

  <div class="card">
    <h3><i class="fa-solid fa-sliders"></i> {{ i18n.isAr() ? 'الإحساس' : 'Feel' }}</h3>
    <label class="switch"><input type="checkbox" [ngModel]="store.settings().sound" (ngModelChange)="set({ sound: $event }); $event && test()" /><span></span> {{ i18n.t('sound') }}</label>
    <label class="switch"><input type="checkbox" [ngModel]="store.settings().haptics" (ngModelChange)="set({ haptics: $event })" /><span></span> {{ i18n.t('haptics') }}</label>
  </div>

  <div class="card">
    <h3><i class="fa-solid fa-face-laugh-squint"></i> {{ i18n.t('humor') }}</h3>
    <div class="chips">
      <button class="chip" [class.on]="store.settings().humor === 1" (click)="set({ humor: 1 }); mascot.react('happy')">{{ i18n.t('h1') }}</button>
      <button class="chip" [class.on]="store.settings().humor === 2" (click)="set({ humor: 2 }); mascot.react('wink')">{{ i18n.t('h2') }}</button>
      <button class="chip" [class.on]="store.settings().humor === 3" (click)="set({ humor: 3 }); mascot.react('laugh')">{{ i18n.t('h3') }}</button>
    </div>
  </div>

  <div class="card">
    <h3><i class="fa-solid fa-calendar-days"></i> {{ i18n.t('occasions') }}</h3>
    <label class="switch"><input type="checkbox" [ngModel]="store.settings().occIslamic" (ngModelChange)="set({ occIslamic: $event })" /><span></span> {{ i18n.t('occIslamic') }}</label>
    <label class="switch"><input type="checkbox" [ngModel]="store.settings().occChristian" (ngModelChange)="set({ occChristian: $event })" /><span></span> {{ i18n.t('occChristian') }}</label>
    <label class="switch"><input type="checkbox" [ngModel]="store.settings().occEgypt" (ngModelChange)="set({ occEgypt: $event })" /><span></span> {{ i18n.t('occEgypt') }}</label>
  </div>

  <div class="card row-btns">
    <button class="btn ghost" (click)="store.lang.set(store.lang() === 'ar' ? 'en' : 'ar')"><i class="fa-solid fa-globe"></i> {{ i18n.t('lang') }}</button>
    <button class="btn ghost" (click)="store.theme.set(store.theme() === 'dark' ? 'light' : 'dark')"><i class="fa-solid" [class.fa-sun]="store.theme() === 'dark'" [class.fa-moon]="store.theme() !== 'dark'"></i> {{ store.theme() === 'dark' ? 'Light' : 'Dark' }}</button>
    <button class="btn ghost" (click)="notify.requestPermission()"><i class="fa-solid fa-bell"></i> {{ i18n.t('enableNotif') }}</button>
  </div>
  `,
})
export class SettingsPage {
  readonly i18n = inject(I18n);
  readonly store = inject(StoreService);
  readonly notify = inject(NotifyService);
  readonly ai = inject(AiService);
  readonly mascot = inject(MascotService);
  private sound = inject(SoundService);

  set(patch: Partial<Settings>) { this.store.settings.update(s => ({ ...s, ...patch })); }

  test() {
    setTimeout(() => this.mascot.say(this.i18n.isAr() ? 'إيه رأيك في صوتي الكرتوني؟ 😄' : 'How do you like my cartoon voice? 😄', 'excited'), 50);
    this.sound.pop();
  }
}
