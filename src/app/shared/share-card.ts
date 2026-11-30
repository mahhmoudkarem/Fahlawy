/**
 * Renders a 1080×1920 story card (Instagram / WhatsApp / TikTok story size) on a canvas:
 * brand gradient + the mascot (serialized from a live <svg>) + a big speech bubble + footer link.
 */
export interface CardOptions {
  svg: SVGSVGElement;
  title: string;
  text: string;
  footer: string;
  rtl: boolean;
  badge?: string;
}

async function svgToImage(svg: SVGSVGElement): Promise<HTMLImageElement> {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', '900');
  clone.setAttribute('height', '1000');
  const xml = new XMLSerializer().serializeToString(clone);
  const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const img = new Image();
    img.decoding = 'async';
    await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = rej; img.src = url; });
    return img;
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > max && line) { lines.push(line); line = w; } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function renderCard(o: CardOptions): Promise<Blob> {
  const W = 1080, H = 1920;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d')!;
  const font = o.rtl ? 'Cairo, Lalezar, sans-serif' : 'Fredoka, Cairo, sans-serif';
  const display = o.rtl ? 'Lalezar, Cairo, sans-serif' : 'Fredoka, sans-serif';
  try { await Promise.all([document.fonts.load(`900 60px ${display}`), document.fonts.load(`800 52px ${font}`)]); } catch { /* fonts optional */ }

  // background
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#ffcf3f'); g.addColorStop(0.45, '#ff3cac'); g.addColorStop(1, '#7c4dff');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.18; ctx.fillStyle = '#fff';
  [[120, 220, 220], [980, 520, 300], [160, 1500, 260], [900, 1780, 200]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); });
  ctx.globalAlpha = 1;

  ctx.direction = o.rtl ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';

  // title
  ctx.fillStyle = '#fff';
  ctx.font = `900 92px ${display}`;
  ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 20;
  ctx.fillText(o.title, W / 2, 190);
  ctx.shadowBlur = 0;

  // speech bubble
  ctx.font = `800 56px ${font}`;
  const lines = wrap(ctx, o.text, 860).slice(0, 8);
  const lh = 86;
  const bh = lines.length * lh + 100;
  const by = 290;
  ctx.fillStyle = '#fff';
  roundRect(ctx, 70, by, W - 140, bh, 60); ctx.fill();
  ctx.beginPath(); ctx.moveTo(W / 2 - 40, by + bh - 2); ctx.lineTo(W / 2, by + bh + 60); ctx.lineTo(W / 2 + 40, by + bh - 2); ctx.fill();
  ctx.fillStyle = '#22113f';
  lines.forEach((l, i) => ctx.fillText(l, W / 2, by + 95 + i * lh));

  // mascot
  const img = await svgToImage(o.svg);
  const mw = 760, mh = mw * (245 / 220);
  const my = Math.max(by + bh + 70, 900);
  ctx.drawImage(img, (W - mw) / 2, Math.min(my, H - mh - 150), mw, mh);

  // badge (e.g. outfit score)
  if (o.badge) {
    ctx.fillStyle = '#22113f';
    roundRect(ctx, W - 330, my - 30, 260, 140, 70); ctx.fill();
    ctx.fillStyle = '#ffcf3f'; ctx.font = `900 80px ${display}`;
    ctx.fillText(o.badge, W - 200, my + 70);
  }

  // footer
  ctx.fillStyle = 'rgba(34,17,63,.85)';
  roundRect(ctx, 160, H - 150, W - 320, 100, 50); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = `800 44px ${font}`;
  ctx.fillText(o.footer, W / 2, H - 85);

  return await new Promise<Blob>((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error('canvas'))), 'image/png'));
}

/** Native share sheet with the image (WhatsApp, Instagram...) or download as fallback. */
export async function shareImage(blob: Blob, filename: string, text: string): Promise<'shared' | 'downloaded'> {
  const file = new File([blob], filename, { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text });
      return 'shared';
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return 'shared';
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  return 'downloaded';
}
