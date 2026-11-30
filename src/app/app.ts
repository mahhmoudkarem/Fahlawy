import { Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { I18n, TKey } from './core/i18n';
import { StoreService } from './core/store.service';
import { NotifyService } from './core/notify.service';
import { GameService } from './core/game.service';
import { SoundService } from './core/sound.service';
import { MascotService } from './core/mascot.service';
import { MascotComponent } from './shared/mascot.component';
import { ITEMS } from './core/models';
import { confetti } from './shared/confetti';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MascotComponent],
  templateUrl: './app.html',
})
export class App {
  readonly i18n = inject(I18n);
  readonly store = inject(StoreService);
  readonly notify = inject(NotifyService);
  readonly game = inject(GameService);
  private sound = inject(SoundService);
  private mascot = inject(MascotService);
  private router = inject(Router);

  /** desktop sidebar */
  readonly nav: { path: string; icon: string; key: TKey }[] = [
    { path: '/', icon: 'house', key: 'home' },
    { path: '/chat', icon: 'comments', key: 'chat' },
    { path: '/suggest', icon: 'lightbulb', key: 'suggest' },
    { path: '/snap', icon: 'camera', key: 'snap' },
    { path: '/roast', icon: 'fire-flame-curved', key: 'roast' },
    { path: '/decide', icon: 'dice', key: 'decide' },
    { path: '/duel', icon: 'bolt', key: 'duel' },
    { path: '/wardrobe', icon: 'crown', key: 'wardrobe' },
    { path: '/mood', icon: 'chart-line', key: 'moodGraph' },
    { path: '/reminders', icon: 'bell', key: 'reminders' },
    { path: '/me', icon: 'user-astronaut', key: 'me' },
  ];

  /** center "+" action sheet (mobile) */
  readonly actions: { path: string; q?: Record<string, string>; icon: string; ar: string; en: string }[] = [
    { path: '/checkin', icon: 'sun', ar: 'تشيك إن', en: 'Check-in' },
    { path: '/snap', q: { m: 'fridge' }, icon: 'kitchen-set', ar: 'صوّر التلاجة', en: 'Snap fridge' },
    { path: '/snap', q: { m: 'outfit' }, icon: 'shirt', ar: 'قيّم لبسي', en: 'Rate outfit' },
    { path: '/roast', icon: 'fire-flame-curved', ar: 'اتريق عليا', en: 'Roast me' },
    { path: '/decide', icon: 'dice', ar: 'قرّرلي', en: 'Decide' },
    { path: '/duel', icon: 'bolt', ar: 'تحدّى صاحبك', en: 'Duel' },
    { path: '/reminders', icon: 'clock', ar: 'تنبيه جديد', en: 'Reminder' },
    { path: '/wardrobe', icon: 'crown', ar: 'الدولاب', en: 'Closet' },
  ];

  readonly sheet = signal(false);
  readonly installEvt = signal<any>(null);
  readonly iosHint = signal(false);
  readonly installDismissed = signal(localStorage.getItem('fahlawy:installDismissed') === '1');

  private url = toSignal(this.router.events.pipe(
    filter(e => e instanceof NavigationEnd), map(e => (e as NavigationEnd).urlAfterRedirects)), { initialValue: '' });
  readonly isWelcome = computed(() => this.url().startsWith('/welcome'));
  readonly hideFloating = computed(() => {
    const u = this.url().split('?')[0];
    return this.isWelcome() || ['/', '/chat', '/checkin', '/wardrobe', '/roast', '/me', '/mood'].includes(u) || u.startsWith('/snap') || u.startsWith('/duel');
  });
  readonly showInstall = computed(() => !this.isWelcome() && !this.installDismissed() && (!!this.installEvt() || this.iosHint()));
  readonly itemsById = Object.fromEntries(ITEMS.map(i => [i.id, i]));
  readonly actionColors = ['#ffb300', '#00b8d9', '#ff3cac', '#ff5722', '#7c4dff', '#00c853', '#3d7bff', '#ff9800'];
  outfitFor(id: string) { const it = this.itemsById[id]; return it ? { head: '', face: '', neck: '', body: '', hand: '', [it.slot]: id } : null; }

  constructor() {
    this.notify.start();
    window.addEventListener('beforeinstallprompt', (e: Event) => { e.preventDefault(); this.installEvt.set(e); });
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone;
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (ios && !standalone) setTimeout(() => this.iosHint.set(true), 20_000);
  }

  toggleTheme() { this.sound.pop(); this.store.theme.set(this.store.theme() === 'dark' ? 'light' : 'dark'); }
  toggleLang() { this.sound.pop(); this.store.lang.set(this.store.lang() === 'ar' ? 'en' : 'ar'); }
  openSheet() { this.sound.boing(); this.sheet.set(!this.sheet()); }

  go(a: { path: string; q?: Record<string, string> }) {
    this.sheet.set(false);
    this.sound.pop();
    this.router.navigate([a.path], { queryParams: a.q });
  }

  async install() {
    const e = this.installEvt();
    if (e) { e.prompt(); await e.userChoice.catch(() => null); this.installEvt.set(null); }
    this.dismissInstall();
  }

  dismissInstall() { this.installDismissed.set(true); localStorage.setItem('fahlawy:installDismissed', '1'); }

  wearNow(id: string) {
    const it = this.itemsById[id];
    if (it) this.game.equip(it.slot, id);
    this.closeCelebration();
    this.mascot.say(this.i18n.isAr() ? 'إيه الحلاوة دي! 😎' : 'Looking fresh! 😎', 'cool');
  }

  closeCelebration() {
    this.game.close();
    confetti(window.innerWidth / 2, window.innerHeight / 2, 30);
  }
}
