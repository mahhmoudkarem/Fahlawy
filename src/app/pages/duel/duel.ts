import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { I18n } from '../../core/i18n';
import { StoreService, weekId } from '../../core/store.service';
import { GameService, levelOf } from '../../core/game.service';
import { MascotService } from '../../core/mascot.service';
import { NotifyService } from '../../core/notify.service';
import { MascotComponent } from '../../shared/mascot.component';
import { Friend } from '../../core/models';

const enc = (o: unknown) => btoa(encodeURIComponent(JSON.stringify(o))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const dec = (s: string) => JSON.parse(decodeURIComponent(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));

/**
 * Weekly XP duel with friends — no server needed: your score travels inside the link.
 * Friend opens it → sees the VS card → plays → sends their link back.
 */
@Component({
  selector: 'app-duel',
  imports: [MascotComponent, RouterLink],
  template: `
  <h1 class="page-title"><i class="fa-solid fa-bolt"></i> {{ i18n.t('duel') }}</h1>

  @if (incoming(); as f) {
    <section class="card vs pop-in">
      <p class="vs-title">{{ i18n.isAr() ? f.name + ' بيتحداك!' : f.name + ' challenges you!' }}</p>
      <div class="vs-row">
        <div class="vs-side"><b>{{ f.name }}</b><span class="big">{{ f.weekXp }}</span><small>XP · Lv {{ f.level }}</small></div>
        <div class="vs-mid">VS</div>
        <div class="vs-side me"><b>{{ store.profile().name || (i18n.isAr() ? 'إنت' : 'You') }}</b><span class="big">{{ store.gamify().weekXp }}</span><small>XP · Lv {{ game.level() }}</small></div>
      </div>
      @if (!store.settings().onboarded) {
        <a routerLink="/welcome" class="btn mega">{{ i18n.isAr() ? 'اقبل التحدي وابدأ' : 'Accept & start' }}</a>
      } @else {
        <p class="center">{{ store.gamify().weekXp > f.weekXp ? (i18n.isAr() ? 'إنت كسبان! ابعتله الرد' : "You're winning! Send it back") : (i18n.isAr() ? 'إنت خسران... يلا اجمع XP' : "You're behind... go get XP") }}</p>
      }
    </section>
  }

  <section class="card duel-me">
    <app-mascot [size]="120" [showBubble]="false" [expr]="'cool'" />
    <div>
      <b>{{ i18n.isAr() ? 'سكورك الأسبوع ده' : 'Your score this week' }}</b>
      <span class="big grad-text">{{ store.gamify().weekXp }} XP</span>
      <small class="muted">{{ i18n.isAr() ? 'الأسبوع بيبدأ كل سبت' : 'Weeks start on Saturday' }}</small>
    </div>
  </section>

  <div class="row-btns center-row">
    <button class="btn mega" (click)="send()"><i class="fa-solid fa-share-nodes"></i> {{ i18n.isAr() ? 'ابعت تحدي لصاحبك' : 'Challenge a friend' }}</button>
    <button class="btn ghost wa" (click)="whatsapp()"><i class="fa-brands fa-whatsapp"></i> WhatsApp</button>
  </div>

  <section class="card">
    <h3><i class="fa-solid fa-trophy"></i> {{ i18n.isAr() ? 'ترتيب الأسبوع' : 'This week' }}</h3>
    <ol class="board">
      @for (r of board(); track r.name + r.me; let i = $index) {
        <li [class.me]="r.me"><span class="rank">@if (i < 3) { <i class="fa-solid fa-medal" [style.color]="['#ffc400','#b0bec5','#cd7f32'][i]"></i> } @else { {{ i + 1 }} }</span><b>{{ r.name }}</b><span>{{ r.weekXp }} XP</span></li>
      }
    </ol>
    @if (board().length < 2) { <p class="muted small">{{ i18n.isAr() ? 'ابعت التحدي لصحابك، ولما يردّوا بلينكاتهم هيظهروا هنا' : 'Send challenges — friends appear here when they reply with their link' }}</p> }
  </section>
  `,
})
export class DuelPage implements OnInit {
  readonly i18n = inject(I18n);
  readonly store = inject(StoreService);
  readonly game = inject(GameService);
  private mascot = inject(MascotService);
  private notify = inject(NotifyService);
  private route = inject(ActivatedRoute);
  readonly incoming = signal<Friend | null>(null);

  readonly board = computed(() => {
    const w = weekId();
    const me = { name: this.store.profile().name || (this.i18n.isAr() ? 'إنت' : 'You'), weekXp: this.store.gamify().weekXp, me: true };
    const fr = this.store.friends().filter(f => f.weekId === w).map(f => ({ name: f.name, weekXp: f.weekXp, me: false }));
    return [me, ...fr].sort((a, b) => b.weekXp - a.weekXp);
  });

  ngOnInit() {
    const d = this.route.snapshot.queryParamMap.get('d');
    if (!d) return;
    try {
      const o = dec(d);
      const f: Friend = { name: String(o.n).slice(0, 24), weekXp: Math.max(0, +o.x || 0), level: +o.l || levelOf(0), weekId: String(o.w), at: Date.now() };
      if (!f.name) return;
      this.incoming.set(f);
      this.store.friends.update(list => [...list.filter(x => x.name !== f.name), f].slice(-30));
      const winning = this.store.gamify().weekXp > f.weekXp;
      setTimeout(() => this.mascot.say(
        this.i18n.isAr() ? (winning ? `${f.name} فاكر نفسه هيغلبك 😂` : `${f.name} سابقك! هنسيبه؟ 😤`) : (winning ? `${f.name} thinks they can win 😂` : `${f.name} is ahead! Let's go 😤`),
        winning ? 'laugh' : 'angry'), 400);
    } catch { /* bad link */ }
  }

  private link() {
    const g = this.store.gamify();
    const payload = { n: this.store.profile().name || 'Fahlawy fan', x: g.weekXp, l: this.game.level(), w: weekId() };
    return `${location.origin}/duel?d=${enc(payload)}`;
  }

  private msg() {
    const x = this.store.gamify().weekXp;
    return this.i18n.isAr()
      ? `أنا عامل ${x} XP الأسبوع ده على فهلوي 😎 تقدر تغلبني؟ ⚔️`
      : `I've got ${x} XP this week on Fahlawy 😎 Can you beat me? ⚔️`;
  }

  async send() {
    const url = this.link();
    try {
      if (navigator.share) { await navigator.share({ text: this.msg(), url }); }
      else { await navigator.clipboard.writeText(`${this.msg()}\n${url}`); this.notify.toast(this.i18n.t('copied'), 'copy'); }
      this.mascot.react('cool');
    } catch { /* cancelled */ }
  }

  whatsapp() {
    window.open(`https://wa.me/?text=${encodeURIComponent(`${this.msg()}\n${this.link()}`)}`, '_blank');
  }
}
