/**
 * Font Awesome icon helpers — the UI uses FA icons instead of phone emojis.
 * (Chat messages and AI jokes may still contain emojis: that's content, not UI.)
 */

/** Allowed icons the AI can pick for suggestions / plan items (all exist in FA Free solid). */
export const AI_ICONS = [
  'burger', 'pizza-slice', 'mug-hot', 'utensils', 'kitchen-set', 'carrot', 'apple-whole', 'ice-cream',
  'dumbbell', 'person-running', 'person-walking', 'bicycle', 'person-swimming', 'heart-pulse',
  'sack-dollar', 'piggy-bank', 'wallet', 'cart-shopping', 'briefcase', 'laptop-code', 'book-open', 'graduation-cap',
  'pen', 'list-check', 'clock', 'calendar-day', 'film', 'tv', 'music', 'headphones', 'gamepad', 'puzzle-piece',
  'dice', 'heart', 'gift', 'phone', 'user-group', 'champagne-glasses', 'map-location-dot', 'plane', 'umbrella-beach',
  'mountain-sun', 'bed', 'moon', 'spa', 'leaf', 'sun', 'shirt', 'glasses', 'camera', 'palette', 'rocket', 'brain',
  'lightbulb', 'star', 'face-smile', 'hand-holding-heart', 'droplet', 'mosque', 'church', 'house', 'broom', 'paw',
] as const;

const EMOJI_MAP: Record<string, string> = {
  '🍔': 'burger', '🥙': 'burger', '🌯': 'burger', '🍕': 'pizza-slice', '🥗': 'carrot', '🍲': 'utensils', '🍌': 'apple-whole',
  '🫘': 'utensils', '🍳': 'kitchen-set', '🍝': 'utensils', '🍗': 'drumstick-bite', '🥔': 'utensils', '🍽️': 'utensils', '☕': 'mug-hot',
  '🚶': 'person-walking', '🧎': 'dumbbell', '💪': 'dumbbell', '🧘': 'spa', '🪜': 'stairs', '🏃': 'person-running',
  '🐷': 'piggy-bank', '📝': 'pen', '🛑': 'hand', '📦': 'box', '💸': 'sack-dollar', '💰': 'sack-dollar',
  '🍅': 'clock', '📵': 'mobile-screen', '✅': 'list-check', '🐸': 'bolt', '🎯': 'bullseye', '💼': 'briefcase',
  '🌅': 'sun', '🎳': 'bowling-ball', '🏛️': 'landmark', '🎡': 'champagne-glasses',
  '🎬': 'film', '📺': 'tv', '🍿': 'film', '🎞️': 'film', '📖': 'book-open', '📚': 'book-open', '🎧': 'headphones', '🧠': 'brain',
  '📞': 'phone', '💌': 'envelope', '🌹': 'heart', '❤️': 'heart', '🕯️': 'fire', '📸': 'camera', '🪴': 'seedling', '🎁': 'gift',
  '🌡️': 'temperature-low', '⏰': 'clock', '😴': 'bed', '🌬️': 'wind', '📓': 'book', '🌳': 'tree',
  '👟': 'shoe-prints', '🎨': 'palette', '🧥': 'shirt', '👕': 'shirt', '🏖️': 'umbrella-beach', '🏜️': 'mountain-sun', '🚂': 'train',
  '✈️': 'plane', '🗣️': 'language', '⌨️': 'keyboard', '🎸': 'guitar', '🧩': 'puzzle-piece', '🎲': 'dice', '🎤': 'microphone',
  '🎮': 'gamepad', '🚀': 'rocket', '💡': 'lightbulb', '⭐': 'star', '🌙': 'moon', '🎵': 'music', '💧': 'droplet',
};

/** Pick a FA icon name for an emoji (or an icon name the AI already returned). */
export function iconFor(e?: string, fallback = 'wand-magic-sparkles'): string {
  if (!e) return fallback;
  const clean = e.trim().replace(/^fa-(solid\s+)?/, '').replace(/^fa-/, '');
  if (/^[a-z0-9-]+$/.test(clean)) return KNOWN.has(clean) ? clean : fallback; // AI may invent names → safe fallback
  return EMOJI_MAP[e.trim()] ?? EMOJI_MAP[e.trim().replace(/️/g, '')] ?? fallback;
}

const KNOWN = new Set<string>([...AI_ICONS, ...Object.values(EMOJI_MAP), 'clock', 'wand-magic-sparkles']);

export const CATEGORY_ICON: Record<string, string> = {
  food: 'burger', cooking: 'kitchen-set', fitness: 'dumbbell', money: 'sack-dollar', work: 'briefcase',
  outing: 'map-location-dot', movies: 'film', books: 'book-open', love: 'heart', gifts: 'gift', sleep: 'bed',
  mind: 'spa', style: 'shirt', travel: 'plane', skills: 'rocket', fun: 'gamepad',
};

/** Moods are stored as emoji keys (backwards compatible) but shown as FA faces. */
export const MOOD_META: Record<string, { icon: string; color: string; ar: string; en: string }> = {
  '🤩': { icon: 'face-grin-stars', color: '#ffb300', ar: 'طاير', en: 'Amazing' },
  '😄': { icon: 'face-laugh-beam', color: '#00c853', ar: 'مبسوط', en: 'Happy' },
  '🙂': { icon: 'face-smile', color: '#00b8d9', ar: 'تمام', en: 'Good' },
  '😐': { icon: 'face-meh', color: '#9e9e9e', ar: 'عادي', en: 'Meh' },
  '😴': { icon: 'face-tired', color: '#7c4dff', ar: 'تعبان', en: 'Tired' },
  '😤': { icon: 'face-angry', color: '#ff5722', ar: 'متضايق', en: 'Angry' },
  '😢': { icon: 'face-sad-tear', color: '#3d7bff', ar: 'زعلان', en: 'Sad' },
};

const EMOJI_RE = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}‍️⃣]/gu;
/** Remove emojis from UI strings (labels, toasts, bubbles). */
export const stripEmoji = (s: string) => s.replace(EMOJI_RE, '').replace(/\s{2,}/g, ' ').trim();
