import { and, desc, eq } from 'drizzle-orm';
import { db, ensureSchema } from './db';
import { achievements, arenaScores, classes, lessonProgress, students } from './schema';
import { mergeLessonProgress, StudentClient, LessonProgressClient } from './game-logic';

const TEACHER_PASSWORD = 'mora2026';

export async function getOrCreateClass(code: string) {
  await ensureSchema();
  const normalized = code.trim().toLowerCase();
  const existing = await db.select().from(classes).where(eq(classes.code, normalized)).limit(1);
  if (existing.length) return existing[0];
  const inserted = await db
    .insert(classes)
    .values({ code: normalized, teacherPassword: TEACHER_PASSWORD })
    .returning();
  return inserted[0];
}

export async function getClassByCode(code: string) {
  await ensureSchema();
  const normalized = code.trim().toLowerCase();
  const rows = await db.select().from(classes).where(eq(classes.code, normalized)).limit(1);
  return rows[0] ?? null;
}

export async function loginStudent(name: string, classCode: string): Promise<StudentClient> {
  await ensureSchema();
  const cls = await getOrCreateClass(classCode);
  const trimmedName = name.trim();
  const existing = await db
    .select()
    .from(students)
    .where(and(eq(students.classId, cls.id), eq(students.name, trimmedName)))
    .limit(1);
  let student = existing[0];
  if (!student) {
    const inserted = await db
      .insert(students)
      .values({
        classId: cls.id,
        name: trimmedName,
        lastActive: new Date().toISOString(),
      })
      .returning();
    student = inserted[0];
  } else {
    await db
      .update(students)
      .set({ lastActive: new Date().toISOString() })
      .where(eq(students.id, student.id));
  }
  return getStudentFull(student.id);
}

export async function getStudentFull(id: number): Promise<StudentClient> {
  await ensureSchema();
  const sRows = await db.select().from(students).where(eq(students.id, id)).limit(1);
  if (!sRows.length) throw new Error('Student not found');
  const s = sRows[0];
  const cls = await db.select().from(classes).where(eq(classes.id, s.classId)).limit(1);
  const lp = await db.select().from(lessonProgress).where(eq(lessonProgress.studentId, id));
  const ach = await db.select().from(achievements).where(eq(achievements.studentId, id));
  return {
    id: s.id,
    name: s.name,
    classCode: cls[0]?.code ?? '',
    character: s.character,
    points: s.points,
    streak: s.streak,
    bestArenaScore: s.bestArenaScore,
    achievements: ach.map((a) => a.achievementKey),
    lessons: lp.map((l) => ({
      lessonId: l.lessonId,
      progress: l.progress,
      quizBest: l.quizBest,
      quizAttempts: l.quizAttempts,
      battleDone: l.battleDone === 1,
      miniGameDone: l.miniGameDone === 1,
      isExpert: l.isExpert === 1,
    })),
  };
}

export type SaveProgressPayload = {
  studentId: number;
  character?: string;
  points?: number;
  streak?: number;
  bestArenaScore?: number;
  achievementsToAdd?: string[];
  lesson?: {
    lessonId: number;
    isExpert?: boolean;
    progress?: number;
    quizBest?: number;
    quizAttempts?: number;
    battleDone?: boolean;
    miniGameDone?: boolean;
  };
};

export async function saveStudentProgress(p: SaveProgressPayload): Promise<StudentClient> {
  await ensureSchema();
  const sRows = await db.select().from(students).where(eq(students.id, p.studentId)).limit(1);
  if (!sRows.length) throw new Error('Student not found');
  const s = sRows[0];

  const newPoints = Math.max(s.points, p.points ?? 0);
  const newStreak = Math.max(s.streak, p.streak ?? 0);
  const newArena = Math.max(s.bestArenaScore, p.bestArenaScore ?? 0);
  const character = p.character ?? s.character;

  await db
    .update(students)
    .set({
      points: newPoints,
      streak: newStreak,
      bestArenaScore: newArena,
      character: character ?? null,
      lastActive: new Date().toISOString(),
    })
    .where(eq(students.id, s.id));

  if (p.lesson) {
    const isExp = p.lesson.isExpert ? 1 : 0;
    const existingRow = await db
      .select()
      .from(lessonProgress)
      .where(
        and(
          eq(lessonProgress.studentId, s.id),
          eq(lessonProgress.lessonId, p.lesson.lessonId),
          eq(lessonProgress.isExpert, isExp)
        )
      )
      .limit(1);
    const existingClient: LessonProgressClient | undefined = existingRow[0]
      ? {
          lessonId: existingRow[0].lessonId,
          progress: existingRow[0].progress,
          quizBest: existingRow[0].quizBest,
          quizAttempts: existingRow[0].quizAttempts,
          battleDone: existingRow[0].battleDone === 1,
          miniGameDone: existingRow[0].miniGameDone === 1,
          isExpert: existingRow[0].isExpert === 1,
        }
      : undefined;
    const merged = mergeLessonProgress(existingClient, {
      lessonId: p.lesson.lessonId,
      isExpert: !!p.lesson.isExpert,
      progress: p.lesson.progress ?? 0,
      quizBest: p.lesson.quizBest ?? 0,
      quizAttempts: (existingClient?.quizAttempts ?? 0) + (p.lesson.quizAttempts ?? 0),
      battleDone: p.lesson.battleDone ?? false,
      miniGameDone: p.lesson.miniGameDone ?? false,
    });
    if (existingRow[0]) {
      await db
        .update(lessonProgress)
        .set({
          progress: merged.progress,
          quizBest: merged.quizBest,
          quizAttempts: merged.quizAttempts,
          battleDone: merged.battleDone ? 1 : 0,
          miniGameDone: merged.miniGameDone ? 1 : 0,
        })
        .where(eq(lessonProgress.id, existingRow[0].id));
    } else {
      await db.insert(lessonProgress).values({
        studentId: s.id,
        lessonId: merged.lessonId,
        isExpert: merged.isExpert ? 1 : 0,
        progress: merged.progress,
        quizBest: merged.quizBest,
        quizAttempts: merged.quizAttempts,
        battleDone: merged.battleDone ? 1 : 0,
        miniGameDone: merged.miniGameDone ? 1 : 0,
      });
    }
  }

  if (p.achievementsToAdd?.length) {
    for (const key of p.achievementsToAdd) {
      try {
        await db
          .insert(achievements)
          .values({ studentId: s.id, achievementKey: key })
          .onConflictDoNothing();
      } catch {
        /* ignore duplicate */
      }
    }
  }

  return getStudentFull(s.id);
}

export async function teacherLogin(code: string, password: string) {
  await ensureSchema();
  const cls = await getClassByCode(code);
  if (!cls) return null;
  const ok =
    password === TEACHER_PASSWORD ||
    password === cls.code ||
    password === cls.teacherPassword;
  if (!ok) return null;
  return cls;
}

export async function getClassRoster(code: string) {
  await ensureSchema();
  const cls = await getClassByCode(code);
  if (!cls) return null;
  const studs = await db.select().from(students).where(eq(students.classId, cls.id));
  const roster = await Promise.all(
    studs.map(async (s) => {
      const lp = await db.select().from(lessonProgress).where(eq(lessonProgress.studentId, s.id));
      const battlesWon = lp.filter((l) => l.battleDone === 1 && l.isExpert === 0).length;
      const totalProgress = lp
        .filter((l) => l.isExpert === 0)
        .reduce((acc, l) => acc + l.progress, 0);
      return {
        id: s.id,
        name: s.name,
        character: s.character,
        points: s.points,
        battlesWon,
        avgProgress: lp.length ? Math.round(totalProgress / 8) : 0,
        lastActive: s.lastActive,
      };
    })
  );
  return { class: cls, students: roster };
}

export async function addStudentManually(code: string, name: string) {
  await ensureSchema();
  const cls = await getOrCreateClass(code);
  await db.insert(students).values({ classId: cls.id, name: name.trim() }).onConflictDoNothing();
  return getClassRoster(code);
}

export async function removeStudent(studentId: number, code: string) {
  await ensureSchema();
  await db.delete(achievements).where(eq(achievements.studentId, studentId));
  await db.delete(arenaScores).where(eq(arenaScores.studentId, studentId));
  await db.delete(lessonProgress).where(eq(lessonProgress.studentId, studentId));
  await db.delete(students).where(eq(students.id, studentId));
  return getClassRoster(code);
}

export async function saveArenaScore(studentId: number, score: number, timeSeconds: number) {
  await ensureSchema();
  await db.insert(arenaScores).values({ studentId, score, timeSeconds });
  const s = await db.select().from(students).where(eq(students.id, studentId)).limit(1);
  if (s[0] && score > s[0].bestArenaScore) {
    await db.update(students).set({ bestArenaScore: score }).where(eq(students.id, studentId));
  }
}

export async function getArenaLeaderboard(code: string) {
  await ensureSchema();
  const cls = await getClassByCode(code);
  if (!cls) return [];
  const studs = await db.select().from(students).where(eq(students.classId, cls.id));
  const board = await Promise.all(
    studs.map(async (s) => {
      const top = await db
        .select()
        .from(arenaScores)
        .where(eq(arenaScores.studentId, s.id))
        .orderBy(desc(arenaScores.score))
        .limit(1);
      return {
        id: s.id,
        name: s.name,
        character: s.character,
        bestScore: s.bestArenaScore,
        lastTime: top[0]?.timeSeconds ?? null,
      };
    })
  );
  return board.filter((b) => b.bestScore > 0).sort((a, b) => b.bestScore - a.bestScore);
}
