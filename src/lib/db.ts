import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from './schema';

const url = process.env.TURSO_DATABASE_URL ?? 'file:./local.db';
const authToken = process.env.TURSO_AUTH_TOKEN;

const client = createClient({ url, authToken });

export const db = drizzle(client, { schema });

/**
 * Initialize tables on first request when running against a local SQLite file.
 * In production we expect the schema to be migrated via drizzle-kit.
 */
let initialized = false;
export async function ensureSchema() {
  if (initialized) return;
  initialized = true;
  await client.batch(
    [
      `CREATE TABLE IF NOT EXISTS classes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT UNIQUE NOT NULL,
        teacher_password TEXT NOT NULL,
        created_at TEXT DEFAULT (datetime('now'))
      )`,
      `CREATE TABLE IF NOT EXISTS students (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        class_id INTEGER NOT NULL REFERENCES classes(id),
        name TEXT NOT NULL,
        character TEXT,
        points INTEGER NOT NULL DEFAULT 0,
        streak INTEGER NOT NULL DEFAULT 0,
        best_arena_score INTEGER NOT NULL DEFAULT 0,
        last_active TEXT,
        created_at TEXT DEFAULT (datetime('now'))
      )`,
      `CREATE UNIQUE INDEX IF NOT EXISTS students_class_name_unique ON students(class_id, name)`,
      `CREATE TABLE IF NOT EXISTS lesson_progress (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER NOT NULL REFERENCES students(id),
        lesson_id INTEGER NOT NULL,
        progress INTEGER NOT NULL DEFAULT 0,
        quiz_best INTEGER NOT NULL DEFAULT 0,
        quiz_attempts INTEGER NOT NULL DEFAULT 0,
        battle_done INTEGER NOT NULL DEFAULT 0,
        mini_game_done INTEGER NOT NULL DEFAULT 0,
        is_expert INTEGER NOT NULL DEFAULT 0
      )`,
      `CREATE UNIQUE INDEX IF NOT EXISTS lesson_progress_unique ON lesson_progress(student_id, lesson_id, is_expert)`,
      `CREATE TABLE IF NOT EXISTS achievements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER NOT NULL REFERENCES students(id),
        achievement_key TEXT NOT NULL,
        earned_at TEXT DEFAULT (datetime('now'))
      )`,
      `CREATE UNIQUE INDEX IF NOT EXISTS achievements_unique ON achievements(student_id, achievement_key)`,
      `CREATE TABLE IF NOT EXISTS arena_scores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER NOT NULL REFERENCES students(id),
        score INTEGER NOT NULL,
        time_seconds INTEGER,
        played_at TEXT DEFAULT (datetime('now'))
      )`,
    ],
    'write'
  );
}
