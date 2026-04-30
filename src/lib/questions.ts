import { DISCUSSION_TERMS, DISCUSSION_TERMS_2, RASHI_WORDS, SEDARIM, Term } from './content';

export type QuizQuestion = {
  question: string;
  options: string[];
  correct: number;
  explain?: string;
  isRashi?: boolean;
};

export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pickWrong<T>(pool: T[], correct: T, n: number, eq: (a: T, b: T) => boolean): T[] {
  const candidates = pool.filter((p) => !eq(p, correct));
  return shuffle(candidates).slice(0, n);
}

/**
 * Randomize the position of the correct answer within an existing question.
 * Used for hardcoded quiz banks (Punctuation, MDT) where the correct answer
 * was authored at index 0.
 */
export function shuffleQuestion(q: QuizQuestion): QuizQuestion {
  const indexed = q.options.map((opt, i) => ({ opt, i }));
  const reordered = shuffle(indexed);
  return {
    ...q,
    options: reordered.map((x) => x.opt),
    correct: reordered.findIndex((x) => x.i === q.correct),
  };
}

export function buildTermQuiz(terms: Term[], count = 8): QuizQuestion[] {
  const sample = shuffle(terms).slice(0, Math.min(count, terms.length));
  return sample.map((t) => {
    const distract = pickWrong(terms, t, 3, (a, b) => a.term === b.term).map((d) => d.meaning);
    const options = shuffle([t.meaning, ...distract]);
    return {
      question: `מה משמעות המונח "${t.term}"?`,
      options,
      correct: options.indexOf(t.meaning),
    };
  });
}

export function buildSedarimQuiz(count = 8): QuizQuestion[] {
  const out: QuizQuestion[] = [];
  // type 1: which seder for masekhet
  const allMasekhtot = SEDARIM.flatMap((s) => s.masekhtot.map((m) => ({ m, seder: s.name })));
  const seder1 = shuffle(allMasekhtot).slice(0, Math.ceil(count / 2));
  for (const { m, seder } of seder1) {
    const wrong = pickWrong(SEDARIM.map((s) => s.name), seder, 3, (a, b) => a === b);
    const options = shuffle([seder, ...wrong]);
    out.push({
      question: `לאיזה סדר שייכת מסכת ${m}?`,
      options,
      correct: options.indexOf(seder),
    });
  }
  // type 2: what does seder cover
  const seder2 = shuffle(SEDARIM).slice(0, Math.floor(count / 2));
  for (const s of seder2) {
    const wrong = pickWrong(
      SEDARIM.map((x) => x.topic),
      s.topic,
      3,
      (a, b) => a === b
    );
    const options = shuffle([s.topic, ...wrong]);
    out.push({
      question: `במה עוסק סדר ${s.name}?`,
      options,
      correct: options.indexOf(s.topic),
    });
  }
  return shuffle(out).slice(0, count);
}

export function buildRashiQuiz(count = 8): QuizQuestion[] {
  const sample = shuffle(RASHI_WORDS).slice(0, Math.min(count, RASHI_WORDS.length));
  return sample.map((w) => {
    const wrongPool = RASHI_WORDS.filter((x) => x.print !== w.print).map((x) => x.print);
    const wrong = shuffle(wrongPool).slice(0, 3);
    const options = shuffle([w.print, ...wrong]);
    return {
      question: w.rashi,
      options,
      correct: options.indexOf(w.print),
      isRashi: true,
    };
  });
}

export const PUNCTUATION_QUIZ: QuizQuestion[] = [
  { question: 'לפי כלל "אומר", כשכתוב "אמר רבי אלעזר", היכן נשים נקודתיים?', options: ['אחרי "רבי אלעזר"', 'לפני "אמר"', 'אחרי "אמר"', 'לפני "רבי"'], correct: 0, explain: 'אחרי שם הדובר נשים נקודתיים' },
  { question: 'לפי כלל "מעבר שפה", מתי נשים נקודה?', options: ['כשיש מעבר מעברית לארמית או להפך', 'בסוף כל משפט', 'אחרי כל מונח דיון', 'רק בסוף פסקה'], correct: 0, explain: 'כשהשפה מתחלפת' },
  { question: 'באיזו שפה כתובה הברייתא?', options: ['עברית', 'ארמית', 'ערבית', 'יוונית'], correct: 0, explain: 'הברייתא כתובה בעברית - שפת התנאים' },
  { question: 'באיזו שפה כתוב דיון האמוראים?', options: ['ארמית', 'עברית', 'שילוב שווה', 'לטינית'], correct: 0, explain: 'דיון האמוראים כתוב בארמית' },
  { question: '"מנא הני מילי" - איזה סימן פיסוק נשים אחריו?', options: ['סימן שאלה', 'נקודה', 'פסיק', 'סוגריים'], correct: 0, explain: '"מנא הני מילי" = מניין? זו שאלה' },
  { question: 'מונח דיון בדרך כלל:', options: ['פותח רעיון חדש', 'סוגר רעיון ישן', 'לא משפיע על פיסוק', 'מופיע רק בסוף'], correct: 0, explain: 'מונח דיון פותח רעיון חדש ולפניו נשים סימן פיסוק' },
];

export const MDT_QUIZ: QuizQuestion[] = [
  { question: 'מהו מד"ט?', options: ['מקרה, דין וטעם', 'מונח, דיון ותשובה', 'מסכת, דף וטור', 'מעשה, דרשה וטקסט'], correct: 0, explain: 'מד"ט = מקרה, דין וטעם' },
  { question: '"המצניע קוצותיו... ונפל לרה"ר והזיקו - חייב המצניע". מהו הדין?', options: ['חייב המצניע', 'קוצותיו וזכוכיותיו', 'כותל של חבירו', 'ונפל לרה"ר'], correct: 0, explain: 'הדין הוא ההכרעה: חייב המצניע' },
  { question: 'מהו ה"טעם" בגמרא?', options: ['הנימוק מדוע נפסק הדין כך', 'שם החכם', 'המסכת', 'סוג הנזק'], correct: 0, explain: 'הטעם = ההסבר, הנימוק, הסיבה' },
  { question: 'מילות מפתח לזיהוי "דין":', options: ['חייב, פטור, מותר, אסור', 'אמר רבי, תנו רבנן', 'שנאמר, דכתיב', 'כיצד, מתי'], correct: 0, explain: 'מילות דין מביעות הכרעה הלכתית' },
  { question: '"פודה את בנו ואח"כ עולה לרגל" - מהו המקרה?', options: ['אדם מתלבט בין פדיון הבן לעלייה לרגל', 'פודה את בנו ואח"כ עולה', 'שזו מצווה עוברת', 'כל בכור בניך תפדה'], correct: 0, explain: 'המקרה הוא התיאור העובדתי' },
  { question: 'כשהגמרא מביאה פסוק אחרי הדין, מה תפקידו?', options: ['הפסוק משמש כטעם לדין', 'הפסוק הוא המקרה', 'הפסוק הוא הדין', 'לא קשור'], correct: 0, explain: 'פסוק משמש כטעם - נימוק' },
];

// Expert questions: harder phrasing or scenario-based
export function buildExpertTermQuiz(terms: Term[], count = 8): QuizQuestion[] {
  const scenarios = [
    (t: Term) => `קטע גמרא פותח ב"${t.term}" — באיזה הקשר נשתמש בו?`,
    (t: Term) => `כשרוצים להציג ${t.meaning.split('.')[0].toLowerCase()}, באיזה מונח נשתמש?`,
  ];
  const sample = shuffle(terms).slice(0, Math.min(count, terms.length));
  return sample.map((t, i) => {
    const useScenario = i % 2 === 0;
    if (useScenario) {
      const wrong = pickWrong(terms, t, 3, (a, b) => a.term === b.term).map((x) => x.term);
      const options = shuffle([t.term, ...wrong]);
      return {
        question: scenarios[1](t),
        options,
        correct: options.indexOf(t.term),
      };
    }
    const wrong = pickWrong(terms, t, 3, (a, b) => a.term === b.term).map((x) => x.meaning);
    const options = shuffle([t.meaning, ...wrong]);
    return {
      question: `קטע גמרא פותח ב"${t.term}" — מה משמעותו המדויקת?`,
      options,
      correct: options.indexOf(t.meaning),
    };
  });
}

export function buildLessonQuiz(lessonId: number, isExpert = false): QuizQuestion[] {
  if (lessonId === 1) {
    const qs = isExpert ? buildExpertTermQuiz(DISCUSSION_TERMS, 8) : buildTermQuiz(DISCUSSION_TERMS, 8);
    return qs.map(shuffleQuestion);
  }
  if (lessonId === 2) {
    const qs = isExpert ? buildExpertTermQuiz(DISCUSSION_TERMS_2, 8) : buildTermQuiz(DISCUSSION_TERMS_2, 8);
    return qs.map(shuffleQuestion);
  }
  if (lessonId === 3) return buildSedarimQuiz(8).map(shuffleQuestion);
  if (lessonId === 4) return buildRashiQuiz(8).map(shuffleQuestion);
  if (lessonId === 5) return shuffle(PUNCTUATION_QUIZ).map(shuffleQuestion);
  if (lessonId === 6) return shuffle(MDT_QUIZ).map(shuffleQuestion);
  if (lessonId === 7) {
    // mixed practice: 3 terms, 2 mishna, 2 punctuation, 3 mdt = 10
    const terms = buildTermQuiz([...DISCUSSION_TERMS, ...DISCUSSION_TERMS_2], 3);
    const mishna = buildSedarimQuiz(2);
    const punct = shuffle(PUNCTUATION_QUIZ).slice(0, 2);
    const mdt = shuffle(MDT_QUIZ).slice(0, 3);
    return shuffle([...terms, ...mishna, ...punct, ...mdt]).map(shuffleQuestion);
  }
  if (lessonId === 8) {
    // final exam: 4 terms, 3 mishna, 2 rashi, 2 punctuation, 3 mdt = 14
    const terms = buildTermQuiz([...DISCUSSION_TERMS, ...DISCUSSION_TERMS_2], 4);
    const mishna = buildSedarimQuiz(3);
    const rashi = buildRashiQuiz(2);
    const punct = shuffle(PUNCTUATION_QUIZ).slice(0, 2);
    const mdt = shuffle(MDT_QUIZ).slice(0, 3);
    return shuffle([...terms, ...mishna, ...rashi, ...punct, ...mdt]).map(shuffleQuestion);
  }
  return [];
}

export function buildArenaQuiz(count = 20): QuizQuestion[] {
  const terms = buildTermQuiz([...DISCUSSION_TERMS, ...DISCUSSION_TERMS_2], 8);
  const mishna = buildSedarimQuiz(5);
  const punct = shuffle(PUNCTUATION_QUIZ).slice(0, 3);
  const mdt = shuffle(MDT_QUIZ).slice(0, 4);
  return shuffle([...terms, ...mishna, ...punct, ...mdt]).slice(0, count).map(shuffleQuestion);
}
