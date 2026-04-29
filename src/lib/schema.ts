import { sql } from 'drizzle-orm';
import { sqliteTable, integer, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

export const classes = sqliteTable('classes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  code: text('code').notNull().unique(),
  teacherPassword: text('teacher_password').notNull(),
  createdAt: text('created_at').default(sql`(datetime('now'))`),
});

export const students = sqliteTable(
  'students',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    classId: integer('class_id').notNull().references(() => classes.id),
    name: text('name').notNull(),
    character: text('character'),
    points: integer('points').notNull().default(0),
    streak: integer('streak').notNull().default(0),
    bestArenaScore: integer('best_arena_score').notNull().default(0),
    lastActive: text('last_active'),
    createdAt: text('created_at').default(sql`(datetime('now'))`),
  },
  (t) => ({
    uniqueClassName: uniqueIndex('students_class_name_unique').on(t.classId, t.name),
  })
);

export const lessonProgress = sqliteTable(
  'lesson_progress',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    studentId: integer('student_id').notNull().references(() => students.id),
    lessonId: integer('lesson_id').notNull(),
    progress: integer('progress').notNull().default(0),
    quizBest: integer('quiz_best').notNull().default(0),
    quizAttempts: integer('quiz_attempts').notNull().default(0),
    battleDone: integer('battle_done').notNull().default(0),
    miniGameDone: integer('mini_game_done').notNull().default(0),
    isExpert: integer('is_expert').notNull().default(0),
  },
  (t) => ({
    uniqueLesson: uniqueIndex('lesson_progress_unique').on(t.studentId, t.lessonId, t.isExpert),
  })
);

export const achievements = sqliteTable(
  'achievements',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    studentId: integer('student_id').notNull().references(() => students.id),
    achievementKey: text('achievement_key').notNull(),
    earnedAt: text('earned_at').default(sql`(datetime('now'))`),
  },
  (t) => ({
    uniqueAch: uniqueIndex('achievements_unique').on(t.studentId, t.achievementKey),
  })
);

export const arenaScores = sqliteTable('arena_scores', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  studentId: integer('student_id').notNull().references(() => students.id),
  score: integer('score').notNull(),
  timeSeconds: integer('time_seconds'),
  playedAt: text('played_at').default(sql`(datetime('now'))`),
});

export type Class = typeof classes.$inferSelect;
export type Student = typeof students.$inferSelect;
export type LessonProgress = typeof lessonProgress.$inferSelect;
export type Achievement = typeof achievements.$inferSelect;
export type ArenaScore = typeof arenaScores.$inferSelect;
