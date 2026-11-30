import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { I18n } from '../../core/i18n';
import { StoreService } from '../../core/store.service';
import { NotifyService } from '../../core/notify.service';
import { Offline } from '../../core/offline';

function localInput(d: Date) {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

@Component({
  selector: 'app-reminders',
  imports: [FormsModule, DatePipe],
  template: `
  <h1 class="page-title"><i class="fa-solid fa-bell"></i> {{ i18n.t('reminders') }}</h1>

  <div class="card notif-card">
    @switch (notify.permission()) {
      @case ('granted') { <span class="pill ok"><i class="fa-solid fa-circle-check"></i> Notifications ON</span> }
      @case ('denied') { <span class="pill warn"><i class="fa-solid fa-ban"></i> {{ i18n.t('notifDenied') }}</span> }
      @case ('unsupported') { <span class="pill warn"><i class="fa-solid fa-circle-exclamation"></i> Not supported</span> }
      @default { <button class="btn" (click)="notify.requestPermission()"><i class="fa-solid fa-bell"></i> {{ i18n.t('enableNotif') }}</button> }
    }
    <button class="btn ghost" (click)="test()"><i class="fa-solid fa-flask"></i> {{ i18n.t('testNotif') }}</button>
    <label class="switch">
      <input type="checkbox" [ngModel]="store.settings().nudges" (ngModelChange)="setNudges($event)" />
      <span></span> {{ i18n.t('nudges') }}
    </label>
    <label class="inline">{{ i18n.t('everyMin') }}
      <input class="input tiny" type="number" min="15" [ngModel]="store.settings().nudgeEveryMin" (ngModelChange)="setEvery($event)" />
    </label>
  </div>

  <div class="card">
    <h3><i class="fa-solid fa-plus"></i> {{ i18n.t('addReminder') }}</h3>
    <div class="rem-form">
      <input class="input" [(ngModel)]="title" [placeholder]="i18n.isAr() ? 'مثلاً: اتصل بماما' : 'e.g. Call mom'" />
      <input class="input" type="datetime-local" [(ngModel)]="at" />
      <select class="input" [(ngModel)]="repeat">
        <option value="none">{{ i18n.t('once') }}</option>
        <option value="daily">{{ i18n.t('daily') }}</option>
      </select>
      <button class="btn" (click)="add()" [disabled]="!title.trim()">{{ i18n.t('add') }}</button>
    </div>
    <div class="chips presets">
      @for (p of presets(); track p.t) { <button class="chip" (click)="preset(p.t, p.min)"><i [class]="'fa-solid fa-' + p.i"></i> {{ p.t }}</button> }
    </div>
  </div>

  <div class="rem-list">
    @for (r of list(); track r.id) {
      <div class="card rem pop-in" [class.fired]="r.fired">
        <div>
          <b>{{ r.title }}</b>
          <small class="muted">{{ r.at | date: 'EEE d MMM, h:mm a' }} · {{ r.repeat === 'daily' ? i18n.t('daily') : i18n.t('once') }}</small>
        </div>
        <button class="chip danger" (click)="remove(r.id)"><i class="fa-solid fa-trash-can"></i></button>
      </div>
    } @empty {
      <p class="empty">{{ i18n.t('noReminders') }}</p>
    }
  </div>
  `,
})
export class RemindersPage {
  readonly i18n = inject(I18n);
  readonly store = inject(StoreService);
  readonly notify = inject(NotifyService);
  title = '';
  at = localInput(new Date(Date.now() + 30 * 60_000));
  repeat: 'none' | 'daily' = 'none';
  readonly list = computed(() => [...this.store.reminders()].sort((a, b) => Number(a.fired) - Number(b.fired) || a.at - b.at));

  presets = () => this.i18n.isAr()
    ? [{ t: 'اشرب مية', i: 'droplet', min: 60 }, { t: 'قوم اتحرك', i: 'person-walking', min: 45 }, { t: 'ادخل نام', i: 'bed', min: 120 }, { t: 'الدوا', i: 'pills', min: 30 }, { t: 'كلّم حد بتحبه', i: 'phone', min: 180 }]
    : [{ t: 'Drink water', i: 'droplet', min: 60 }, { t: 'Move a bit', i: 'person-walking', min: 45 }, { t: 'Go to bed', i: 'bed', min: 120 }, { t: 'Meds', i: 'pills', min: 30 }, { t: 'Call someone', i: 'phone', min: 180 }];

  add() {
    this.store.reminders.update(r => [...r, {
      id: crypto.randomUUID(), title: this.title.trim(), at: new Date(this.at).getTime(), repeat: this.repeat, fired: false,
    }]);
    this.notify.toast(this.i18n.t('saved'), 'circle-check');
    this.title = '';
  }

  preset(t: string, min: number) {
    this.title = t;
    this.at = localInput(new Date(Date.now() + min * 60_000));
  }

  remove(id: string) { this.store.reminders.update(r => r.filter(x => x.id !== id)); }

  async test() {
    if (this.notify.permission() === 'default') await this.notify.requestPermission();
    this.notify.push(this.i18n.isAr() ? 'فهلوي 🤖' : 'Fahlawy 🤖', Offline.nudge(this.store.lang()), 'test');
  }

  setNudges(v: boolean) { this.store.settings.update(s => ({ ...s, nudges: v })); }
  setEvery(v: number) { this.store.settings.update(s => ({ ...s, nudgeEveryMin: Math.max(15, +v || 90) })); }
}
