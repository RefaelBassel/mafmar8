'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { LESSONS } from '@/lib/content';
import { apiRefresh, apiSave, loadLocal } from '@/lib/client';
import type { StudentClient } from '@/lib/game-logic';
import { miniGameTypeFor } from '@/lib/game-logic';
import TopBar from '@/components/TopBar';
import MiniGame from '@/components/MiniGame';
import Confetti from '@/components/Confetti';

export default function MiniGamePage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const lesson = LESSONS.find((l) => l.id === id)!;
  const kind = miniGameTypeFor(id);
  const [student, setStudent] = useState<StudentClient | null>(null);
  const [phase, setPhase] = useState<'play' | 'win' | 'lose'>('play');
  const [key, setKey] = useState(0);

  useEffect(() => {
    const local = loadLocal();
    if (!local) return router.replace('/');
    setStudent(local);
    apiRefresh(local.id).then(setStudent).catch(() => {});
  }, [router]);

  if (!student || !lesson) return null;
  if (kind === 'none')
    return (
      <main className="p-4">
        <div className="card p-6 text-center">לשלב זה אין מיני משחק.</div>
      </main>
    );

  async function win() {
    setPhase('win');
    if (!student) return;
    const updated = await apiSave({
      studentId: student.id,
      points: student.points + 75,
      lesson: { lessonId: id, miniGameDone: true, progress: 100 },
    });
    setStudent(updated);
  }

  function lose() {
    setPhase('lose');
  }

  function retry() {
    setKey((k) => k + 1);
    setPhase('play');
  }

  return (
    <main className="pb-12">
      <TopBar student={student} back="/map" />
      <Confetti show={phase === 'win'} />
      <div className="max-w-2xl mx-auto px-3 mt-4">
        <div className="card p-4 mb-3 text-center">
          <h1 className="title text-xl text-gold-light">
            🎮 מיני משחק — שלב {id}: {lesson.title}
          </h1>
        </div>
        {phase === 'play' && (
          <div className="card p-3">
            <MiniGame key={key} kind={kind} onWin={win} onLose={lose} />
          </div>
        )}
        {phase === 'win' && (
          <div className="card p-8 text-center space-y-3 animate-fadeIn">
            <div className="text-6xl">🏆</div>
            <h2 className="text-2xl text-emerald font-bold">ניצחת במיני המשחק!</h2>
            <p className="text-gold text-2xl">+75 נקודות</p>
            <Link href="/map" className="btn-gold inline-block">חזרה למפה</Link>
          </div>
        )}
        {phase === 'lose' && (
          <div className="card p-8 text-center space-y-3 animate-fadeIn">
            <div className="text-6xl">😅</div>
            <h2 className="text-2xl text-ember font-bold">פעם הבאה!</h2>
            <button onClick={retry} className="btn-gold">נסה שוב</button>
          </div>
        )}
      </div>
    </main>
  );
}
