'use client';
import type { StudentClient } from './game-logic';

const KEY = 'gemara_student_v1';

export function saveLocal(student: StudentClient) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEY, JSON.stringify(student));
}

export function loadLocal(): StudentClient | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as StudentClient) : null;
  } catch {
    return null;
  }
}

export function clearLocal() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(KEY);
}

export async function apiLogin(name: string, classCode: string): Promise<StudentClient> {
  const r = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, classCode }),
  });
  if (!r.ok) throw new Error((await r.json()).error ?? 'login failed');
  const s = (await r.json()) as StudentClient;
  saveLocal(s);
  return s;
}

export async function apiRefresh(id: number): Promise<StudentClient> {
  const r = await fetch(`/api/student?id=${id}`, { cache: 'no-store' });
  if (!r.ok) throw new Error('refresh failed');
  const s = (await r.json()) as StudentClient;
  saveLocal(s);
  return s;
}

export async function apiSave(payload: any): Promise<StudentClient> {
  const r = await fetch('/api/student', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!r.ok) throw new Error('save failed');
  const s = (await r.json()) as StudentClient;
  saveLocal(s);
  return s;
}

export async function apiArenaSave(studentId: number, score: number, timeSeconds: number) {
  await fetch('/api/arena', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ studentId, score, timeSeconds }),
  });
}

export async function apiArenaBoard(classCode: string) {
  const r = await fetch(`/api/arena?class=${encodeURIComponent(classCode)}`, { cache: 'no-store' });
  return r.json();
}

export async function apiClassRoster(code: string) {
  const r = await fetch(`/api/class?code=${encodeURIComponent(code)}`, { cache: 'no-store' });
  if (!r.ok) throw new Error('class fetch failed');
  return r.json();
}

export async function apiTeacherLogin(code: string, password: string) {
  const r = await fetch('/api/auth/teacher', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, password }),
  });
  if (!r.ok) throw new Error('teacher login failed');
  return r.json();
}

export async function apiAddStudent(code: string, name: string) {
  const r = await fetch('/api/class/student', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, name }),
  });
  return r.json();
}

export async function apiRemoveStudent(code: string, studentId: number) {
  const r = await fetch('/api/class/student', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, studentId }),
  });
  return r.json();
}
