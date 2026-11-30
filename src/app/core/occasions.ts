import { Settings } from './models';

export interface Occasion {
  id: string;
  group: 'islamic' | 'christian' | 'egypt';
  icon: string;
  ar: string;
  en: string;
  msgAr: string;
  msgEn: string;
  grad: string;
  decor: string[];
  item?: string; // special wardrobe item unlocked on this occasion
}

function hijri(d: Date): { m: number; day: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric', day: 'numeric' }).formatToParts(d);
    return { m: +(parts.find(p => p.type === 'month')?.value ?? 0), day: +(parts.find(p => p.type === 'day')?.value ?? 0) };
  } catch {
    return { m: 0, day: 0 };
  }
}

/** Orthodox (Coptic) Easter in the Gregorian calendar — Meeus Julian algorithm, valid 1900–2099. */
export function orthodoxEaster(year: number): Date {
  const a = year % 4, b = year % 7, c = year % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31);
  const day = ((d + e + 114) % 31) + 1;
  return new Date(year, month - 1, day + 13);
}

const same = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** All occasions that apply today (most important first). */
export function occasionsFor(date: Date, s: Pick<Settings, 'occIslamic' | 'occChristian' | 'occEgypt'>): Occasion[] {
  const out: Occasion[] = [];
  const h = hijri(date);
  const md = `${date.getMonth() + 1}-${date.getDate()}`;

  if (s.occIslamic) {
    if (h.m === 9) {
      const last10 = h.day >= 21;
      out.push({
        id: 'ramadan', group: 'islamic', icon: 'moon', ar: `رمضان كريم — يوم ${h.day}`, en: `Ramadan Kareem — day ${h.day}`,
        msgAr: last10 ? 'العشر الأواخر! شد حيلك في العبادة والدعاء 🤲' : 'رمضان كريم 🌙 متنساش السحور والمية بين الفطار والسحور 💧',
        msgEn: last10 ? 'The last ten nights! Go strong 🤲' : 'Ramadan Kareem 🌙 Don\'t skip suhoor and drink water 💧',
        grad: 'linear-gradient(135deg,#1b1464,#6a3093,#f7b733)', decor: ['star-and-crescent', 'moon', 'star', 'star-and-crescent', 'star'], item: 'fanous',
      });
    }
    if (h.m === 8 && h.day >= 15) {
      out.push({
        id: 'pre-ramadan', group: 'islamic', icon: 'star-and-crescent', ar: `فاضل حوالي ${30 - h.day} يوم على رمضان`, en: `About ${30 - h.day} days to Ramadan`,
        msgAr: 'جهّز نفسك وجيبلك فانوس 🏮', msgEn: 'Get ready, grab a lantern 🏮',
        grad: 'linear-gradient(135deg,#6a3093,#f7b733)', decor: ['star-and-crescent', 'star'],
      });
    }
    if (h.m === 10 && h.day <= 3) {
      out.push({
        id: 'eid-fitr', group: 'islamic', icon: 'gift', ar: 'عيد فطر سعيد!', en: 'Eid Mubarak!',
        msgAr: 'كل سنة وإنت طيب 🎉 فين العيدية؟ 💸😂', msgEn: 'Eid Mubarak 🎉 where\'s my Eidiya? 💸😂',
        grad: 'linear-gradient(135deg,#00b09b,#96c93d,#ffd84a)', decor: ['gift', 'cookie', 'star', 'champagne-glasses'],
      });
    }
    if (h.m === 12 && h.day === 9) {
      out.push({
        id: 'arafah', group: 'islamic', icon: 'hands-praying', ar: 'يوم عرفة', en: 'Day of Arafah',
        msgAr: 'يوم عرفة 🤲 أكتر يوم فيه دعاء — ادعيلنا معاك', msgEn: 'Day of Arafah 🤲 a day for prayers',
        grad: 'linear-gradient(135deg,#134e5e,#71b280)', decor: ['star', 'star'],
      });
    }
    if (h.m === 12 && h.day >= 10 && h.day <= 13) {
      out.push({
        id: 'eid-adha', group: 'islamic', icon: 'star-and-crescent', ar: 'عيد أضحى مبارك!', en: 'Eid al-Adha Mubarak!',
        msgAr: 'كل سنة وإنت طيب 🐑 حاسب على نفسك من الفتة والرقاق 😂', msgEn: 'Eid Mubarak 🐑 go easy on the fatteh 😂',
        grad: 'linear-gradient(135deg,#00b09b,#ffd84a)', decor: ['star', 'gift', 'star'],
      });
    }
    if (h.m === 1 && h.day === 1) {
      out.push({
        id: 'hijri-ny', group: 'islamic', icon: 'moon', ar: 'سنة هجرية سعيدة', en: 'Happy Hijri New Year',
        msgAr: 'سنة هجرية جديدة 🌙 كل سنة وإنت طيب', msgEn: 'Happy Hijri New Year 🌙',
        grad: 'linear-gradient(135deg,#1b1464,#7c4dff)', decor: ['moon', 'star'],
      });
    }
    if (date.getDay() === 5) {
      out.push({
        id: 'friday', group: 'islamic', icon: 'mosque', ar: 'جمعة مباركة', en: 'Jumu\'ah Mubarak',
        msgAr: 'جمعة مباركة 🤍 متنساش سورة الكهف والصلاة على النبي ﷺ', msgEn: 'Jumu\'ah Mubarak 🤍 don\'t forget Surat Al-Kahf',
        grad: 'linear-gradient(135deg,#00b8d9,#00d084)', decor: ['star', 'heart'],
      });
    }
  }

  if (s.occChristian) {
    if (md === '1-7') {
      out.push({
        id: 'christmas', group: 'christian', icon: 'tree', ar: 'عيد ميلاد مجيد', en: 'Merry (Coptic) Christmas',
        msgAr: 'عيد ميلاد مجيد 🎄 كل سنة وإنت طيب', msgEn: 'Merry Christmas 🎄',
        grad: 'linear-gradient(135deg,#c31432,#240b36)', decor: ['tree', 'star', 'gift', 'snowflake'],
      });
    }
    if (same(date, orthodoxEaster(date.getFullYear()))) {
      out.push({
        id: 'easter', group: 'christian', icon: 'egg', ar: 'عيد قيامة مجيد', en: 'Happy Easter',
        msgAr: 'عيد قيامة مجيد ✨ كل سنة وإنت طيب', msgEn: 'Happy Easter ✨',
        grad: 'linear-gradient(135deg,#f7971e,#ffd200)', decor: ['egg', 'seedling', 'star'],
      });
    }
  }

  if (s.occEgypt) {
    const shamNessim = orthodoxEaster(date.getFullYear());
    shamNessim.setDate(shamNessim.getDate() + 1);
    if (same(date, shamNessim)) {
      out.push({
        id: 'sham-nessim', group: 'egypt', icon: 'egg', ar: 'شم النسيم', en: 'Sham El-Nessim',
        msgAr: 'شم النسيم 🥚🌸 لوّن البيض وخلي بالك من الفسيخ 😂', msgEn: 'Sham El-Nessim 🥚🌸 careful with the feseekh 😂',
        grad: 'linear-gradient(135deg,#a8e063,#56ab2f)', decor: ['egg', 'seedling', 'fish', 'sun'],
      });
    }
    const fixed: Record<string, [string, string, string, string, string, string, string[]]> = {
      '1-1': ['champagne-glasses', 'سنة جديدة سعيدة!', 'Happy New Year!', 'سنة جديدة 🎆 إيه أول هدف هتحققه؟', 'New year 🎆 what\'s goal #1?', 'linear-gradient(135deg,#7c4dff,#ff3cac)', ['star', 'champagne-glasses', 'star']],
      '2-14': ['heart', 'عيد الحب', 'Valentine\'s Day', 'النهارده عيد الحب 💘 اقترحلك هدية؟', 'Valentine\'s 💘 need a gift idea?', 'linear-gradient(135deg,#ff2e63,#ff9a9e)', ['heart', 'heart', 'star']],
      '3-21': ['hand-holding-heart', 'عيد الأم', 'Mother\'s Day', 'عيد الأم 💐 كلّم ماما وقولها بحبك', 'Mother\'s Day 💐 call your mom', 'linear-gradient(135deg,#ff7ac6,#ffd84a)', ['heart', 'seedling', 'star']],
    };
    const f = fixed[md];
    if (f) out.push({ id: `fixed-${md}`, group: 'egypt', icon: f[0], ar: f[1], en: f[2], msgAr: f[3], msgEn: f[4], grad: f[5], decor: f[6] });
  }

  return out;
}
