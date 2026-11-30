import { Component, ElementRef, inject, signal, viewChild, afterEveryRender } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { I18n } from '../../core/i18n';
import { StoreService } from '../../core/store.service';
import { AiService } from '../../core/ai.service';
import { MascotService } from '../../core/mascot.service';
import { NotifyService } from '../../core/notify.service';
import { MascotComponent } from '../../shared/mascot.component';
import { MdPipe } from '../../shared/md.pipe';
import { NoEmojiPipe } from '../../shared/no-emoji.pipe';
import { stripEmoji } from '../../core/icons';
import { shrinkDataUrl, toJpeg } from '../../shared/image';
import { SoundService } from '../../core/sound.service';
import { GameService } from '../../core/game.service';

const GAMES = {
  ar: [
    { e: 'puzzle-piece', t: 'حزّورة', p: 'يلا نلعب حزاير! اسألني حزّورة مصرية واحدة وأنا أجاوب.' },
    { e: 'circle-check', t: 'صح ولا غلط', p: 'يلا نلعب صح ولا غلط! قول معلومة غريبة واحدة وأنا أقولك صح ولا غلط، وعدّ النقط.' },
    { e: 'film', t: 'خمّن الفيلم', p: 'يلا نلعب خمّن الفيلم المصري! اوصفلي مشهد مشهور من فيلم مصري في جملة وأنا أخمّن اسمه.' },
    { e: 'comment-dots', t: 'كمّل المثل', p: 'يلا نلعب كمّل المثل الشعبي المصري! قول أول المثل وأنا أكمّله.' },
    { e: 'scale-balanced', t: 'لو خيّروك', p: 'يلا نلعب لو خيّروك! اديني اختيارين مضحكين وأنا أختار.' },
  ],
  en: [
    { e: 'puzzle-piece', t: 'Riddle', p: "Let's play riddles! Ask me one riddle and I'll answer." },
    { e: 'circle-check', t: 'True or false', p: "Let's play true or false! Tell me one weird fact and keep score." },
    { e: 'film', t: 'Guess the movie', p: "Let's play guess the movie! Describe a famous scene in one line and I'll guess." },
    { e: 'scale-balanced', t: 'Would you rather', p: "Let's play would you rather! Give me two funny options." },
  ],
};

const QUICK = {
  ar: ['أتغدى إيه النهارده؟ 🍽️', 'زهقان، أعمل إيه؟ 🥱', 'ازاي أحوش فلوس الشهر ده؟ 💸', 'اقترحلي فيلم 🎬', 'هدية لحد غالي 🎁', 'اعملي جدول مذاكرة 📚', 'اتريق عليا بحب 😂'],
  en: ['What should I eat today? 🍽️', "I'm bored, what to do? 🥱", 'How to save money this month? 💸', 'Suggest a movie 🎬', 'Gift for someone dear 🎁', 'Make me a study plan 📚', 'Roast me gently 😂'],
};

@Component({
  selector: 'app-chat',
  imports: [FormsModule, MascotComponent, MdPipe, NoEmojiPipe],
  template: `
  <section class="chat">
    <header class="chat-head">
      <app-mascot [size]="64" [showBubble]="false" />
      <div>
        <h2>{{ i18n.t('appName') }}</h2>
        <small class="muted"><i class="fa-solid fa-circle status-dot" [class.on]="ai.online()"></i> {{ ai.busy() ? i18n.t('thinking') : (ai.online() ? 'Online' : 'Offline') }}</small>
      </div>
      <span class="spacer"></span>
      <button class="chip" (click)="clear()" [title]="i18n.t('clearChat')"><i class="fa-regular fa-trash-can"></i></button>
    </header>

    <div class="msgs" #box>
      @if (!store.chat().length && !streaming()) {
        <div class="empty">
          <p>{{ i18n.isAr() ? 'اسألني في أي حاجة في حياتك... بجد أي حاجة' : 'Ask me anything about your life... literally anything' }}</p>
        </div>
      }
      @for (m of store.chat(); track m.at) {
        <div class="msg" [class.me]="m.role === 'user'">
          @if (m.role === 'assistant') { <span class="avatar"><i class="fa-solid fa-robot"></i></span> }
          <div class="txt">@if (m.image) { <img class="msg-img" [src]="m.image" alt="" /> }<div [innerHTML]="m.text | md"></div></div>
        </div>
      }
      @if (streaming() !== null) {
        <div class="msg">
          <span class="avatar"><i class="fa-solid fa-robot"></i></span>
          @if (streaming()) { <div class="txt" [innerHTML]="streaming()! | md"></div> }
          @else { <div class="txt typing"><i></i><i></i><i></i></div> }
        </div>
      }
    </div>

    <div class="quick">
      @for (g of games(); track g.t) { <button class="chip game-chip" (click)="send(g.p, g.t)"><i [class]="'fa-solid fa-' + g.e"></i> {{ g.t }}</button> }
      @for (q of quick(); track q) { <button class="chip" (click)="send(clean(q))">{{ q | noEmoji }}</button> }
    </div>

    @if (pending()) {
      <div class="attach-preview pop-in"><img [src]="pending()" alt="" /><button class="x" (click)="pending.set('')"><i class="fa-solid fa-xmark"></i></button>
        <small>{{ i18n.isAr() ? 'اكتب سؤالك على الصورة أو ابعتها كده' : 'Ask about the photo or just send it' }}</small></div>
    }

    <form class="composer" (ngSubmit)="send(text)">
      <button type="button" class="icon-btn mic" [class.rec]="recording()" [disabled]="transcribing()" (click)="toggleRec()"
              [title]="i18n.t('voiceInput')"><i class="fa-solid" [class.fa-spinner]="transcribing()" [class.fa-spin]="transcribing()" [class.fa-stop]="recording() && !transcribing()" [class.fa-microphone]="!recording() && !transcribing()"></i></button>
      <label class="icon-btn cam" [title]="i18n.isAr() ? 'ابعت صورة' : 'Send a photo'"><i class="fa-solid fa-camera"></i>
        <input type="file" accept="image/*" hidden (change)="pick($event)" /></label>
      <input class="input" name="t" [(ngModel)]="text" [placeholder]="recording() ? i18n.t('recording') : i18n.t('typeMsg')" autocomplete="off" />
      <button class="btn send" type="submit" [disabled]="ai.busy() || (!text.trim() && !pending())"><i class="fa-solid fa-paper-plane"></i></button>
    </form>
  </section>
  `,
})
export class ChatPage {
  readonly i18n = inject(I18n);
  readonly store = inject(StoreService);
  readonly ai = inject(AiService);
  readonly mascot = inject(MascotService);
  private notify = inject(NotifyService);
  private sound = inject(SoundService);
  private game = inject(GameService);
  readonly box = viewChild<ElementRef<HTMLDivElement>>('box');
  readonly streaming = signal<string | null>(null);
  readonly recording = signal(false);
  readonly transcribing = signal(false);
  /** photo waiting to be sent (data URL) */
  readonly pending = signal('');
  games = () => GAMES[this.i18n.lang()];
  clean = stripEmoji;
  text = '';
  quick = () => QUICK[this.i18n.lang()];

  private rec?: MediaRecorder;
  private recTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    let last = '';
    afterEveryRender(() => {
      const sig = `${this.store.chat().length}|${(this.streaming() ?? '').length}`;
      if (sig !== last) {
        last = sig;
        const el = this.box()?.nativeElement;
        el?.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
      }
    });
  }

  async pick(e: Event) {
    const f = (e.target as HTMLInputElement).files?.[0];
    (e.target as HTMLInputElement).value = '';
    if (!f) return;
    this.pending.set(await toJpeg(f, 1024));
    this.sound.pop();
    this.mascot.react('excited');
  }

  /** @param shown text shown in the bubble (games show a short label instead of the full prompt) */
  async send(t: string, shown?: string) {
    t = t.trim();
    const image = this.pending();
    if ((!t && !image) || this.ai.busy()) return;
    this.text = '';
    this.pending.set('');
    const thumb = image ? await shrinkDataUrl(image, 360) : undefined;
    this.store.chat.update(c => [...c, { role: 'user' as const, text: shown ?? t, at: Date.now(), ...(thumb ? { image: thumb } : {}) }]);
    this.mascot.setExpr('thinking');
    this.sound.pop();
    this.streaming.set('');
    const reply = await this.ai.chatStream(t, soFar => this.streaming.set(soFar), image || undefined);
    this.streaming.set(null);
    this.store.chat.update(c => [...c, { role: 'assistant' as const, text: reply, at: Date.now() }].slice(-60));
    this.mascot.react(reply.startsWith('⚠️') ? 'cry' : 'excited');
    this.sound.ding();
    this.game.addXp(image ? 5 : 2);
  }

  clear() { this.store.chat.set([]); }

  // ---------- voice notes → /api/stt ----------
  async toggleRec() {
    if (this.recording()) { this.rec?.stop(); return; }
    // free Gemini setup → phone's built-in speech recognition (understands ar-EG)
    if (this.ai.provider() === 'gemini' || !('MediaRecorder' in window) || !navigator.mediaDevices?.getUserMedia) { this.browserListen(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find(t => MediaRecorder.isTypeSupported(t));
      const rec = (this.rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined));
      const chunks: Blob[] = [];
      rec.ondataavailable = e => e.data.size && chunks.push(e.data);
      rec.onstop = async () => {
        clearTimeout(this.recTimer);
        stream.getTracks().forEach(t => t.stop());
        this.recording.set(false);
        this.mascot.mood.set('thinking');
        const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
        if (blob.size < 1500) { this.mascot.mood.set('happy'); return; }
        this.transcribing.set(true);
        try {
          const said = await this.ai.transcribe(blob);
          if (said) await this.send(said);
        } catch (e) {
          this.notify.toast((e as Error).message, 'microphone');
        } finally {
          this.transcribing.set(false);
        }
      };
      rec.start();
      this.recording.set(true);
      this.mascot.hush();
      this.mascot.mood.set('listening');
      this.recTimer = setTimeout(() => rec.state === 'recording' && rec.stop(), 30_000);
    } catch {
      this.notify.toast(this.i18n.isAr() ? 'لازم تسمح للمايك' : 'Allow the microphone', 'microphone');
    }
  }

  private browserListen() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { this.notify.toast(this.i18n.isAr() ? 'المتصفح مش بيدعم الصوت' : 'Voice not supported', 'microphone'); return; }
    const r = new SR();
    r.lang = this.i18n.isAr() ? 'ar-EG' : 'en-US';
    r.onstart = () => this.recording.set(true);
    r.onend = () => this.recording.set(false);
    r.onresult = (e: any) => this.send(e.results[0][0].transcript);
    r.start();
  }
}
