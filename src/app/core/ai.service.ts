import { Injectable, inject, signal } from '@angular/core';
import { StoreService, today } from './store.service';
import { CATEGORIES, SuggestionPack } from './models';
import { Offline, OfflineExtra } from './offline';
import { PlanItem } from './models';
import { AI_ICONS } from './icons';

interface Msg { role: 'user' | 'assistant'; content: string; }

/**
 * Talks to OUR Vercel Functions (/api/*). The OpenAI key lives on the server only —
 * users never see or enter any key.
 */
@Injectable({ providedIn: 'root' })
export class AiService {
  private store = inject(StoreService);
  readonly busy = signal(false);
  readonly online = signal(true);
  readonly provider = signal<'gemini' | 'openai' | 'none' | ''>('');
  readonly lastError = signal('');

  constructor() { this.checkHealth(); }

  async checkHealth() {
    try {
      const r = await fetch('/api/chat', { method: 'GET' });
      const d = await r.json();
      this.online.set(!!d.ok);
      this.provider.set(d.provider ?? (d.ok ? 'openai' : 'none'));
    } catch {
      this.online.set(false);
    }
  }

  /** Everything the AI should know about the user (sent as data, not instructions). */
  context(): string {
    const p = this.store.profile();
    const facts = this.store.facts();
    const mood = this.store.currentMood();
    return [
      `Local time: ${new Date().toLocaleString('en-GB')}`,
      `Profile: ${JSON.stringify({ ...p, interests: p.interests.join(', '), goals: p.goals.join(', ') })}`,
      p.gender ? `Address the user with ${p.gender === 'female' ? 'feminine' : 'masculine'} Arabic forms.` : '',
      facts.length ? `Facts learned about the user:\n- ${facts.join('\n- ')}` : '',
      mood ? `Mood today: ${mood}` : '',
    ].filter(Boolean).join('\n');
  }

  private base() {
    return { lang: this.store.lang(), humor: this.store.settings().humor, context: this.context() };
  }

  private async post(messages: Msg[], json = false): Promise<string> {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...this.base(), messages, json }),
    });
    if (!res.ok) throw new Error(await this.errorText(res));
    return (await res.json()).text ?? '';
  }

  async errorText(res: Response) {
    const t = await res.text();
    const ar = this.store.lang() === 'ar';
    let code = '';
    try { const d = JSON.parse(t); code = typeof d.error === 'string' ? d.error : d.error?.message ?? ''; } catch { code = ''; }
    if (!code && (res.status === 404 || t.trimStart().startsWith('<'))) code = 'no_api';
    const msgs: Record<string, [string, string]> = {
      rate_limited: ['براحة عليا شوية 😅 استنى دقيقة', 'Easy there 😅 wait a minute'],
      quota: ['الحد المجاني للـ AI خلص دلوقتي 🥲 جرّب كمان شوية', 'Free AI quota is used up for now 🥲 try again later'],
      no_key: ['الـ AI مش متوصّل: حط GEMINI_API_KEY في Vercel واعمل Redeploy 🔑', 'AI not connected: add GEMINI_API_KEY in Vercel and redeploy 🔑'],
      bad_key: ['مفتاح الـ AI غلط أو اتلغى 🔑 اعمل واحد جديد', 'The AI key is invalid 🔑 create a new one'],
      blocked: ['الصورة أو الكلام ده اترفض من الـ AI 🙈 جرّب حاجة تانية', 'The AI refused that 🙈 try something else'],
      no_api: ['ملفات الـ api مش شغالة — لو على جهازك شغّل vercel dev مش npm start', "The /api isn't running — use vercel dev, not npm start"],
      ai_error: ['العقل الذكي فصل ثانية 🤯 جرّب تاني', 'The AI glitched 🤯 try again'],
    };
    const m = msgs[code] ?? msgs['ai_error'];
    return ar ? m[0] : m[1];
  }

  private parseJson<T>(txt: string): T {
    return JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
  }

  private async guard<T>(fn: () => Promise<T>, fallback: () => T): Promise<T> {
    this.busy.set(true);
    this.lastError.set('');
    try {
      const r = await fn();
      this.online.set(true);
      return r;
    } catch (e) {
      this.lastError.set((e as Error).message);
      console.warn('[Fahlawy AI]', e);
      return fallback();
    } finally {
      this.busy.set(false);
    }
  }

  // ---------------- features ----------------
  suggestions(catId?: string, extra = '', n = 4): Promise<SuggestionPack> {
    const lang = this.store.lang();
    const cat = CATEGORIES.find(c => c.id === catId);
    return this.guard(async () => {
      const ask = `Give ${n} fresh, specific, clearly different suggestions ${cat ? `about "${cat.en}"` : 'across DIFFERENT life areas for today'}, based on what you can INFER about me right now (profile, learned facts, mood, time of day, day of week, budget, recent chat). Each "why" must cite the specific thing you know or inferred (e.g. "عشان قلتلي إنك بتحب الكورة" / "عشان النهارده جمعة"). Avoid generic advice.` +
        (extra ? ` Extra request from the user: ${extra}.` : '') +
        ` Also add one short original joke. For each item pick "icon" from this list only: ${AI_ICONS.join(', ')}. No emojis anywhere. Respond ONLY with JSON: {"items":[{"icon":"burger","title":"short title","why":"one funny sentence why","action":"one concrete next step"}],"joke":"..."}`;
      const pack = this.parseJson<SuggestionPack>(await this.post([{ role: 'user', content: ask }], true));
      if (!pack.items?.length) throw new Error('empty');
      return pack;
    }, () => ({ items: Offline.suggestions(lang, catId, n), joke: Offline.joke(lang) }));
  }

  /** Streams the reply; onDelta receives the cleaned text so far. Returns the final clean text. */
  async chatStream(text: string, onDelta: (soFar: string) => void, image?: string): Promise<string> {
    const lang = this.store.lang();
    const history: Msg[] = this.store.chat().slice(-14).map(m => ({ role: m.role, content: (m.image ? '[sent a photo] ' : '') + m.text }));
    const messages: Msg[] = [...history, {
      role: 'user',
      content: (text || (image ? 'شوف الصورة دي وقولّي رأيك واقترح عليا 👀' : '')) + '\n\n[system note: if I revealed a NEW durable personal fact, or you can confidently infer a lasting preference/pattern from our chat, append at the very end one line per fact like <<remember: fact in English>> (prefix inferred ones with "likely:")]',
    }];

    const raw = await this.guard(async () => {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...this.base(), messages, stream: true, image }),
      });
      if (!res.ok || !res.body) throw new Error(await this.errorText(res));
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let acc = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        onDelta(this.clean(acc));
      }
      if (!acc.trim()) throw new Error('empty reply');
      return acc;
    }, () => {
      const t = this.lastError();
      const reason = t && !/fetch|network/i.test(t) ? t : (lang === 'ar' ? 'مفيش إنترنت أو السيرفر مش متاح 📡' : 'No internet or server unavailable 📡');
      return `⚠️ ${reason}\n\n` + Offline.chat(lang, text, this.store.profile().name);
    });

    [...raw.matchAll(/<<\s*remember:\s*([^>]+)>>/gi)].forEach(m => this.store.addFact(m[1].trim()));
    return this.clean(raw);
  }

  /** hide memory markers (also half-streamed ones) */
  clean(t: string) {
    return t.replace(/<<\s*remember:[^>]*>>/gi, '').replace(/<<[^>]*$/, '').trim();
  }

  verdict(options: string[], choice: string): Promise<string> {
    const lang = this.store.lang();
    return this.guard(async () => this.post([{
      role: 'user',
      content: `I spun a decision wheel with options: ${options.join(' | ')}. It picked "${choice}". In 2 short funny sentences, announce the verdict dramatically and give one reason why it's the right choice for me.`,
    }]), () => Offline.verdict(lang, choice));
  }

  /** Personalized notification nudges, generated once a day. */
  async ensureNudgePack(): Promise<void> {
    if (this.store.nudgePack().day === today()) return;
    try {
      const txt = await this.post([{
        role: 'user',
        content: 'Write 10 very short (max 12 words) funny, personalized push-notification nudges for my day (water, movement, goals, mood, sleep, kindness). Each starts with an emoji. Respond ONLY with JSON: {"items":["..."]}',
      }], true);
      const d = this.parseJson<{ items: string[] }>(txt);
      if (d.items?.length) this.store.nudgePack.set({ day: today(), items: d.items });
    } catch (e) {
      console.warn('[Fahlawy nudges]', e);
    }
  }

  /** Daily check-in → personalized day plan */
  dayPlan(answers: Record<string, string>): Promise<{ summary: string; plan: PlanItem[] }> {
    const lang = this.store.lang();
    return this.guard(async () => {
      const txt = await this.post([{
        role: 'user',
        content: `Daily check-in answers: ${JSON.stringify(answers)}. Build my plan for the rest of today starting from now (${new Date().toTimeString().slice(0, 5)}). ` +
          'Give 4-6 realistic time blocks fitting my energy, focus and budget, each with a funny one-line tip. Also a one-sentence funny summary of my day vibe. ' +
          `For each block pick "icon" from this list only: ${AI_ICONS.join(', ')}. No emojis. Respond ONLY with JSON: {"summary":"...","plan":[{"time":"HH:MM","icon":"mug-hot","title":"short","tip":"funny tip"}]}`,
      }], true);
      const d = this.parseJson<{ summary: string; plan: PlanItem[] }>(txt);
      if (!d.plan?.length) throw new Error('empty plan');
      return d;
    }, () => ({
      summary: lang === 'ar' ? 'يوم لذيذ مستنيك 😎 خطوة خطوة' : 'A tasty day awaits 😎 step by step',
      plan: OfflineExtra.plan(lang, answers['energy'] ?? ''),
    }));
  }

  /** Kind, personalized roast */
  roast(): Promise<string> {
    const lang = this.store.lang();
    return this.guard(async () => this.post([{
      role: 'user',
      content: 'Roast me! Based ONLY on my profile and facts, write ONE short, very funny, affectionate roast (max 30 words). ' +
        'Never mock appearance, religion, health, money hardship or anything sensitive — playful habits only. No intro, just the roast with 1-2 emojis.',
    }]), () => OfflineExtra.roast(lang, this.store.profile().name));
  }

  /** Photo → fridge recipes / outfit rating / anything */
  async vision(imageDataUrl: string, mode: 'fridge' | 'outfit' | 'any', note = ''): Promise<{ text: string; score?: number }> {
    this.busy.set(true);
    try {
      const res = await fetch('/api/vision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...this.base(), image: imageDataUrl, mode, note }),
      });
      if (!res.ok) throw new Error(await this.errorText(res));
      return await res.json();
    } finally {
      this.busy.set(false);
    }
  }

  moodComment(summary: string, avg: number): Promise<string> {
    const lang = this.store.lang();
    return this.guard(async () => this.post([{
      role: 'user',
      content: `Here is my mood log for the last 30 days: ${summary}. In 2-3 short sentences, comment on the pattern like a caring funny friend and give one tiny practical tip. No diagnosis.`,
    }]), () => OfflineExtra.moodComment(lang, avg));
  }

  /** Voice note → text via /api/stt */
  async transcribe(blob: Blob): Promise<string> {
    const fd = new FormData();
    fd.append('file', blob, 'voice.webm');
    fd.append('lang', this.store.lang());
    const res = await fetch('/api/stt', { method: 'POST', body: fd });
    if (!res.ok) throw new Error(await this.errorText(res));
    return (await res.json()).text ?? '';
  }
}
