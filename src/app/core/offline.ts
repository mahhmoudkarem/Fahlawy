import { Lang, Suggestion } from './models';

type Row = [string, string, string];
type Bank = Record<string, { ar: Row[]; en: Row[] }>;

const BANK: Bank = {
  food: {
    ar: [
      ['🥙', 'كُل شاورما فراخ بالتومية', 'التومية علاج نفسي معترف بيه في 3 محافظات'],
      ['🥗', 'سلطة خضرا كبيرة قبل الأكل', 'عشان معدتك تفتكر إنك إنسان صحي'],
      ['🍲', 'طبق عدس سخن', 'الدفا اللي بيدخل القلب قبل المعدة'],
      ['🍌', 'موزة + زبادي كسناك', 'طاقة سريعة من غير ما تفتح التلاجة 40 مرة'],
      ['🫘', 'فول بالزيت الحار الصبح', 'الوقود الرسمي للشعب المصري'],
    ],
    en: [
      ['🥙', 'Chicken shawarma with garlic sauce', 'Garlic sauce is basically therapy'],
      ['🥗', 'A big salad before your meal', 'So your stomach thinks you are a healthy person'],
      ['🍲', 'A warm bowl of lentil soup', 'Hugs, but edible'],
      ['🍌', 'Banana + yogurt snack', 'Fast fuel without opening the fridge 40 times'],
      ['🍳', 'Eggs any style', 'Protein that never judges you'],
    ],
  },
  cooking: {
    ar: [
      ['🍝', 'مكرونة وايت صوص في 20 دقيقة', 'شكلها شيف وهي في الحقيقة لبن ودقيق'],
      ['🍗', 'فراخ بانيه في الفرن', 'نفس الطعم بزيت أقل وضمير مرتاح'],
      ['🥔', 'بطاطس مهروسة بالجبنة', 'أكلة بتصالحك على الدنيا'],
      ['🌯', 'راب تونة سريع', 'خمس دقايق وتبقى ملك المطبخ'],
    ],
    en: [
      ['🍝', '20-min white-sauce pasta', 'Looks chef-level, is secretly milk and flour'],
      ['🍗', 'Oven-baked crispy chicken', 'Same crunch, less oil, clean conscience'],
      ['🥔', 'Cheesy mashed potatoes', 'Food that makes peace with the world'],
      ['🌯', 'Quick tuna wrap', 'Five minutes to kitchen royalty'],
    ],
  },
  fitness: {
    ar: [
      ['🚶', 'امشي 20 دقيقة', 'رجلك مش ديكور يا باشا'],
      ['🧎', '3 جولات: 15 سكوات + 10 ضغط', 'من غير جيم ولا اشتراك ولا أعذار'],
      ['🧘', '10 دقايق استرتشينج', 'ضهرك بيبعتلك شكوى رسمية'],
      ['🪜', 'اطلع السلم بدل الأسانسير', 'كارديو مجاني برعاية العمارة'],
    ],
    en: [
      ['🚶', 'Walk 20 minutes', 'Your legs are not decoration'],
      ['🧎', '3 rounds: 15 squats + 10 push-ups', 'No gym, no excuses'],
      ['🧘', '10 minutes of stretching', 'Your back filed an official complaint'],
      ['🪜', 'Take the stairs', 'Free cardio sponsored by your building'],
    ],
  },
  money: {
    ar: [
      ['🐷', 'حوّش 10% من أي فلوس تدخلك', 'إنت المستقبل هيشكرك... أو على الأقل مش هيلعنك'],
      ['📝', 'اكتب مصاريف الأسبوع', 'هتكتشف إن الدليفري عامل عليك جمعية'],
      ['🛑', 'قاعدة الـ 48 ساعة قبل أي شراء', 'لو لسه عايزه بعد يومين يبقى حب حقيقي'],
      ['📦', 'بيع حاجة مش بتستعملها', 'الدولاب يتنفس والمحفظة تبتسم'],
    ],
    en: [
      ['🐷', 'Save 10% of anything you earn', 'Future you will thank you'],
      ['📝', "Write down this week's expenses", 'You will discover delivery is robbing you'],
      ['🛑', '48-hour rule before buying', 'If you still want it, it is true love'],
      ['📦', 'Sell something you never use', 'Closet breathes, wallet smiles'],
    ],
  },
  work: {
    ar: [
      ['🍅', 'جرب Pomodoro: 25 شغل / 5 راحة', 'دماغك مش موبايل عشان يشتغل 100%'],
      ['📵', 'سيب الموبايل في أوضة تانية ساعة', 'الإشعارات مش هتهرب'],
      ['✅', 'اكتب 3 مهام بس للنهارده', 'مش 47 مهمة وتعمل ولا واحدة'],
      ['🐸', 'ابدأ بأصعب حاجة', 'كُل الضفدعة الأول وبعدين كله حلويات'],
    ],
    en: [
      ['🍅', 'Try Pomodoro: 25 work / 5 rest', 'Your brain is not a phone at 100%'],
      ['📵', 'Phone in another room for 1 hour', 'Notifications will not run away'],
      ['✅', 'Only 3 tasks for today', 'Not 47 tasks and doing none'],
      ['🐸', 'Start with the hardest thing', 'Eat the frog, then everything is dessert'],
    ],
  },
  outing: {
    ar: [
      ['🌅', 'تمشية على الكورنيش وقت الغروب', 'سينما ببلاش والتذكرة هوا نضيف'],
      ['☕', 'جرب كافيه جديد', 'الكافيه القديم زهق منك'],
      ['🎳', 'بولينج مع الشلة', 'محدش بيعرف يلعب وده الحلو'],
      ['🏛️', 'زور متحف', 'تبان مثقف في الستوري'],
    ],
    en: [
      ['🌅', 'Sunset walk by the water', 'Free cinema, ticket is fresh air'],
      ['☕', 'Try a new café', 'Your old café is tired of you'],
      ['🎳', 'Bowling with friends', 'Nobody is good at it, that is the fun'],
      ['🏛️', 'Visit a museum', 'Look cultured on your story'],
    ],
  },
  movies: {
    ar: [
      ['🎬', 'شوف فيلم كوميدي قديم', 'الضحك اللي من القلب مالوش بديل'],
      ['📺', 'مسلسل قصير 6 حلقات', 'تخلّصه قبل ما تزهق'],
      ['🍿', 'سهرة أفلام بالفيشار', 'الفيشار إجباري، الفيلم اختياري'],
      ['🎞️', 'وثائقي عن حاجة بتحبها', 'تتسلى وتتعلم في نفس الوقت'],
    ],
    en: [
      ['🎬', 'Rewatch a classic comedy', 'Real laughs have no substitute'],
      ['📺', 'A 6-episode mini series', 'Finish it before you get bored'],
      ['🍿', 'Movie night with popcorn', 'Popcorn is mandatory, the movie optional'],
      ['🎞️', 'A documentary about your hobby', 'Fun and learning, combo meal'],
    ],
  },
  books: {
    ar: [
      ['📖', 'اقرا 10 صفحات قبل النوم', 'أحسن من 10 ريلز'],
      ['🎧', 'جرب كتاب صوتي وإنت ماشي', 'اقرا برجلك'],
      ['🧠', 'كتاب عن العادات', 'عشان تبطل تأجل... بكرة إن شاء الله'],
    ],
    en: [
      ['📖', 'Read 10 pages before bed', 'Better than 10 reels'],
      ['🎧', 'Audiobook while walking', 'Read with your feet'],
      ['🧠', 'A book about habits', 'To stop procrastinating... tomorrow'],
    ],
  },
  love: {
    ar: [
      ['📞', 'كلّم حد بتحبه من غير سبب', 'المكالمات اللي من غير مصلحة أحلى مكالمات'],
      ['💌', 'ابعت رسالة شكر لصاحبك', 'هيفتكرك مخطوف بس هيفرح'],
      ['🌹', 'مفاجأة صغيرة لحد غالي', 'مش لازم غالية، المهم الفكرة'],
    ],
    en: [
      ['📞', 'Call someone you love, no reason', 'No-agenda calls are the best calls'],
      ['💌', 'Text a friend a thank-you', 'They will think you were hacked, but smile'],
      ['🌹', 'Small surprise for someone dear', 'Cheap is fine, thought is everything'],
    ],
  },
  gifts: {
    ar: [
      ['🕯️', 'شمعة معطرة + كارت مكتوب بإيدك', 'الكارت هو الهدية الحقيقية'],
      ['📸', 'ألبوم صور مطبوع', 'الصور على الموبايل محدش بيشوفها'],
      ['🪴', 'نبتة صغيرة', 'هدية بتعيش... لو افتكروا يسقوها'],
    ],
    en: [
      ['🕯️', 'Scented candle + handwritten card', 'The card is the real gift'],
      ['📸', 'A printed photo album', 'Nobody looks at phone photos'],
      ['🪴', 'A small plant', 'A gift that lives... if they water it'],
    ],
  },
  sleep: {
    ar: [
      ['📴', 'بطّل موبايل قبل النوم بنص ساعة', 'السرير للنوم مش للسكرول'],
      ['🌡️', 'خلي الأوضة باردة وضلمة', 'كهف الراحة'],
      ['⏰', 'نام وصحى في نفس الميعاد', 'جسمك بيحب الروتين حتى لو إنت لأ'],
    ],
    en: [
      ['📴', 'No phone 30 min before bed', 'Bed is for sleeping, not scrolling'],
      ['🌡️', 'Keep the room cool and dark', 'Cave of comfort'],
      ['⏰', 'Same sleep & wake time', 'Your body loves routine even if you do not'],
    ],
  },
  mind: {
    ar: [
      ['🌬️', 'نفس 4-7-8 تلات مرات', 'شهيق 4، احبس 7، زفير 8... وانسى الزحمة'],
      ['📓', 'اكتب 3 حاجات حلوة حصلت', 'دماغك هيدور على الحلو بدل النكد'],
      ['🌳', 'اقعد 10 دقايق في الشمس', 'فيتامين D وصفاء ببلاش'],
    ],
    en: [
      ['🌬️', '4-7-8 breathing, 3 times', 'Inhale 4, hold 7, exhale 8'],
      ['📓', 'Write 3 good things today', 'Train your brain to spot the good'],
      ['🌳', '10 minutes in the sun', 'Free vitamin D and calm'],
    ],
  },
  style: {
    ar: [
      ['👟', 'سنيكرز أبيض مع أي حاجة', 'الجوكر بتاع الدولاب'],
      ['🎨', 'لون واحد جريء والباقي هادي', 'مش كل حاجة فسفوري يا فنان'],
      ['🧥', 'جاكيت أوفر سايز', 'يداري أكلة امبارح'],
    ],
    en: [
      ['👟', 'White sneakers with anything', 'The joker of your closet'],
      ['🎨', 'One bold color, rest neutral', 'Not everything neon, Picasso'],
      ['🧥', 'An oversized jacket', "Hides yesterday's dinner"],
    ],
  },
  travel: {
    ar: [
      ['🏖️', 'ويك إند في الساحل أو العين السخنة', 'البحر بيغسل الهموم'],
      ['🏜️', 'رحلة سيوة أو الفيوم', 'هدوء وسما مليانة نجوم'],
      ['🚂', 'قطر لأسوان', 'رحلة وفيلم في نفس الوقت'],
    ],
    en: [
      ['🏖️', 'A beach weekend', 'The sea washes worries away'],
      ['🏜️', 'Desert trip under the stars', 'Silence and a sky full of stars'],
      ['🚂', 'A long scenic train ride', 'A trip and a movie at once'],
    ],
  },
  skills: {
    ar: [
      ['🗣️', '15 دقيقة لغة جديدة على Duolingo', 'البومة مستنياك ومش هتسامح'],
      ['⌨️', 'اتعلم 5 شورتكاتس', 'تبان هاكر قدام زمايلك'],
      ['🎸', 'أول 3 كوردات جيتار', 'كفاية عشان تغني في أي قعدة'],
    ],
    en: [
      ['🗣️', '15 min of a new language', 'The owl is watching'],
      ['⌨️', 'Learn 5 keyboard shortcuts', 'Look like a hacker'],
      ['🎸', 'First 3 guitar chords', 'Enough for any campfire'],
    ],
  },
  fun: {
    ar: [
      ['🧩', 'حل بازل أو سودوكو', 'رياضة للمخ'],
      ['🎲', 'ليلة بوردجيمز مع الشلة', 'الصداقة الحقيقية بتتختبر في مونوبولي'],
      ['🎤', 'كاريوكي في الأوضة', 'الجيران هيستحملوا'],
    ],
    en: [
      ['🧩', 'Do a puzzle or sudoku', 'Gym for your brain'],
      ['🎲', 'Board game night', 'Friendships are tested in Monopoly'],
      ['🎤', 'Bedroom karaoke', 'The neighbors will survive'],
    ],
  },
};

const JOKES = {
  ar: [
    'واحد بخيل اتجوز... عزم نفسه بس 😂',
    'مرة واحد صاحي بدري... الحمد لله إنه مش إنت 😴',
    'الموبايل وقع من إيدي... حضنته قبل ما أشوف إيدي 😅',
    'قالوله الرياضة بتطوّل العمر... قال طب أنا هقعد كتير ليه؟ 🛋️',
    'مرة واحد حب يعمل دايت... بدأ بإنه بطّل يقف على الميزان ⚖️',
    'واحد كسلان اتسأل: نفسك في إيه؟ قال: نفسي 😪',
  ],
  en: [
    "I told my wifi we need to talk. It disconnected. 📶",
    "I'm on a seafood diet. I see food, I eat it. 🍕",
    "My bed and I are perfect for each other. Alarm clock disagrees. ⏰",
    "Why don't skeletons fight? They don't have the guts. 💀",
    "I started a diet: I stopped standing on the scale. ⚖️",
    "Parallel lines have so much in common. Shame they'll never meet. 📏",
  ],
};

const NUDGES = {
  ar: [
    '💧 اشرب مية يا جمل... قصدي يا جميل',
    '🧍 قوم اتمطع، الكرسي زهق منك',
    '👀 بُص بعيد 20 ثانية، عينيك مش شاشة',
    '😁 ابتسم... حد ممكن يكون معجب بيك دلوقتي',
    '📵 سيب الموبايل دقيقتين، مش هيزعل',
    '🍎 كُل حاجة مفيدة قبل ما تاكل حاجة لذيذة',
    '🫁 خد نفس عميق... كمان واحد... تمام كده',
    '🎵 شغّل أغنية بتحبها وارقص 30 ثانية',
  ],
  en: [
    '💧 Drink water, you beautiful cactus',
    '🧍 Stand up and stretch, the chair needs a break',
    '👀 Look far away for 20 seconds',
    '😁 Smile, someone might be crushing on you right now',
    '📵 Put the phone down for 2 minutes, it will survive',
    '🍎 Eat something healthy before something tasty',
    '🫁 Deep breath... another one... perfect',
    '🎵 Play a song you love and dance for 30 seconds',
  ],
};

const CHALLENGES = {
  ar: ['امشي 5000 خطوة', 'اشرب 8 كوبايات مية', 'ابعت رسالة حلوة لحد', 'اقرا 10 صفحات', 'من غير سكريات النهارده', 'رتّب حاجة واحدة في أوضتك', 'نام قبل 12'],
  en: ['Walk 5,000 steps', 'Drink 8 glasses of water', 'Send someone a kind message', 'Read 10 pages', 'No sugar today', 'Tidy one thing in your room', 'Sleep before midnight'],
};

const TIPS = {
  ar: [
    'عارف؟ أحسن وقت تبدأ فيه كان امبارح... تاني أحسن وقت دلوقتي 💪',
    'لو محتار، دوس على "قرّرلي" وأنا أقرر عنك 🎡',
    'كل ما تحكيلي عن نفسك أكتر، اقتراحاتي بتبقى أحلى 😎',
    'المية مش هتشرب نفسها، يلا كوباية 💧',
    'خد بريك... الإنسان مش لابتوب 🔋',
    'ضيف تنبيه وأنا هزن عليك زي أمك بالظبط 🔔',
  ],
  en: [
    'Best time to start was yesterday. Second best is now 💪',
    'Undecided? Hit "Decide" and I will choose for you 🎡',
    'The more you tell me about you, the better my ideas 😎',
    "Water won't drink itself. One glass, go 💧",
    'Take a break. You are not a laptop 🔋',
    'Add a reminder and I will nag you like a mom 🔔',
  ],
};

const rnd = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const shuffle = <T>(a: T[]) => [...a].sort(() => Math.random() - 0.5);

export const Offline = {
  suggestions(lang: Lang, cat?: string, n = 4): Suggestion[] {
    const cats = cat && BANK[cat] ? [cat] : Object.keys(BANK);
    const rows = cats.length === 1
      ? shuffle(BANK[cats[0]][lang]).slice(0, n)
      : shuffle(cats).slice(0, n).map(c => rnd(BANK[c][lang]));
    return rows.map(([emoji, title, why]) => ({ emoji, title, why }));
  },
  joke: (lang: Lang) => rnd(JOKES[lang]),
  nudge: (lang: Lang) => rnd(NUDGES[lang]),
  challenge: (lang: Lang) => rnd(CHALLENGES[lang]),
  tip: (lang: Lang) => rnd(TIPS[lang]),
  chat(lang: Lang, msg: string, name: string): string {
    const n = name || (lang === 'ar' ? 'يا معلم' : 'buddy');
    const list = this.suggestions(lang, undefined, 2).map(x => `${x.emoji} ${x.title} — ${x.why}`).join('\n');
    return lang === 'ar'
      ? `بص يا ${n}، أنا دلوقتي مش قادر أوصل لعقلي الذكي 🤖 فهرد عليك من دماغي:\n\n${list}\n\nونكتة على البيعة: ${this.joke(lang)}`
      : `Listen ${n}, I can't reach my AI brain right now 🤖 so here's something from my own head:\n\n${list}\n\nBonus joke: ${this.joke(lang)}`;
  },
  verdict(lang: Lang, choice: string): string {
    const ar = [`${choice}! وده مش رأيي، ده قدرك 😎`, `العجلة قالت ${choice}، والعجلة مبتكدبش 🎡`, `${choice} طبعاً، إنت كنت عارف من الأول 😏`];
    const en = [`${choice}! Not my opinion, it's destiny 😎`, `The wheel says ${choice}. The wheel never lies 🎡`, `${choice}, obviously. You knew it all along 😏`];
    return rnd(lang === 'ar' ? ar : en);
  },
};

// ---------------- v3 offline extras ----------------
const ROASTS = {
  ar: [
    'إنت الشخص اللي بيحط منبه 7 الصبح... و7:05... و7:10... وبيصحى 9 ⏰😂',
    'خطتك للدايت بتبدأ كل يوم سبت من 2019 🥲🍕',
    'تاريخ البحث عندك: "إزاي أبقى منتج" وبعدها 3 ساعات تيك توك 📱',
    'إنت بتفتح التلاجة كل 10 دقايق كأنها هتطلعلك حاجة جديدة 🧊',
    'محفظتك بتعيط كل ما بتعدّي على كافيه ☕💸',
    'بتقول "خمس دقايق وأقوم" بنفس ثقة اللي بيقول "هبدأ من بكرة" 😴',
  ],
  en: [
    'You set 7:00, 7:05, 7:10 alarms… and wake up at 9 ⏰😂',
    'Your diet has been starting "next Monday" since 2019 🥲🍕',
    'Search history: "how to be productive" followed by 3 hours of TikTok 📱',
    'You open the fridge every 10 minutes like it restocks itself 🧊',
    'Your wallet cries every time you pass a café ☕💸',
    'You say "5 more minutes" with the confidence of "I start tomorrow" 😴',
  ],
};

export const OfflineExtra = {
  roast(lang: Lang, name: string): string {
    const r = ROASTS[lang][Math.floor(Math.random() * ROASTS[lang].length)];
    return (name ? `${name}... ` : '') + r;
  },
  plan(lang: Lang, energy: string): { time: string; emoji: string; title: string; tip: string }[] {
    const low = energy === 'low';
    return lang === 'ar'
      ? [
          { time: '09:00', emoji: '☕', title: 'فطار وكوباية مية', tip: 'الأول مية، بعدين القهوة 💧' },
          { time: '10:00', emoji: '🎯', title: low ? 'مهمة واحدة صغيرة' : 'أهم مهمة النهارده', tip: '25 دقيقة تركيز من غير موبايل' },
          { time: '14:00', emoji: '🍽️', title: 'غدا محترم', tip: 'خضار + بروتين، والحلو بعدين 😏' },
          { time: '17:00', emoji: '🚶', title: 'تمشية 20 دقيقة', tip: 'شمس + هوا = دماغ رايقة' },
          { time: '21:00', emoji: '📵', title: 'وقت لنفسك', tip: 'كتاب، مسلسل، أو كلّم حد بتحبه' },
        ]
      : [
          { time: '09:00', emoji: '☕', title: 'Breakfast + water', tip: 'Water first, then coffee 💧' },
          { time: '10:00', emoji: '🎯', title: low ? 'One tiny task' : 'Most important task', tip: '25 min focus, no phone' },
          { time: '14:00', emoji: '🍽️', title: 'A proper lunch', tip: 'Veggies + protein, dessert later 😏' },
          { time: '17:00', emoji: '🚶', title: '20-min walk', tip: 'Sun + air = clear head' },
          { time: '21:00', emoji: '📵', title: 'Me time', tip: 'Book, show, or call someone you love' },
        ];
  },
  moodComment(lang: Lang, avg: number): string {
    if (lang === 'ar') {
      if (avg >= 5.5) return 'مودك عالي الشهر ده 🔥 مين اللي مفرّحك كده؟ 😏';
      if (avg >= 4) return 'مودك متوسط وثابت 👌 شوية خروجات وهيبقى فُل الفُل';
      return 'الفترة دي تقيلة شوية 🤗 خد بالك من نومك وكلّم حد بتحبه — وأنا معاك';
    }
    if (avg >= 5.5) return 'Your mood is on fire this month 🔥 who\'s making you this happy? 😏';
    if (avg >= 4) return 'Steady, decent mood 👌 a few outings and you\'re golden';
    return 'Heavy days lately 🤗 sleep well, talk to someone you love — I\'m here';
  },
};
