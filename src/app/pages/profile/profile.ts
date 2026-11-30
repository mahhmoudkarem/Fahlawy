import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { I18n } from '../../core/i18n';
import { StoreService } from '../../core/store.service';
import { NotifyService } from '../../core/notify.service';
import { Profile } from '../../core/models';

@Component({
  selector: 'app-profile',
  imports: [FormsModule],
  template: `
  <h1 class="page-title"><i class="fa-solid fa-user-pen"></i> {{ i18n.t('profile') }}</h1>

  <div class="card form-grid">
    <div><label class="lbl">{{ i18n.t('name') }}</label><input class="input" [(ngModel)]="p.name" /></div>
    <div><label class="lbl">{{ i18n.t('age') }}</label><input class="input" [(ngModel)]="p.age" /></div>
    <div><label class="lbl">{{ i18n.t('job') }}</label><input class="input" [(ngModel)]="p.job" /></div>
    <div><label class="lbl">{{ i18n.t('city') }}</label><input class="input" [(ngModel)]="p.city" /></div>
    <div><label class="lbl">{{ i18n.t('diet') }}</label><input class="input" [(ngModel)]="p.diet" /></div>
    <div><label class="lbl">{{ i18n.t('sleep') }}</label><input class="input" [(ngModel)]="p.sleep" /></div>
    <div class="full"><label class="lbl">{{ i18n.t('interests') }}</label><input class="input" [(ngModel)]="interests" /></div>
    <div class="full"><label class="lbl">{{ i18n.t('goals') }}</label><input class="input" [(ngModel)]="goals" /></div>
    <div class="full"><label class="lbl">{{ i18n.t('notes') }}</label><textarea class="input" rows="3" [(ngModel)]="p.notes"></textarea></div>
    <div class="full"><button class="btn" (click)="save()"><i class="fa-solid fa-floppy-disk"></i> {{ i18n.t('save') }}</button></div>
  </div>

  <div class="card">
    <h3><i class="fa-solid fa-brain"></i> {{ i18n.t('facts') }} <span class="pill">{{ store.facts().length }}</span></h3>
    <p class="muted small">{{ i18n.isAr() ? 'بتعلّم من كلامنا في الشات تلقائياً، وتقدر تضيف بإيدك.' : 'I learn automatically from our chats, and you can add manually.' }}</p>
    <div class="fact-add">
      <input class="input" [(ngModel)]="fact" [placeholder]="i18n.t('addFact')" (keyup.enter)="addFact()" />
      <button class="btn" (click)="addFact()">{{ i18n.t('add') }}</button>
    </div>
    <div class="chips">
      @for (f of store.facts(); track f; let i = $index) {
        <span class="chip on">{{ f }} <button class="x" (click)="delFact(i)"><i class="fa-solid fa-xmark"></i></button></span>
      }
    </div>
  </div>

  <div class="card actions">
    <button class="btn ghost" (click)="exportData()"><i class="fa-solid fa-file-export"></i> {{ i18n.t('export') }}</button>
    <label class="btn ghost"><i class="fa-solid fa-file-import"></i> {{ i18n.t('import') }} <input type="file" accept="application/json" hidden (change)="importData($event)" /></label>
    <button class="btn ghost" (click)="router.navigateByUrl('/welcome')"><i class="fa-solid fa-rotate-left"></i> Onboarding</button>
    <button class="btn danger" (click)="wipe()"><i class="fa-solid fa-trash-can"></i> {{ i18n.t('wipe') }}</button>
  </div>
  `,
})
export class ProfilePage {
  readonly i18n = inject(I18n);
  readonly store = inject(StoreService);
  readonly router = inject(Router);
  private notify = inject(NotifyService);
  p: Profile = structuredClone(this.store.profile());
  interests = this.p.interests.join('، ');
  goals = this.p.goals.join('، ');
  fact = '';

  private split(s: string) { return s.split(/[،,]/).map(x => x.trim()).filter(Boolean); }

  save() {
    this.store.profile.set({ ...this.p, interests: this.split(this.interests), goals: this.split(this.goals) });
    this.notify.toast(this.i18n.t('saved'), 'floppy-disk');
  }

  addFact() { this.store.addFact(this.fact); this.fact = ''; }
  delFact(i: number) { this.store.facts.update(f => f.filter((_, j) => j !== i)); }

  exportData() {
    const blob = new Blob([this.store.exportAll()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'fahlawy-backup.json';
    a.click();
  }

  importData(e: Event) {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (!f) return;
    f.text().then(t => this.store.importAll(t));
  }

  wipe() { if (confirm(this.i18n.t('wipeConfirm'))) this.store.wipe(); }
}
