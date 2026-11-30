import { Injectable, inject, signal } from '@angular/core';
import { StoreService, today } from './store.service';
import { AiService } from './ai.service';
import { MascotService } from './mascot.service';
import { SoundService } from './sound.service';
import { Offline } from './offline';
import { occasionsFor } from './occasions';
import { Reminder } from './models';
import { iconFor, stripEmoji } from './icons';

export interface Toast { id: number; text: string; icon: string; }

@Injectable({ providedIn: 'root' })
export class NotifyService {
  private store = inject(StoreService);
  private ai = inject(AiService);
  private mascot = inject(MascotService);
  private sound = inject(SoundService);
  readonly toasts = signal<Toast[]>([]);
  readonly permission = signal<NotificationPermission | 'unsupported'>(
    'Notification' in window ? Notification.permission : 'unsupported');
  private started = false;

  toast(text: string, icon = 'bell') {
    const id = Date.now() + Math.random();
    const map: Record<string, string> = { '🔔': 'bell', '📋': 'copy', '📥': 'download', '💾': 'floppy-disk', '✅': 'circle-check', '⏰': 'clock', '🎤': 'microphone', '😵': 'triangle-exclamation', '🏆': 'trophy' };
    this.toasts.update(t => [...t.slice(-2), { id, text: stripEmoji(text), icon: map[icon] ?? iconFor(icon, 'bell') }]);
    setTimeout(() => this.toasts.update(t => t.filter(x => x.id !== id)), 4200);
  }

  async requestPermission(): Promise<boolean> {
    if (!('Notification' in window)) return false;
    const p = await Notification.requestPermission();
    this.permission.set(p);
    if (p === 'granted') this.push(this.appName(), this.store.lang() === 'ar' ? 'تمام! هبعتلك حاجات لذيذة 😎' : "Done! I'll send you fun stuff 😎", 'welcome');
    return p === 'granted';
  }

  appName() { return this.store.lang() === 'ar' ? 'فهلوي 🤖' : 'Fahlawy 🤖'; }

  /** System notification (via service worker when possible – required on Android) + in-app toast */
  async push(title: string, body: string, tag = 'fahlawy', inApp = true) {
    if (inApp) this.toast(body, 'bell');
    if (this.permission() !== 'granted') return;
    const opts: NotificationOptions = { body, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', tag };
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg) await reg.showNotification(title, opts);
      else new Notification(title, opts);
    } catch {
      try { new Notification(title, opts); } catch { /* ignore */ }
    }
  }

  start() {
    if (this.started) return;
    this.started = true;
    setTimeout(() => this.ai.ensureNudgePack(), 90_000); // don't compete with the first chat request
    setInterval(() => this.tick(), 20_000);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) { this.store.touchDay(); this.tick(); }
    });
    setTimeout(() => this.tick(), 4000);
  }

  /** send something only once per day per key */
  private once(key: string, fn: () => void) {
    const k = `${today()}:${key}`;
    if (this.store.sentKeys().includes(k)) return;
    this.store.sentKeys.update(a => [...a.filter(x => x.startsWith(today())), k]);
    fn();
  }

  private tick() {
    const now = Date.now();
    const h = new Date().getHours();
    const ar = this.store.lang() === 'ar';
    const s = this.store.settings();

    // 1) due reminders
    const due = this.store.reminders().filter(r => !r.fired && r.at <= now);
    if (due.length) {
      this.store.reminders.update(list => list.map(r => {
        if (!due.find(d => d.id === r.id)) return r;
        return r.repeat === 'daily' ? this.nextDaily(r, now) : { ...r, fired: true };
      }));
      due.forEach(r => {
        const msg = ar ? `⏰ افتكر: ${r.title}` : `⏰ Reminder: ${r.title}`;
        this.push(this.appName(), msg, r.id);
        this.sound.ding();
        this.mascot.say(msg, 'excited');
      });
    }

    // 2) occasions (Friday, Ramadan, Eid, Christmas, Sham El-Nessim...) — once a day after 9am
    if (h >= 9) {
      occasionsFor(new Date(), s).slice(0, 1).forEach(o =>
        this.once(`occ-${o.id}`, () => this.push(ar ? o.ar : o.en, ar ? o.msgAr : o.msgEn, o.id, false)));
    }

    // 3) morning check-in reminder
    if (h >= 10 && h < 13 && this.store.checkin().day !== today()) {
      this.once('checkin', () => this.push(this.appName(),
        ar ? '☀️ صباح الفل! 3 أسئلة سريعة وأعملك خطة النهارده؟' : '☀️ Morning! 3 quick taps and I plan your day?', 'checkin', false));
    }

    // 4) streak in danger (evening, nothing done today)
    const g = this.store.gamify();
    if (h >= 20 && g.streak >= 2 && this.store.checkin().day !== today() && !this.store.currentMood()) {
      this.once('streak', () => this.push(this.appName(),
        ar ? `🔥 الستريك بتاعك ${g.streak} يوم هيضيع! ادخل سجّل مودك بس` : `🔥 Your ${g.streak}-day streak is in danger! Just log your mood`, 'streak', false));
    }

    // 5) daily chest ready (afternoon)
    if (h >= 15 && g.lastChest !== today()) {
      this.once('chest', () => this.push(this.appName(), ar ? '🎁 صندوق اليوم مستنيك... يمكن فيه هدية نادرة 👀' : '🎁 Your daily chest is waiting... maybe a rare item 👀', 'chest', false));
    }

    // 6) random nudges (09:00 – 23:59)
    if (s.nudges && h >= 9 && now - this.store.lastNudge() > s.nudgeEveryMin * 60_000) {
      this.store.lastNudge.set(now);
      const pack = this.store.nudgePack();
      const txt = pack.items.length && Math.random() > 0.3
        ? pack.items[Math.floor(Math.random() * pack.items.length)]
        : Offline.nudge(this.store.lang());
      this.push(this.appName(), txt, 'nudge');
      this.mascot.say(txt, 'wink', false);
    }
  }

  private nextDaily(r: Reminder, now: number): Reminder {
    let at = r.at;
    while (at <= now) at += 86_400_000;
    return { ...r, at };
  }
}
