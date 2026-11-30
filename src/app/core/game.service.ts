import { Injectable, computed, inject, signal } from '@angular/core';
import { StoreService, today } from './store.service';
import { SoundService } from './sound.service';
import { ITEMS, Slot } from './models';
import { stripEmoji } from './icons';

export interface Celebration {
  kind: 'level' | 'chest' | 'unlock' | 'streak';
  title: string;
  sub: string;
  emoji: string;
  items?: string[];
}

export const levelOf = (xp: number) => Math.floor(xp / 100) + 1;

/** XP, levels, unlocks, daily chest — everything that makes people come back. */
@Injectable({ providedIn: 'root' })
export class GameService {
  private store = inject(StoreService);
  private sound = inject(SoundService);
  private readonly _celebration = signal<Celebration | null>(null);
  readonly celebration = this._celebration.asReadonly();
  readonly floatXp = signal<{ n: number; id: number } | null>(null);

  readonly level = computed(() => levelOf(this.store.gamify().xp));
  readonly progress = computed(() => this.store.gamify().xp % 100);
  readonly chestReady = computed(() => this.store.gamify().lastChest !== today());

  isUnlocked(id: string) {
    const it = ITEMS.find(i => i.id === id);
    if (!it) return false;
    return it.level <= this.level() || this.store.gamify().unlocked.includes(id);
  }

  addXp(n: number) {
    const before = levelOf(this.store.gamify().xp);
    this.store.gamify.update(g => ({ ...g, xp: g.xp + n, weekXp: g.weekXp + n }));
    this.floatXp.set({ n, id: Date.now() });
    setTimeout(() => this.floatXp.set(null), 1200);
    const after = levelOf(this.store.gamify().xp);
    if (after > before) {
      const ar = this.store.lang() === 'ar';
      const newItems = ITEMS.filter(i => i.level > before && i.level <= after);
      this.sound.levelUp();
      this.show({
        kind: 'level',
        emoji: 'trophy',
        title: ar ? `وصلت ليفل ${after}!` : `Level ${after}!`,
        sub: newItems.length
          ? (ar ? 'فتحت لبس جديد لفهلوي 👇' : 'You unlocked new outfits 👇')
          : (ar ? 'إنت وحش بجد 🔥' : 'You are a beast 🔥'),
        items: newItems.map(i => i.id),
      });
    } else {
      this.sound.ding();
    }
  }

  /** Daily mystery chest: XP + chance for a special item. */
  openChest() {
    if (!this.chestReady()) return;
    const ar = this.store.lang() === 'ar';
    const locked = ITEMS.filter(i => i.special === 'chest' && !this.store.gamify().unlocked.includes(i.id));
    const lucky = locked.length && Math.random() < 0.35;
    const xp = [10, 15, 20, 25, 30, 50][Math.floor(Math.random() * 6)];
    const item = lucky ? locked[Math.floor(Math.random() * locked.length)] : null;
    this.store.gamify.update(g => ({
      ...g, lastChest: today(), unlocked: item ? [...g.unlocked, item.id] : g.unlocked,
    }));
    this.sound.chest();
    this.show({
      kind: 'chest',
      emoji: 'gift',
      title: ar ? `+${xp} XP` : `+${xp} XP`,
      sub: item ? (ar ? 'ومعاهم هدية نادرة! 🤩' : 'Plus a rare item! 🤩') : (ar ? 'تعالى بكرة تاني، يمكن تطلعلك هدية نادرة 😉' : 'Come back tomorrow for a rare drop 😉'),
      items: item ? [item.id] : [],
    });
    setTimeout(() => this.addXp(xp), 300);
  }

  unlockSpecial(id: string, title: string) {
    if (this.store.gamify().unlocked.includes(id)) return;
    this.store.gamify.update(g => ({ ...g, unlocked: [...g.unlocked, id] }));
    this.sound.chest();
    this.show({ kind: 'unlock', emoji: 'champagne-glasses', title, sub: '', items: [id] });
  }

  equip(slot: Slot, id: string) {
    this.store.gamify.update(g => ({ ...g, equipped: { ...g.equipped, [slot]: g.equipped[slot] === id ? '' : id } }));
    this.sound.pop();
  }

  close() { this._celebration.set(null); }

  private show(c: Celebration) { this._celebration.set({ ...c, title: stripEmoji(c.title), sub: stripEmoji(c.sub) }); }
}
