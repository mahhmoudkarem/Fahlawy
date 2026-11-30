/**
 * One tiny LLM layer for Fahlawy.
 *  - GEMINI_API_KEY set  → Google Gemini (FREE tier, no credit card)
 *  - else OPENAI_API_KEY → OpenAI
 * Supports: system prompt, chat history, one photo on the last user turn, JSON mode, streaming.
 */
import { env, responses, outputText } from './openai';

export interface ChatTurn { role: 'user' | 'assistant'; content: string; }
export interface GenOpts {
  system: string;
  messages: ChatTurn[];
  image?: string; // data:image/...;base64,...
  json?: boolean;
  maxTokens?: number;
}
export type GenResult =
  | { ok: true; text: string; model?: string }
  | { ok: true; stream: ReadableStream<Uint8Array>; model?: string }
  | { ok: false; status: number; error: string };

export const provider = () => (env('GEMINI_API_KEY') ? 'gemini' : env('OPENAI_API_KEY') ? 'openai' : 'none');

// ---------------- Gemini ----------------
const GEMINI = 'https://generativelanguage.googleapis.com/v1beta/models';

/**
 * Free-tier models, tried in order (fastest first). Free limits are per model, so falling back stretches the quota.
 * Warm function instances remember which model answered last and which ones are cooling down after a 429.
 */
let lastGood = '';
const cooldown = new Map<string, number>();
const noThinkingParam = new Set<string>();

function geminiModels() {
  const list = [...new Set([env('GEMINI_MODEL', 'gemini-3.1-flash-lite'), 'gemini-3.5-flash', 'gemini-3-flash-preview', 'gemini-2.5-flash', 'gemini-2.5-flash-lite'])];
  const now = Date.now();
  const ready = list.filter(m => (cooldown.get(m) ?? 0) < now);
  const ordered = lastGood && ready.includes(lastGood) ? [lastGood, ...ready.filter(m => m !== lastGood)] : ready;
  return ordered.length ? ordered : list;
}

function geminiBody(o: GenOpts, thinking: boolean, model: string) {
  const contents = o.messages.map((m, i) => {
    const parts: Record<string, unknown>[] = [{ text: m.content || '(photo)' }];
    if (o.image && i === o.messages.length - 1) {
      const [, mime, data] = /^data:(image\/[a-z]+);base64,(.*)$/.exec(o.image) ?? [];
      if (mime && data) parts.push({ inline_data: { mime_type: mime, data } });
    }
    return { role: m.role === 'assistant' ? 'model' : 'user', parts };
  });
  // keep "thinking" to the minimum → much faster replies
  const thinkingConfig = model.startsWith('gemini-2.5') ? { thinkingBudget: 0 } : { thinkingLevel: 'minimal' };
  return {
    systemInstruction: { parts: [{ text: o.system }] },
    contents,
    generationConfig: {
      temperature: 1,
      maxOutputTokens: o.maxTokens ?? 900,
      ...(o.json ? { responseMimeType: 'application/json' } : {}),
      ...(thinking ? { thinkingConfig } : {}),
    },
  };
}

const geminiText = (d: any): string =>
  (d?.candidates?.[0]?.content?.parts ?? []).filter((p: any) => !p.thought).map((p: any) => p.text ?? '').join('');

async function gemini(o: GenOpts, stream: boolean): Promise<GenResult> {
  let lastStatus = 502;
  let lastErr = 'Gemini error';
  for (const model of geminiModels()) {
    for (const thinking of noThinkingParam.has(model) ? [false] : [true, false]) {
      const url = `${GEMINI}/${model}:${stream ? 'streamGenerateContent?alt=sse' : 'generateContent'}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env('GEMINI_API_KEY') },
        body: JSON.stringify(geminiBody(o, thinking, model)),
      });
      if (res.ok) {
        lastGood = model;
        if (!stream) {
          const text = geminiText(await res.json());
          return text ? { ok: true, text, model } : { ok: false, status: 422, error: 'blocked_or_empty' };
        }
        return { ok: true, stream: sseToText(res.body!, ev => geminiText(ev)), model };
      }
      lastStatus = res.status;
      lastErr = await res.text();
      const msg = lastErr.toLowerCase();
      if (res.status === 400 && msg.includes('thinking')) { noThinkingParam.add(model); continue; }
      if (res.status === 400 && msg.includes('api key')) return { ok: false, status: 401, error: lastErr };
      if (res.status === 403) return { ok: false, status: 403, error: lastErr };
      if (res.status === 429) cooldown.set(model, Date.now() + 60_000);
      if (res.status === 404) cooldown.set(model, Date.now() + 3_600_000);
      if (lastGood === model) lastGood = '';
      break; // next model
    }
  }
  return { ok: false, status: lastStatus, error: lastErr };
}

// ---------------- OpenAI ----------------
async function openai(o: GenOpts, stream: boolean): Promise<GenResult> {
  const input: unknown[] = o.messages.map(m => ({ role: m.role, content: m.content }));
  if (o.image) {
    const last = o.messages.at(-1)!;
    input[input.length - 1] = {
      role: 'user',
      content: [{ type: 'input_text', text: last.content || '(photo)' }, { type: 'input_image', image_url: o.image, detail: 'low' }],
    };
  }
  const res = await responses({
    instructions: o.system, input, max_output_tokens: o.maxTokens ?? 900, store: false, stream,
    ...(o.json ? { text: { format: { type: 'json_object' } } } : {}),
  });
  if (!res.ok) return { ok: false, status: res.status, error: await res.text() };
  if (!stream) return { ok: true, text: outputText(await res.json()) };
  return { ok: true, stream: sseToText(res.body!, ev => (ev.type === 'response.output_text.delta' ? ev.delta ?? '' : '')) };
}

export function generate(o: GenOpts, stream = false): Promise<GenResult> {
  const p = provider();
  if (p === 'gemini') return gemini(o, stream);
  if (p === 'openai') return openai(o, stream);
  return Promise.resolve({ ok: false, status: 500, error: 'no_key' });
}

/** SSE (data: {...}) → plain text stream of deltas */
function sseToText(body: ReadableStream<Uint8Array>, pick: (ev: any) => string): ReadableStream<Uint8Array> {
  const reader = body.getReader();
  const dec = new TextDecoder();
  const enc = new TextEncoder();
  let buf = '';
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) { controller.close(); return; }
        buf += dec.decode(value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop() ?? '';
        let emitted = false;
        for (const line of lines) {
          if (!line.startsWith('data:')) continue;
          const data = line.slice(5).trim();
          if (!data || data === '[DONE]') continue;
          try {
            const t = pick(JSON.parse(data));
            if (t) { controller.enqueue(enc.encode(t)); emitted = true; }
          } catch { /* partial */ }
        }
        if (emitted) return;
      }
    },
    cancel() { reader.cancel(); },
  });
}

/** Human-friendly error code for the app */
export function friendlyError(status: number, raw: string) {
  const m = raw.toLowerCase();
  if (status === 429 || m.includes('quota') || m.includes('resource_exhausted') || m.includes('insufficient')) return 'quota';
  if (status === 401 || status === 403 || m.includes('api key') || m.includes('invalid_api_key')) return 'bad_key';
  if (m === 'no_key') return 'no_key';
  if (m.includes('blocked')) return 'blocked';
  return 'ai_error';
}
