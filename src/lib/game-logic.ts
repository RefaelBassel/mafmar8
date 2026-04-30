import { LESSONS } from './content';

/**
 * TEMPORARY: Mini-games are currently disabled while being fixed.
 * When set to false, completing the boss battle alone is enough to unlock the
 * next lesson and mark the current one as completed. The mini-game button is
 * still available as an optional bonus.
 * Set back to `true` once the mini-games are working again.
 */
export const REQUIRE_MINIGAME = false;

export type LessonProgressClient = {
  lessonId: number;
  progress: number;
  quizBest: number;
  quizAttempts: number;
  battleDone: boolean;
  miniGameDone: boolean;
  isExpert: boolean;
};

export type StudentClient = {
  id: number;
  name: string;
  classCode: string;
  character: string | null;
  points: number;
  streak: number;
  bestArenaScore: number;
  achievements: string[];
  lessons: LessonProgressClient[];
};

export function getLevel(points: number) {
  if (points >= 2000) return { n: 5, title: 'גאון' };
  if (points >= 1200) return { n: 4, title: 'חכם' };
  if (points >= 600) return { n: 3, title: 'תלמיד מתקדם' };
  if (points >= 200) return { n: 2, title: 'תלמיד' };
  return { n: 1, title: 'מתחיל' };
}

export function getStars(quizPercent: number) {
  if (quizPercent >= 90) return 3;
  if (quizPercent >= 70) return 2;
  if (quizPercent >= 50) return 1;
  return 0;
}

export function isLessonUnlocked(
  lessonId: number,
  lessons: LessonProgressClient[],
  isExpert: boolean
): boolean {
  if (lessonId === 1) return true;
  const prev = lessons.find((l) => l.lessonId === lessonId - 1 && l.isExpert === isExpert);
  if (!prev) return false;
  // Last lesson has no mini-game requirement for previous unlock
  if (lessonId - 1 === 8) return prev.battleDone; // shouldn't happen, 8 is last
  return prev.battleDone && (!REQUIRE_MINIGAME || prev.miniGameDone);
}

export function lessonStatus(
  lessonId: number,
  lessons: LessonProgressClient[],
  isExpert: boolean
): 'locked' | 'available' | 'battle-ready' | 'completed' {
  if (!isLessonUnlocked(lessonId, lessons, isExpert)) return 'locked';
  const cur = lessons.find((l) => l.lessonId === lessonId && l.isExpert === isExpert);
  if (!cur) return 'available';
  // Lesson 8 has no mini-game; while REQUIRE_MINIGAME is off, battle alone counts as completed
  const completedCondition =
    lessonId === 8 || !REQUIRE_MINIGAME
      ? cur.battleDone
      : cur.battleDone && cur.miniGameDone;
  if (completedCondition) return 'completed';
  if (cur.quizBest >= 50 && !cur.battleDone) return 'battle-ready';
  return 'available';
}

export function expertUnlocked(lessons: LessonProgressClient[]) {
  // Expert world unlocks after completing all 8 regular lessons
  const regular = lessons.filter((l) => !l.isExpert);
  const completed = regular.filter((l) => {
    const isLast = l.lessonId === 8;
    return isLast || !REQUIRE_MINIGAME ? l.battleDone : l.battleDone && l.miniGameDone;
  });
  return completed.length >= 8;
}

/** Server-side merge — never regress */
export function mergeLessonProgress(
  existing: LessonProgressClient | undefined,
  incoming: Partial<LessonProgressClient>
): LessonProgressClient {
  const base: LessonProgressClient = existing ?? {
    lessonId: incoming.lessonId!,
    isExpert: incoming.isExpert ?? false,
    progress: 0,
    quizBest: 0,
    quizAttempts: 0,
    battleDone: false,
    miniGameDone: false,
  };
  return {
    lessonId: base.lessonId,
    isExpert: base.isExpert,
    progress: Math.max(base.progress, incoming.progress ?? 0),
    quizBest: Math.max(base.quizBest, incoming.quizBest ?? 0),
    quizAttempts: Math.max(base.quizAttempts, incoming.quizAttempts ?? 0),
    battleDone: base.battleDone || (incoming.battleDone ?? false),
    miniGameDone: base.miniGameDone || (incoming.miniGameDone ?? false),
  };
}

export function miniGameTypeFor(lessonId: number): 'runner' | 'snake' | 'coins' | 'none' {
  if (lessonId === 8) return 'none';
  if ([1, 4, 7].includes(lessonId)) return 'runner';
  if ([2, 5].includes(lessonId)) return 'snake';
  if ([3, 6].includes(lessonId)) return 'coins';
  return 'none';
}

export const ALL_LESSONS = LESSONS;
