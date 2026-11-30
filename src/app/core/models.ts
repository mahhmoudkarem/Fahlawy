export type Lang = 'ar' | 'en';
export type Theme = 'light' | 'dark';

export interface Profile {
  name: string;
  gender: 'male' | 'female' | '';
  age: string;
  job: string;
  city: string;
  interests: string[];
  goals: string[];
  budget: 'low' | 'mid' | 'high' | '';
  diet: string;
  sleep: string;
  notes: string;
}

export interface Settings {
  humor: 1 | 2 | 3;
  sound: boolean;
  haptics: boolean;
  nudges: boolean;
  nudgeEveryMin: number;
  onboarded: boolean;
  occIslamic: boolean;
  occChristian: boolean;
  occEgypt: boolean;
}

export interface Suggestion { emoji?: string; icon?: string; title: string; why: string; action?: string; }
export interface SuggestionPack { items: Suggestion[]; joke?: string; }
export interface ChatMsg { role: 'user' | 'assistant'; text: string; at: number; image?: string; }
export interface Reminder { id: string; title: string; at: number; repeat: 'none' | 'daily'; fired: boolean; }
export interface MoodEntry { mood: string; at: number; }

export type Slot = 'head' | 'face' | 'neck' | 'body' | 'hand';

export interface Gamify {
  xp: number;
  streak: number;
  bestStreak: number;
  lastDay: string;
  done: string[];          // suggestion titles done today
  weekId: string;
  weekXp: number;
  equipped: Record<Slot, string>;
  unlocked: string[];      // items unlocked outside levels (chest, occasions)
  lastChest: string;
  moodXpDay: string;
}

export interface PlanItem { time: string; emoji?: string; icon?: string; title: string; tip: string; }
export interface Checkin {
  day: string;
  answers: Record<string, string>;
  plan: PlanItem[];
  done: number[];
  summary: string;
}

export interface Friend { name: string; weekId: string; weekXp: number; level: number; at: number; }

export const EMPTY_PROFILE: Profile = {
  name: '', gender: '', age: '', job: '', city: '',
  interests: [], goals: [], budget: '', diet: '', sleep: '', notes: '',
};

export const DEFAULT_SETTINGS: Settings = {
  humor: 2, sound: true, haptics: true, nudges: true, nudgeEveryMin: 90, onboarded: false,
  occIslamic: true, occChristian: true, occEgypt: true,
};

export const DEFAULT_GAMIFY: Gamify = {
  xp: 0, streak: 0, bestStreak: 0, lastDay: '', done: [], weekId: '', weekXp: 0,
  equipped: { head: 'cap', face: '', neck: '', body: '', hand: '' },
  unlocked: [], lastChest: '', moodXpDay: '',
};

/** Wardrobe. `level` = unlock level; `special` = only from chest / occasions. */
export const ITEMS: { id: string; slot: Slot; emoji: string;  ar: string; en: string; level: number; special?: string }[] = [
  { id: 'cap', slot: 'head', emoji: '🧢', ar: 'كاب فهلوي', en: 'Fahlawy cap', level: 1 },
  { id: 'flower', slot: 'head', emoji: '🌼', ar: 'وردة', en: 'Flower', level: 1 },
  { id: 'bowtie', slot: 'neck', emoji: '🎀', ar: 'بيبيون شيك', en: 'Bow tie', level: 2 },
  { id: 'sunglasses', slot: 'face', emoji: '🕶️', ar: 'نضارة شمس', en: 'Sunglasses', level: 2 },
  { id: 'redshirt', slot: 'body', emoji: '🔴', ar: 'تيشيرت الماتش الأحمر', en: 'Red match shirt', level: 3 },
  { id: 'whiteshirt', slot: 'body', emoji: '⚪', ar: 'تيشيرت أبيض بخطين', en: 'Striped white shirt', level: 3 },
  { id: 'headphones', slot: 'head', emoji: '🎧', ar: 'سماعات دي جي', en: 'DJ headphones', level: 3 },
  { id: 'tarboosh', slot: 'head', emoji: '🎩', ar: 'طربوش باشا', en: 'Tarboosh', level: 4 },
  { id: 'scarf', slot: 'neck', emoji: '🧣', ar: 'كوفية الشتا', en: 'Winter scarf', level: 4 },
  { id: 'chef', slot: 'head', emoji: '👨‍🍳', ar: 'طاقية شيف', en: 'Chef hat', level: 5 },
  { id: 'galabeya', slot: 'body', emoji: '👘', ar: 'جلابية العيد', en: 'Galabeya', level: 6 },
  { id: 'mustache', slot: 'face', emoji: '🥸', ar: 'شنب المعلم', en: 'Boss mustache', level: 7 },
  { id: 'nerd', slot: 'face', emoji: '🤓', ar: 'نضارة نيرد', en: 'Nerd glasses', level: 8 },
  { id: 'crown', slot: 'head', emoji: '👑', ar: 'تاج الملك', en: 'Crown', level: 10 },
  { id: 'fanous', slot: 'hand', emoji: '🏮', ar: 'فانوس رمضان', en: 'Ramadan lantern', level: 99, special: 'ramadan' },
  { id: 'balloon', slot: 'hand', emoji: '🎈', ar: 'بالونة', en: 'Balloon', level: 99, special: 'chest' },
  { id: 'coffee', slot: 'hand', emoji: '☕', ar: 'كوباية قهوة', en: 'Coffee cup', level: 99, special: 'chest' },
  { id: 'party', slot: 'head', emoji: '🥳', ar: 'طرطور الحفلة', en: 'Party hat', level: 99, special: 'chest' },
];

export const CATEGORIES: { id: string; icon: string; ar: string; en: string; color: string }[] = [
  { id: 'food', icon: 'burger', ar: 'أكل', en: 'Food', color: '#ff5f6d' },
  { id: 'cooking', icon: 'kitchen-set', ar: 'طبخ', en: 'Cooking', color: '#ff9a3c' },
  { id: 'fitness', icon: 'dumbbell', ar: 'رياضة', en: 'Fitness', color: '#00d084' },
  { id: 'money', icon: 'sack-dollar', ar: 'فلوس', en: 'Money', color: '#f7c600' },
  { id: 'work', icon: 'briefcase', ar: 'شغل ومذاكرة', en: 'Work & Study', color: '#3d7bff' },
  { id: 'outing', icon: 'map-location-dot', ar: 'خروجات', en: 'Going out', color: '#ff3cac' },
  { id: 'movies', icon: 'film', ar: 'أفلام ومسلسلات', en: 'Movies & Series', color: '#8a3cff' },
  { id: 'books', icon: 'book-open', ar: 'كتب', en: 'Books', color: '#00b8d9' },
  { id: 'love', icon: 'heart', ar: 'علاقات', en: 'Relationships', color: '#ff2e63' },
  { id: 'gifts', icon: 'gift', ar: 'هدايا', en: 'Gifts', color: '#ff7ac6' },
  { id: 'sleep', icon: 'bed', ar: 'نوم', en: 'Sleep', color: '#6c5ce7' },
  { id: 'mind', icon: 'spa', ar: 'صحة نفسية', en: 'Mental health', color: '#2ed8b6' },
  { id: 'style', icon: 'shirt', ar: 'لبس وستايل', en: 'Style', color: '#fd79a8' },
  { id: 'travel', icon: 'plane', ar: 'سفر', en: 'Travel', color: '#0abde3' },
  { id: 'skills', icon: 'rocket', ar: 'تعلم مهارة', en: 'Learn a skill', color: '#ff6b00' },
  { id: 'fun', icon: 'gamepad', ar: 'تسلية', en: 'Fun', color: '#22c55e' },
];

export const MOODS = ['🤩', '😄', '🙂', '😐', '😴', '😤', '😢'];
/** mood → score for the graph (higher = better) */
export const MOOD_SCORE: Record<string, number> = { '🤩': 7, '😄': 6, '🙂': 5, '😐': 4, '😴': 3, '😤': 2, '😢': 1 };
