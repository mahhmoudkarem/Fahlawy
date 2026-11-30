import { Component, computed, inject, signal } from '@angular/core';
import { I18n } from '../../core/i18n';
import { StoreService } from '../../core/store.service';
import { GameService } from '../../core/game.service';
import { MascotService } from '../../core/mascot.service';
import { MascotComponent } from '../../shared/mascot.component';
import { ITEMS, Slot } from '../../core/models';

const SLOTS: { id: Slot; emoji: string; ar: string; en: string }[] = [
  { id: 'head', emoji: 'hat-wizard', ar: 'الراس', en: 'Head' },
  { id: 'face', emoji: 'glasses', ar: 'الوش', en: 'Face' },
  { id: 'neck', emoji: 'ribbon', ar: 'الرقبة', en: 'Neck' },
  { id: 'body', emoji: 'shirt', ar: 'اللبس', en: 'Outfit' },
  { id: 'hand', emoji: 'hand', ar: 'في إيده', en: 'Hand' },
];

@Component({
  selector: 'app-wardrobe',
  imports: [MascotComponent],
  template: `
  <h1 class="page-title"><i class="fa-solid fa-crown"></i> {{ i18n.t('wardrobe') }}</h1>
  <section class="stage card">
    <div class="spot"></div>
    <app-mascot [size]="190" [showBubble]="true" />
    <p class="muted small center">
      @if (next(); as n) {
        {{ i18n.isAr() ? 'فاضلك ' + n.xp + ' XP وتفتح' : n.xp + ' XP to unlock' }} {{ i18n.isAr() ? n.ar : n.en }}
      } @else { {{ i18n.isAr() ? 'فتحت كل حاجة يا ملك' : 'Everything unlocked, king' }} }
    </p>
  </section>

  <div class="slot-tabs">
    @for (s of slots; track s.id) {
      <button class="chip" [class.on]="slot() === s.id" (click)="slot.set(s.id)"><i [class]="'fa-solid fa-' + s.emoji"></i> {{ i18n.isAr() ? s.ar : s.en }}</button>
    }
  </div>

  <div class="item-grid">
    @for (it of items(); track it.id) {
      @let open = game.isUnlocked(it.id);
      <button class="item" [class.locked]="!open" [class.on]="store.gamify().equipped[it.slot] === it.id" (click)="wear(it.id, it.slot, open)">
        <span class="ie"><app-mascot [size]="74" [static]="true" [showBubble]="false" [interactive]="false" [outfit]="preview(it.id, it.slot)" />@if (!open) { <i class="fa-solid fa-lock lock"></i> }</span>
        <b>{{ i18n.isAr() ? it.ar : it.en }}</b>
        <small>
          @if (open) { @if (store.gamify().equipped[it.slot] === it.id) { <i class="fa-solid fa-circle-check"></i> } @else { {{ i18n.t('equip') }} } }
          @else if (it.special) { {{ it.special === 'ramadan' ? (i18n.isAr() ? 'هدية رمضان' : 'Ramadan gift') : (i18n.isAr() ? 'من صندوق اليوم' : 'From the daily chest') }} }
          @else { {{ i18n.t('locked') }} {{ it.level }} }
        </small>
      </button>
    }
  </div>
  `,
})
export class WardrobePage {
  readonly i18n = inject(I18n);
  readonly store = inject(StoreService);
  readonly game = inject(GameService);
  private mascot = inject(MascotService);
  readonly slots = SLOTS;
  preview(id: string, slot: Slot) { return { head: '', face: '', neck: '', body: '', hand: '', [slot]: id }; }
  readonly slot = signal<Slot>('head');
  readonly items = computed(() => ITEMS.filter(i => i.slot === this.slot()));
  readonly next = computed(() => {
    const lvl = this.game.level();
    const n = ITEMS.filter(i => !i.special && i.level > lvl).sort((a, b) => a.level - b.level)[0];
    return n ? { ...n, xp: (n.level - 1) * 100 - this.store.gamify().xp } : null;
  });

  wear(id: string, slot: Slot, open: boolean) {
    if (!open) {
      this.mascot.say(this.i18n.isAr() ? 'لسه مقفول 😏 اجمع XP وأنا ألبسه' : 'Still locked 😏 earn XP first', 'wink');
      return;
    }
    this.game.equip(slot, id);
    const lines = this.i18n.isAr()
      ? ['إيه الشياكة دي 😎', 'حلو عليا صح؟ 🤭', 'أنا كده نزلت الموضة 💅', 'هصوّر ستوري حالاً 📸']
      : ['Looking sharp 😎', 'Suits me, right? 🤭', 'Fashion icon 💅', 'Posting a story now 📸'];
    this.mascot.say(lines[Math.floor(Math.random() * lines.length)], Math.random() > .5 ? 'cool' : 'dance');
  }
}
