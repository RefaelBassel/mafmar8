# Gemara Study App — Full Rebuild Instructions for Claude Code

## Project Overview

Build a **Gemara (Talmud) study web application** for 8th-grade religious school students preparing for the מפמ"ר exam (national Talmud exam, May 26). The app is an **RPG-style learning platform** where students progress through lessons, take quizzes, fight boss battles, play mini-games, and compete with classmates.

**Current state:** A working single-file HTML app deployed at `mafmar2026.pages.dev` with a Cloudflare Workers KV backend. The app works but is unstable due to the single-file architecture and KV storage limitations.

**Goal:** Rebuild as a proper full-stack web application using **Next.js + Turso (SQLite edge database) + Vercel**.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | **Next.js 14+ (App Router)** |
| Database | **Turso** (libSQL, SQLite-compatible edge DB) |
| ORM | **Drizzle ORM** (lightweight, works great with Turso) |
| Auth | Simple class-code + name login (no OAuth needed) |
| Hosting | **Vercel** |
| Language | TypeScript |
| Styling | Tailwind CSS |
| UI direction | RTL (Hebrew) |

---

## Database Schema (Turso/SQLite)

```sql
-- Classes
CREATE TABLE classes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE NOT NULL,          -- e.g. "8a", "mora123"
  teacher_password TEXT NOT NULL,      -- default: "mora2026"
  created_at TEXT DEFAULT (datetime('now'))
);

-- Students
CREATE TABLE students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  class_id INTEGER NOT NULL REFERENCES classes(id),
  name TEXT NOT NULL,
  character TEXT,                      -- 'scholar_m' | 'scholar_f' | 'lion' | 'fox'
  points INTEGER DEFAULT 0,
  streak INTEGER DEFAULT 0,
  best_arena_score INTEGER DEFAULT 0,
  last_active TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE(class_id, name)
);

-- Lesson progress per student
CREATE TABLE lesson_progress (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES students(id),
  lesson_id INTEGER NOT NULL,         -- 1-8
  progress INTEGER DEFAULT 0,         -- 0-100 percentage
  quiz_best INTEGER DEFAULT 0,        -- best quiz score percentage
  quiz_attempts INTEGER DEFAULT 0,
  battle_done INTEGER DEFAULT 0,      -- boolean: 0 or 1
  mini_game_done INTEGER DEFAULT 0,   -- boolean: 0 or 1
  is_expert INTEGER DEFAULT 0,        -- 0 = regular world, 1 = expert world
  UNIQUE(student_id, lesson_id, is_expert)
);

-- Achievements
CREATE TABLE achievements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES students(id),
  achievement_key TEXT NOT NULL,
  earned_at TEXT DEFAULT (datetime('now')),
  UNIQUE(student_id, achievement_key)
);

-- Arena scores (Speed Arena history)
CREATE TABLE arena_scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES students(id),
  score INTEGER NOT NULL,
  time_seconds INTEGER,
  played_at TEXT DEFAULT (datetime('now'))
);
```

### Important merge logic (carry over from current app)
When saving progress, **NEVER allow regression**. Always use server-side logic:
- Points: `MAX(existing, incoming)`
- Streak: `MAX(existing, incoming)`
- Lesson progress: `MAX(existing, incoming)` per lesson
- Quiz results: `MAX(existing, incoming)` per lesson
- Battles done: once `true`, always `true` (OR logic)
- Mini-games done: once `true`, always `true` (OR logic)
- Achievements: union (never remove)

---

## App Structure (Next.js App Router)

```
/app
  /page.tsx                    -- Login screen
  /select-character/page.tsx   -- Character selection (after first login)
  /map/page.tsx                -- Adventure map (main screen)
  /lesson/[id]/page.tsx        -- Lesson screen with tabs
  /battle/[id]/page.tsx        -- Boss battle screen
  /minigame/[id]/page.tsx      -- Mini-game screen
  /expert/page.tsx             -- Expert world map (same structure, harder questions)
  /arena/page.tsx              -- Speed Arena
  /exam/page.tsx               -- Exam Simulation
  /teacher/page.tsx            -- Teacher dashboard
  /api/
    /auth/login/route.ts       -- Student login
    /auth/teacher/route.ts     -- Teacher login
    /student/route.ts          -- GET student data, POST save progress
    /class/route.ts            -- GET class roster for teacher
    /class/student/route.ts    -- POST add student, DELETE remove student
    /arena/route.ts            -- POST save arena score, GET leaderboard
/components/
  /TopBar.tsx
  /AdventureMap.tsx
  /BattleScreen.tsx
  /MiniGame.tsx (Runner | Snake | CoinsCatch)
  /Quiz.tsx
  /Flashcards.tsx
  /MatchGame.tsx
  /Confetti.tsx
  /TeacherDashboard.tsx
/lib/
  /db.ts                       -- Turso client setup
  /schema.ts                   -- Drizzle schema
  /questions.ts                -- All question banks
  /content.ts                  -- All educational content data
  /game-logic.ts               -- Unlock rules, level calculations, merge logic
```

---

## Complete Educational Content (Hebrew)

### Characters
```typescript
const CHARACTERS = [
  { id: 'scholar_m', emoji: '🧑‍🎓', name: 'חכם צעיר', desc: 'חריף ומהיר' },
  { id: 'scholar_f', emoji: '👩‍🎓', name: 'חכמה צעירה', desc: 'חכמה ונבונה' },
  { id: 'lion', emoji: '🦁', name: 'אריה', desc: 'אמיץ וחזק' },
  { id: 'fox', emoji: '🦊', name: 'שועל', desc: 'ערמומי ופיקח' },
];
```

### 8 Guardians (Boss enemies)
```typescript
const GUARDIANS = [
  { id: 1, emoji: '🐉', name: 'דרקון המונחים', taunt: 'אני שומר על מונחי הדיון! האם תצליח לעבור?', hp: 50 },
  { id: 2, emoji: '🦅', name: 'עוף החול התלמודי', taunt: 'רק מי שמכיר את כל המונחים יעבור!', hp: 50 },
  { id: 3, emoji: '🗿', name: 'שומר הסדרים', taunt: 'סדר הוא הבסיס! בוא נראה אם אתה מכיר!', hp: 50 },
  { id: 4, emoji: '👻', name: 'צל כתב רש"י', taunt: 'האם תצליח לפענח את הכתב העתיק?', hp: 50 },
  { id: 5, emoji: '🌊', name: 'גלי הפיסוק', taunt: 'בלי פיסוק - הכל מתערבב! נראה אם תשרוד!', hp: 50 },
  { id: 6, emoji: '🧙‍♂️', name: 'קוסם המד"ט', taunt: 'מקרה, דין וטעם - שלושה שאתה חייב להכיר!', hp: 50 },
  { id: 7, emoji: '⚔️', name: 'אביר הגמרא', taunt: 'קרב אמיתי! כל הנושאים ביחד!', hp: 60 },
  { id: 8, emoji: '👑', name: 'מלך המפמ"ר', taunt: 'הקרב הסופי! האם אתה מוכן למבחן?', hp: 70 },
];
```

### 8 Lessons
```typescript
const LESSONS = [
  { id: 1, title: 'מונחי דיון - חלק א׳', subtitle: '17 מונחים ראשונים', icon: '📜' },
  { id: 2, title: 'מונחי דיון - חלק ב׳', subtitle: '17 מונחים נוספים', icon: '📜' },
  { id: 3, title: 'ששת סדרי המשנה', subtitle: 'סדרים, נושאים ומסכתות', icon: '📚' },
  { id: 4, title: 'כתב רש"י', subtitle: 'קריאה ופענוח אותיות', icon: '✒️' },
  { id: 5, title: 'כללי פיסוק הגמרא', subtitle: 'שלושה כללי אצבע', icon: '✍️' },
  { id: 6, title: 'מד"ט: מקרה, דין וטעם', subtitle: 'זיהוי מבנה הלכתי', icon: '🔍' },
  { id: 7, title: 'תרגול משולב', subtitle: 'כל הנושאים ביחד', icon: '⚔️' },
  { id: 8, title: 'מבחן מסכם', subtitle: 'סימולציית מבחן מפמ"ר', icon: '🏆' },
];
```

### Discussion Terms (34 terms total — split into Lesson 1 and Lesson 2)

**Lesson 1 — first 17 terms:**
```typescript
const DISCUSSION_TERMS = [
  { term: 'ת"ש (תא שמע)', meaning: 'פתיחה להבאת מקור מוסמך (משנה/ברייתא) להוכחה או לתשובה.' },
  { term: 'ש"מ (שמע מינה)', meaning: '"למד מכך". ניסיון להסיק מסקנה מהמקור שצוטט, או קביעה שההוכחה התקבלה.' },
  { term: 'תנו רבנן', meaning: 'פתיחה להבאת ברייתא.' },
  { term: 'קשיא', meaning: 'קושיה או סתירה שהוצגה נותרה ללא פתרון.' },
  { term: 'איתמר', meaning: 'פתיחה להבאת מימרא (מאמר) של אמורא.' },
  { term: 'תניא כוותיה', meaning: 'הבאת ברייתא כדי לסייע ולתמוך בדברי אמורא שנאמרו קודם.' },
  { term: 'שנאמר', meaning: 'הבאת ראיה מפסוק, בדרך כלל כחלק ממקור תנאי.' },
  { term: 'דתניא', meaning: 'הבאת ברייתא כתשובה או כסיוע להוכחת טיעון.' },
  { term: 'אי בעית אימא', meaning: '"אם תרצה, אמור". פתיחה להצגת תשובה או הסבר נוסף.' },
  { term: 'אמר קרא', meaning: 'הבאת פסוק כמקור או כטעם להלכה.' },
  { term: 'והלכתא', meaning: 'פתיחה לפסיקת ההלכה בסוגיה.' },
  { term: 'היכי דמי', meaning: '"כיצד דומה?" שאלה המבררת מהו המקרה המדויק שבו עוסק המקור.' },
  { term: 'ממאי? דילמא...שאני!', meaning: 'ממאי [מדוע זו ראיה]? דילמא [אולי] ... שאני [שונה, כלומר מדובר במקרה שונה וייחודי]' },
  { term: 'תיקו', meaning: '"תעמוד". כאשר הגמרא אינה מצליחה לפתור בעיה, היא נשארת ללא הכרעה.' },
  { term: 'הכא במאי עסקינן', meaning: '"כאן במה אנו עוסקים?". העמדת המקור במקרה ספציפי (אוקימתא) כדי ליישב קושיה.' },
  { term: 'מנין / מנא הני מילי', meaning: 'שאלה מה המקור בתורה לדין מסוים.' },
  { term: 'תיובתא', meaning: '"תשובה ניצחת". קביעה שדברי אמורא נדחו לחלוטין מפני מקור תנאי הסותר אותם.' },
];
```

**Lesson 2 — next 17 terms:**
```typescript
const DISCUSSION_TERMS_2 = [
  { term: 'מאי טעמא', meaning: '"מה הטעם?". שאלה על הסיבה או ההיגיון שמאחורי דין מסוים.' },
  { term: 'איכא דאמרי', meaning: '"יש אומרים". פתיחה להבאת גרסה שונה של מהלך הסוגיה או של מימרא.' },
  { term: 'והא תנן', meaning: '"והרי שנינו במשנה". פתיחה להצגת קושיה על דברי אמורא מתוך משנה.' },
  { term: 'מאי נפקא מינה', meaning: '"מה יוצא מזה?". שאלה על ההשלכה המעשית של דיון שנראה תיאורטי.' },
  { term: 'ורמינהו', meaning: '"והטל ביניהם סתירה". פתיחה להצגת סתירה בין שני מקורות שווים במעמדם (לרוב שתי ברייתות).' },
  { term: 'לא קשיא הא... הא...', meaning: 'פתיחה לתירוץ המיישב סתירה על ידי העמדת כל מקור במקרה אחר או בדעה אחרת.' },
  { term: 'אל תקרי... אלא...', meaning: 'אל תקרא כך... אלא כך (דרשה המשנה את ניקוד או קריאת המילה).' },
  { term: 'תלמוד לומר (ת"ל)', meaning: 'פתיחה להבאת פסוק המוכיח דין מסוים.' },
  { term: 'הני מילי', meaning: '"דברים אלו אמורים...". צמצום הדין למקרה מסוים, לעיתים כדי ליישב קושיה.' },
  { term: 'אדרבא', meaning: '"להפך". דחיית טענה בטענה שההפך הוא הנכון או הסביר יותר.' },
  { term: 'והתניא', meaning: 'פתיחה להבאת ברייתא, בדרך כלל כדי להקשות.' },
  { term: 'זאת אומרת', meaning: 'פתיחה להסקת מסקנה הלכתית מדברי חכמים קודמים.' },
  { term: 'פשיטא', meaning: '"פשוט". שאלה רטורית מדוע היה צריך לציין דין המובן מאליו.' },
  { term: 'אמר מר', meaning: '"אמר האדון (התנא)". ציטוט מתוך משנה או ברייתא שהובאה קודם, לצורך דיון ממוקד בה.' },
  { term: 'צריכי', meaning: 'תשובה המסבירה מדוע היה צורך לכתוב הלכה בשני מקרים דומים או ללמוד אותה משני פסוקים.' },
  { term: 'הוה אמינא', meaning: '"הייתי אומר". הצגת מחשבה מוטעית שהיינו עלולים לחשוב, כדי להסביר מדוע היה צורך לדייק את הדין.' },
  { term: 'איתיביה', meaning: 'פתיחה לקושיה שאמורא מקשה על חברו ממקור תנאי (משנה/ברייתא).' },
];
```

### Six Orders of the Mishnah (Lesson 3)
```typescript
const SEDARIM = [
  { name: 'זרעים', topic: 'דיני ברכות ומצוות התלויות בארץ', masekhtot: ['ברכות', 'פאה', 'שביעית', 'חלה', 'ביכורים'] },
  { name: 'מועד', topic: 'דיני שבת ומועדים', masekhtot: ['שבת', 'פסחים', 'ראש השנה', 'יומא', 'ביצה', 'סוכה', 'תענית', 'מגילה'] },
  { name: 'נשים', topic: 'דיני נישואין וגירושין', masekhtot: ['כתובות', 'סוטה', 'קידושין'] },
  { name: 'נזיקין', topic: 'דיני בין אדם לחברו', masekhtot: ['בבא קמא', 'בבא מציעא', 'בבא בתרא', 'סנהדרין', 'מכות', 'אבות'] },
  { name: 'קדשים', topic: 'דיני קורבנות ובית המקדש', masekhtot: ['מידות'] },
  { name: 'טהרות', topic: 'דיני טומאה וטהרה', masekhtot: ['כלים'] },
];
```

### Rashi Script Words (Lesson 4)
```typescript
const RASHI_WORDS = [
  { rashi: 'דכוי ליה לאכנעינהו', print: 'דכוי ליה לאכנעינהו' },
  { rashi: 'וחייב בעל הכותל', print: 'וחייב בעל הכותל' },
  { rashi: 'ענייי עירך קודמין', print: 'עניי עירך קודמין' },
  { rashi: 'כל בכור בניך תפדה', print: 'כל בכור בניך תפדה' },
  { rashi: 'ולא יראו פני ריקם', print: 'ולא יראו פני ריקם' },
  { rashi: 'שמע מינה', print: 'שמע מינה' },
  { rashi: 'תנו רבנן', print: 'תנו רבנן' },
  { rashi: 'אמר רבי יוחנן', print: 'אמר רבי יוחנן' },
];
// NOTE: The Rashi font used is 'Noto Rashi Hebrew' from Google Fonts.
// In quiz, show the text in Rashi font and ask student to identify the print version.
```

### Punctuation Rules (Lesson 5)
```typescript
const PUNCTUATION_RULES = [
  { name: 'כלל "אומר"', desc: 'המילה אָמַר היא סימן שדובר חדש מתחיל לדבר. לפני "אמר..." נשים נקודה או פסיק, ואחרי שם הדובר נשים נקודתיים.' },
  { name: 'כלל "מעבר שפה"', desc: 'כשהשפה מתחלפת מעברית (שפת התנאים) לארמית (שפת האמוראים) או להפך, נשים נקודה.' },
  { name: 'כלל "מונחי דיון"', desc: 'מונח דיון פותח רעיון חדש. לפניו נשים סימן פיסוק מתאים (נקודה, פסיק או סימן שאלה).' },
];
```

---

## Quiz Question Banks

### Lesson 1 & 2: Term Quizzes (auto-generated)
For each term, generate a question: `מה משמעות המונח "${term}"?` with 4 options (correct meaning + 3 random other term meanings). 8 questions per quiz.

### Lesson 3: Mishnah Orders Quiz (auto-generated)
Two types:
1. `לאיזה סדר שייכת מסכת ${masekhet}?` — 4 options from seder names
2. `במה עוסק סדר ${seder}?` — 4 options from seder topics

### Lesson 4: Rashi Quiz (auto-generated)
Show text in Rashi font, ask: which is the correct print version? 4 options.

### Lesson 5: Punctuation Quiz (hardcoded)
```typescript
const PUNCTUATION_QUIZ = [
  { question: 'לפי כלל "אומר", כשכתוב "אמר רבי אלעזר", היכן נשים נקודתיים?', options: ['אחרי "רבי אלעזר"', 'לפני "אמר"', 'אחרי "אמר"', 'לפני "רבי"'], correct: 0, explain: 'אחרי שם הדובר נשים נקודתיים' },
  { question: 'לפי כלל "מעבר שפה", מתי נשים נקודה?', options: ['כשיש מעבר מעברית לארמית או להפך', 'בסוף כל משפט', 'אחרי כל מונח דיון', 'רק בסוף פסקה'], correct: 0, explain: 'כשהשפה מתחלפת' },
  { question: 'באיזו שפה כתובה הברייתא?', options: ['עברית', 'ארמית', 'ערבית', 'יוונית'], correct: 0, explain: 'הברייתא כתובה בעברית - שפת התנאים' },
  { question: 'באיזו שפה כתוב דיון האמוראים?', options: ['ארמית', 'עברית', 'שילוב שווה', 'לטינית'], correct: 0, explain: 'דיון האמוראים כתוב בארמית' },
  { question: '"מנא הני מילי" - איזה סימן פיסוק נשים אחריו?', options: ['סימן שאלה', 'נקודה', 'פסיק', 'סוגריים'], correct: 0, explain: '"מנא הני מילי" = מניין? זו שאלה' },
  { question: 'מונח דיון בדרך כלל:', options: ['פותח רעיון חדש', 'סוגר רעיון ישן', 'לא משפיע על פיסוק', 'מופיע רק בסוף'], correct: 0, explain: 'מונח דיון פותח רעיון חדש ולפניו נשים סימן פיסוק' },
];
```

### Lesson 6: MDT (מקרה, דין וטעם) Quiz (hardcoded)
```typescript
const MDT_QUIZ = [
  { question: 'מהו מד"ט?', options: ['מקרה, דין וטעם', 'מונח, דיון ותשובה', 'מסכת, דף וטור', 'מעשה, דרשה וטקסט'], correct: 0, explain: 'מד"ט = מקרה, דין וטעם' },
  { question: '"המצניע קוצותיו... ונפל לרה"ר והזיקו - חייב המצניע". מהו הדין?', options: ['חייב המצניע', 'קוצותיו וזכוכיותיו', 'כותל של חבירו', 'ונפל לרה"ר'], correct: 0, explain: 'הדין הוא ההכרעה: חייב המצניע' },
  { question: 'מהו ה"טעם" בגמרא?', options: ['הנימוק מדוע נפסק הדין כך', 'שם החכם', 'המסכת', 'סוג הנזק'], correct: 0, explain: 'הטעם = ההסבר, הנימוק, הסיבה' },
  { question: 'מילות מפתח לזיהוי "דין":', options: ['חייב, פטור, מותר, אסור', 'אמר רבי, תנו רבנן', 'שנאמר, דכתיב', 'כיצד, מתי'], correct: 0, explain: 'מילות דין מביעות הכרעה הלכתית' },
  { question: '"פודה את בנו ואח"כ עולה לרגל" - מהו המקרה?', options: ['אדם מתלבט בין פדיון הבן לעלייה לרגל', 'פודה את בנו ואח"כ עולה', 'שזו מצווה עוברת', 'כל בכור בניך תפדה'], correct: 0, explain: 'המקרה הוא התיאור העובדתי' },
  { question: 'כשהגמרא מביאה פסוק אחרי הדין, מה תפקידו?', options: ['הפסוק משמש כטעם לדין', 'הפסוק הוא המקרה', 'הפסוק הוא הדין', 'לא קשור'], correct: 0, explain: 'פסוק משמש כטעם - נימוק' },
];
```

### Lesson 7: Mixed Practice
Combine random questions from all lessons: 3 from terms, 2 from Mishnah orders, 2 from punctuation, 3 from MDT = 10 questions.

### Lesson 8: Final Exam Simulation
Combine: 4 from terms, 3 from Mishnah, 2 from Rashi, 2 from punctuation, 3 from MDT = 14 questions.

---

## Expert World (Harder Questions)

The Expert World is a second track that unlocks after completing all 8 regular lessons. It uses the SAME 8 lesson structure but with significantly harder questions. The expert world has its own separate progress tracking (`is_expert = 1` in the DB).

### Expert Guardians
```typescript
const EXPERT_GUARDIANS = [
  { id: 1, emoji: '🔥', name: 'להבת המונחים', hp: 60 },
  { id: 2, emoji: '⚡', name: 'סערת הארמית', hp: 60 },
  { id: 3, emoji: '🌪️', name: 'סופת הסדרים', hp: 65 },
  { id: 4, emoji: '🌑', name: 'צל רש"י האפל', hp: 65 },
  { id: 5, emoji: '💀', name: 'שלד הפיסוק', hp: 70 },
  { id: 6, emoji: '🐲', name: 'תנין המד"ט', hp: 70 },
  { id: 7, emoji: '👹', name: 'שד הגמרא', hp: 75 },
  { id: 8, emoji: '🏴‍☠️', name: 'שודד המפמ"ר', hp: 80 },
];
```

### Expert Questions (examples per topic — generate 8 per lesson)
Expert questions test deeper understanding: instead of "what does this term mean?", ask "in which scenario would you use this term?" or present a Gemara snippet and ask to identify the term used.

**Generate expert questions** following this pattern for each lesson:
- **Lessons 1-2 (Terms):** "באיזה מצב תשתמש במונח X?" / "מה ההבדל בין X ל-Y?" / "קטע גמרא — זהה את המונח"
- **Lesson 3 (Mishnah):** "איזו מסכת עוסקת ב...?" / "מה המשותף בין מסכתות X ו-Y?"
- **Lesson 4 (Rashi):** Longer passages in Rashi script, harder identification
- **Lesson 5 (Punctuation):** Full Gemara sentences to punctuate
- **Lesson 6 (MDT):** Identify all 3 components in a real passage
- **Lessons 7-8:** Comprehensive mix at higher difficulty

---

## Speed Arena

A timed quiz mode accessible from the main map. Students race through 20 random questions from all topics. Scoring:
- Base: 10 points per correct answer
- Speed bonus: up to 5 extra points per question (decreases as time passes: `max(0, 5 - secondsTaken)`)
- Final score = sum of all question scores
- Leaderboard per class

UI: Show timer, current score, question counter. At the end show score + class ranking.

---

## Exam Simulation Mode

A special mode that presents **Gemara text passages** and asks **open-ended questions** (not multiple choice). Students type their answers and self-check against a model answer.

### 4 Exam Passages with Questions

```typescript
const EXAM_PASSAGES = [
  {
    id: 1,
    title: 'סוגיית בור ברשות הרבים',
    text: 'תנו רבנן: החופר בור ברשות הרבים ונפל לתוכו שור או חמור ומת – חייב. אמר רבי יוחנן: מאי טעמא? אמר קרא "כי יפתח איש בור" – פתיחה בלבד משמע, ואפילו לא כרהו אלא פתחו.',
    questions: [
      { q: 'זהו את המקרה בקטע.', model: 'המקרה: אדם חפר בור ברשות הרבים ונפל לתוכו שור או חמור ומת.' },
      { q: 'מהו הדין שנפסק?', model: 'הדין: חייב (החופר חייב לשלם על הנזק).' },
      { q: 'מהו הטעם שמביא רבי יוחנן?', model: 'הטעם: הפסוק "כי יפתח איש בור" — פתיחה בלבד משמע, כלומר גם מי שרק פתח בור קיים (לא רק מי שכרה) — חייב.' },
      { q: 'זהו מונח דיון אחד בקטע והסבירו את תפקידו.', model: '"תנו רבנן" — מונח המציין פתיחה להבאת ברייתא. "מאי טעמא" — שאלה על הסיבה. "אמר קרא" — הבאת פסוק כראיה.' },
    ]
  },
  {
    id: 2,
    title: 'סוגיית פדיון הבן ועלייה לרגל',
    text: 'איתמר: מי שיש לפניו פדיון הבן ועלייה לרגל — פודה את בנו ואחר כך עולה לרגל. מאי טעמא? שזו מצווה עוברת וזו מצווה שאינה עוברת. שנאמר "כל בכור בניך תפדה ולא יראו פני ריקם".',
    questions: [
      { q: 'מהו המקרה המתואר?', model: 'אדם שצריך גם לפדות את בנו (פדיון הבן) וגם לעלות לרגל, ומתלבט מה לעשות קודם.' },
      { q: 'מהו הדין?', model: 'פודה את בנו ואחר כך עולה לרגל.' },
      { q: 'מהו הטעם?', model: 'פדיון הבן הוא מצווה עוברת (יש לה זמן מוגבל), ואילו עלייה לרגל היא מצווה שאינה עוברת.' },
      { q: 'זהו את מונחי הדיון בקטע.', model: '"איתמר" — פתיחה להבאת מימרא של אמורא. "מאי טעמא" — שאלה על הסיבה. "שנאמר" — הבאת פסוק כראיה.' },
    ]
  },
  {
    id: 3,
    title: 'סוגיית המצניע',
    text: 'ת"ש: המצניע את הקוץ ואת הזכוכית בכותל של חבירו, ובא בעל הכותל וסתר את כותלו ונפלו לרשות הרבים והזיקו — חייב המצניע. הכא במאי עסקינן? בכותל רעוע.',
    questions: [
      { q: 'מהו המקרה?', model: 'אדם הצניע קוצים וזכוכיות בתוך כותל של חברו. בעל הכותל סתר (הרס) את הכותל, הקוצים נפלו לרשות הרבים והזיקו אנשים.' },
      { q: 'מהו הדין?', model: 'חייב המצניע — מי שהצניע את הקוצים חייב לשלם על הנזק.' },
      { q: 'כיצד הגמרא מיישבת את המקרה?', model: 'הגמרא מעמידה במקרה של כותל רעוע — כלומר היה צפוי שהכותל ייפול, ולכן המצניע היה צריך לצפות שהקוצים ייפלו.' },
      { q: 'זהו את מונחי הדיון.', model: '"ת"ש" (תא שמע) — פתיחה להבאת מקור כהוכחה. "הכא במאי עסקינן" — העמדת המקור במקרה ספציפי (אוקימתא).' },
    ]
  },
  {
    id: 4,
    title: 'דיון בגדר חיוב בור',
    text: 'והא תנן: לא כרה ולא חפר אלא פתח בלבד — חייב. ורמינהו: החופר בור תשעה ובא אחר והשלימו לעשרה — האחרון חייב! לא קשיא: הא — דאשכחיה פחות מעשרה, הא — דאשכחיה עשרה.',
    questions: [
      { q: 'מה הסתירה שהגמרא מציגה?', model: 'ממקור אחד משמע שגם מי שרק פתח בור חייב, וממקור שני משמע שדווקא האחרון שהשלים את העומק חייב.' },
      { q: 'כיצד הגמרא מיישבת את הסתירה?', model: 'כל מקור מדבר על מקרה אחר: כשמצא את הבור פחות מעשרה טפחים — האחרון חייב (כי הוא השלים לשיעור מזיק), וכשמצא עשרה — הראשון חייב.' },
      { q: 'זהו שלושה מונחי דיון בקטע.', model: '"והא תנן" — קושיה ממשנה. "ורמינהו" — הצגת סתירה בין שני מקורות. "לא קשיא הא... הא..." — תירוץ המחלק בין מקרים.' },
    ]
  },
];
```

**UI for Exam Simulation:**
1. Show the Gemara passage in a styled "parchment" box
2. Below it, show questions one at a time
3. Student types answer in a textarea
4. After submitting, show the model answer side-by-side
5. Student self-rates: "הצלחתי" / "בערך" / "לא הצלחתי"
6. At the end, show summary

---

## Game Mechanics

### Progression Flow
1. Student logs in with name + class code
2. Chooses character (one-time)
3. Sees adventure map with 8 stations
4. Each station: Learn → Practice → Quiz → Boss Battle → Mini-Game → Next station unlocked
5. Station unlock rule: `battle_done[prev] == true && mini_game_done[prev] == true`
6. Station 1 is always unlocked
7. Quiz threshold for battle: score >= 50%
8. Station 8 has no mini-game (final boss only)

### Points System
- Correct quiz answer: +15 points
- Correct battle answer: +15 points
- Win battle: +100 points
- Win mini-game: +75 points
- Match game pair: +10 points
- Complete match game: +30 bonus
- Arena: score-based

### Level System
```typescript
function getLevel(points: number) {
  if (points >= 2000) return { n: 5, title: 'גאון' };
  if (points >= 1200) return { n: 4, title: 'חכם' };
  if (points >= 600)  return { n: 3, title: 'תלמיד מתקדם' };
  if (points >= 200)  return { n: 2, title: 'תלמיד' };
  return { n: 1, title: 'מתחיל' };
}
```

### Star Rating
```typescript
function getStars(quizPercent: number) {
  if (quizPercent >= 90) return 3;
  if (quizPercent >= 70) return 2;
  if (quizPercent >= 50) return 1;
  return 0;
}
```

### Boss Battle Mechanics
- Player HP: 100, Guardian HP: varies (50-80)
- 10 questions per battle (drawn from that lesson's question bank)
- Correct answer: guardian takes 10 damage, player attacks
- Wrong answer: player takes 25 damage, guardian attacks
- Win condition: guardian HP reaches 0
- Lose condition: player HP reaches 0 or all questions answered with guardian still alive
- Animations: attack left/right, shake on hit, victory dance, defeat grayscale

### Mini-Games (3 types, rotating by lesson)
- **Lesson 1, 4, 7:** Runner (obstacle jumping game)
- **Lesson 2, 5:** Snake (collect stars, reach length 12)
- **Lesson 3, 6:** Coins Catch (catch stars, avoid skulls, collect 15)
- All games use HTML5 Canvas
- Mobile support: touch controls for all games
- Station 8 has NO mini-game

---

## Teacher Dashboard

### Access
- Login with class code + password (default: `mora2026`)
- Can also use class code as password

### Features
1. **Class overview:** total students, average points, average progress
2. **Student table:** name, character, points, progress bar, battles won (X/8), last active date
3. **Per-station breakdown:** how many students defeated each guardian
4. **Add student manually** (creates empty student record)
5. **Remove student** (with confirmation dialog)
6. Auto-refreshes data from database

---

## UI/UX Requirements

### Design
- RTL layout (Hebrew)
- Dark fantasy RPG theme: dark backgrounds (#1a1a2e, #302b63), gold accents (#d4a843), parchment colors (#f5e6c8)
- Fonts: 'Heebo' (main), 'Frank Ruhl Libre' (titles), 'Noto Rashi Hebrew' (Rashi script display)
- All from Google Fonts
- Responsive: works on both desktop and mobile
- Animations: fadeIn, pulse, glow, bounce, confetti for victories
- Star background with twinkling effect

### Lesson Screen Tabs (varies by lesson)
- Lessons 1-2: Learn | Flashcards | Match | Quiz
- Lesson 3: Learn | Match | Quiz
- Lesson 4: Learn | Practice (flashcards) | Quiz
- Lessons 5-6: Learn | Quiz
- Lessons 7-8: Quiz only (mixed/final)

### Map Screen
- Vertical path with stations connected by lines
- Character emoji walks along the path to show progress
- Each station shows: icon, title, subtitle, star rating, status badge
- Status: locked (🔒), current (gold glow), battle ready (red pulse), completed (✅)

---

## Setup Instructions

### 1. Create Next.js project
```bash
npx create-next-app@latest gemara-app --typescript --tailwind --app --src-dir
cd gemara-app
```

### 2. Install dependencies
```bash
npm install @libsql/client drizzle-orm
npm install -D drizzle-kit
```

### 3. Create Turso database
```bash
# Install Turso CLI if not installed
curl -sSfL https://get.tur.so/install.sh | bash

# Create database
turso db create gemara-study

# Get connection URL and token
turso db show gemara-study --url
turso db tokens create gemara-study
```

### 4. Environment variables (.env.local)
```
TURSO_DATABASE_URL=libsql://your-db-name-your-org.turso.io
TURSO_AUTH_TOKEN=your-token-here
```

### 5. Deploy to Vercel
```bash
vercel --prod
```
Set environment variables in Vercel dashboard.

---

## Critical Implementation Notes

1. **All text content is in Hebrew (RTL).** The entire app UI must be right-to-left.

2. **Never allow data regression.** When saving student progress, always compare with existing DB values and keep the MAX. This prevents bugs where a stale client overwrites newer progress.

3. **The app is for 8th-grade girls** in a religious school. Keep content appropriate and encouraging.

4. **Exam date is May 26.** This context appears in the UI.

5. **The teacher password is `mora2026`** — also accepts the class code itself as password.

6. **Mini-games must work on mobile** with touch controls (swipe for snake, tap to jump for runner, drag for coins catcher).

7. **Expert world uses separate progress** from the regular world. A student can be at lesson 3 in regular and lesson 1 in expert simultaneously.

8. **Quiz questions should be shuffled** each time, with randomized option order.

9. **Flashcards flip on click/tap** — front shows term (or Rashi text), back shows meaning.

10. **Match game** — select one term, then one definition. If they match, both gray out. Continue until all matched.

11. **The current deployed version** is at `mafmar2026.pages.dev` — you can visit it for visual reference.

---

## API Endpoints Summary

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/login` | Student login (name + class code). Creates class/student if not exists. Returns student data. |
| POST | `/api/auth/teacher` | Teacher login (class code + password). Returns class data. |
| GET | `/api/student?id=X` | Get student's full progress |
| POST | `/api/student` | Save student progress (with merge logic!) |
| GET | `/api/class?code=X` | Get all students in class with their progress |
| POST | `/api/class/student` | Add student manually (teacher action) |
| DELETE | `/api/class/student` | Remove student (teacher action) |
| POST | `/api/arena` | Save arena score |
| GET | `/api/arena?class=X` | Get arena leaderboard for class |

---

## Priorities

Build in this order:
1. **Database + API routes** (Turso setup, schema, CRUD)
2. **Login + Character selection**
3. **Adventure Map** (main screen)
4. **Lesson screens** (Learn tab with content, Flashcards, Match game)
5. **Quiz system** (all question generators)
6. **Boss Battles** (HP-based combat with animations)
7. **Mini-games** (Canvas-based: Runner, Snake, Coins)
8. **Teacher Dashboard**
9. **Expert World** (separate progress track)
10. **Speed Arena** (timed quiz with leaderboard)
11. **Exam Simulation** (open-ended questions with model answers)
