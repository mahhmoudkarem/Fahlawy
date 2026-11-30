import { OPENAI, authHeaders, env, guard, json } from './_lib/openai';

/** Voice note → text. Much better Egyptian Arabic recognition than the browser's built-in one. */
export async function POST(req: Request) {
  // free Gemini setup → the app uses the phone's built-in speech recognition instead
  if (!env('OPENAI_API_KEY')) return json({ error: 'use_browser' }, 501);
  const blocked = guard(req, 'stt', Number(env('RATE_STT', '30')));
  if (blocked) return blocked;

  let form: FormData;
  try { form = await req.formData(); } catch { return json({ error: 'Expected multipart form' }, 400); }
  const file = form.get('file');
  if (!(file instanceof Blob) || file.size === 0) return json({ error: 'No audio' }, 400);
  if (file.size > 4 * 1024 * 1024) return json({ error: 'Audio too long' }, 413);
  const lang = form.get('lang') === 'en' ? 'en' : 'ar';

  const models = [...new Set([env('STT_MODEL', 'gpt-4o-mini-transcribe'), 'whisper-1'])];
  let lastErr = '';
  for (const model of models) {
    const out = new FormData();
    out.append('file', file, 'voice.webm');
    out.append('model', model);
    out.append('language', lang);
    const res = await fetch(`${OPENAI}/audio/transcriptions`, { method: 'POST', headers: authHeaders(), body: out });
    if (res.ok) {
      const d = await res.json();
      return json({ text: String(d.text ?? '').trim() });
    }
    lastErr = await res.text();
    if (res.status === 401 || res.status === 429) break;
  }
  return new Response(lastErr || '{"error":"stt failed"}', { status: 502, headers: { 'Content-Type': 'application/json' } });
}
