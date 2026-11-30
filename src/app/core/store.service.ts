import { Injectable, effect, signal } from '@angular/core';
import {
  ChatMsg, Checkin, DEFAULT_GAMIFY, DEFAULT_SETTINGS, EMPTY_PROFILE, Friend, Gamify, Lang, MoodEntry, Profile,
  Reminder, Settings, SuggestionPack, Theme,
} from './models';

const KEY = 'fahlawy:';

function load<T>(name: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(KEY + name);
    if (!raw) return fallback;
    const v = JSON.parse(raw);
    return (typeof fallback === 'object' && !Array.isArray(fallback) && fallback !== null)
      ? { ...fallback, ...v } : v;
  } catch {
    return fallback;
  }
}

function persisted<T>(name: string, fallback: T) {
  const s = signal<T>(load(name, fallback));
  effect(() => {
    try { localStorage.setItem(KEY + name, JSON.stringify(s())); } catch { /* quota / private mode */ }
  });
  return s;
}

/** Local (not UTC) date key, e.g. 2026-11-30 */
export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const today = () => dayKey();

/** ISO-like week id (local), e.g. 2026-W49 */
export function weekId(d = new Date()) {
  const t = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = (t.getDay() + 1) % 7; // week starts Saturday (Egypt)
  t.setDate(t.getDate() - day);
  const start = new Date(t.getFullYear(), 0, 1);
  const n = Math.floor((t.getTime() - start.getTime()) / 86400000 / 7) + 1;
  return `${t.getFullYear()}-W${n}`;
}

@Injectable({ providedIn: 'root' })
export class StoreService {
  readonly lang = persisted<Lang>('lang', 'ar');
  readonly theme = persisted<Theme>('theme',
    window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  readonly profile = persisted<Profile>('profile', EMPTY_PROFILE);
  readonly settings = persisted<Settings>('settings', DEFAULT_SETTINGS);
  readonly facts = persisted<string[]>('facts', []);
  readonly chat = persisted<ChatMsg[]>('chat', []);
  readonly reminders = persisted<Reminder[]>('reminders', []);
  readonly moods = persisted<MoodEntry[]>('moods', []);
  readonly gamify = persisted<Gamify>('gamify', DEFAULT_GAMIFY);
  readonly daily = persisted<{ day: string; pack: SuggestionPack | null; challenge: string; challengeDone: boolean }>(
    'daily', { day: '', pack: null, challenge: '', challengeDone: false });
  readonly checkin = persisted<Checkin>('checkin', { day: '', answers: {}, plan: [], done: [], summary: '' });
  readonly friends = persisted<Friend[]>('friends', []);
  readonly nudgePack = persisted<{ day: string; items: string[] }>('nudgePack', { day: '', items: [] });
  readonly lastNudge = persisted<number>('lastNudge', Date.now());
  readonly sentKeys = persisted<string[]>('sentKeys', []); // once-per-day notifications already sent

  constructor() {
    effect(() => {
      const l = this.lang();
      document.documentElement.lang = l;
      document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
    });
    effect(() => {
      const t = this.theme();
      document.documentElement.setAttribute('data-theme', t);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#0d0820' : '#fff7fb');
    });
    this.touchDay();
  }

  currentMood(): string {
    const m = this.moods().at(-1);
    return m && dayKey(new Date(m.at)) === today() ? m.mood : '';
  }

  addFact(f: string) {
    const clean = f.trim();
    if (!clean) return;
    if (this.facts().some(x => x.toLowerCase() === clean.toLowerCase())) return;
    this.facts.update(a => [...a, clean].slice(-60));
  }

  /** streak + weekly reset — call on app start and when the day may have changed */
  touchDay() {
    const g = this.gamify();
    const t = today();
    const w = weekId();
    let next = { ...DEFAULT_GAMIFY, ...g, equipped: { ...DEFAULT_GAMIFY.equipped, ...g.equipped } };
    if (next.weekId !== w) next = { ...next, weekId: w, weekXp: 0 };
    if (next.lastDay !== t) {
      const y = dayKey(new Date(Date.now() - 86400000));
      const streak = next.lastDay === y ? next.streak + 1 : 1;
      next = { ...next, streak, bestStreak: Math.max(next.bestStreak, streak), lastDay: t, done: [] };
    }
    this.gamify.set(next);
  }

  exportAll(): string {
    const out: Record<string, unknown> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!;
      if (k.startsWith(KEY)) out[k] = JSON.parse(localStorage.getItem(k)!);
    }
    return JSON.stringify(out, null, 2);
  }

  importAll(json: string) {
    const data = JSON.parse(json) as Record<string, unknown>;
    Object.entries(data).forEach(([k, v]) => {
      if (k.startsWith(KEY)) localStorage.setItem(k, JSON.stringify(v));
    });
    location.reload();
  }

  wipe() {
    Object.keys(localStorage).filter(k => k.startsWith(KEY)).forEach(k => localStorage.removeItem(k));
    location.href = '/';
  }
}
