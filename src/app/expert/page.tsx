'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { LESSONS, EXPERT_GUARDIANS } from '@/lib/content';
import { apiRefresh, apiSave, loadLocal } from '@/lib/client';
import { buildLessonQuiz } from '@/lib/questions';
import { expertUnlocked, lessonStatus } from '@/lib/game-logic';
import type { StudentClient } from '@/lib/game-logic';
import TopBar from '@/components/TopBar';
import Quiz from '@/components/Quiz';

export default function ExpertPage() {
  const router = useRouter();
  const [student, setStudent] = useState<StudentClient | null>(null);
  const [openLesson, setOpenLesson] = useState<number | null>(null);

  useEffect(() => {
    const local = loadLocal();
    if (!local) return router.replace('/');
    if (!expertUnlocked(local.lessons)) {
      alert('עולם המומחים נפתח אחרי השלמת כל 8 השלבים הרגילים');
      return router.replace('/map');
    }
    setStudent(local);
    apiRefresh(local.id).then(setStudent).catch(() => {});
  }, [router]);

  if (!student) return null;

  return (
    <main className="pb-12">
      <TopBar student={student} back="/map" />
      <div className="max-w-3xl mx-auto px-3 mt-4">
        <div className="card p-4 mb-4 text-center bg-gradient-to-b from-ember/10 to-bg-card">
          <h1 className="title text-2xl text-ember">🔥 עולם המומחים</h1>
          <p className="text-parchment/70 text-sm">
            שאלות קשות יותר, שומרים חזקים יותר. כאן תוכיחו אמת!
          </p>
        </div>

        <div className="space-y-3">
          {LESSONS.map((l) => {
            const guardian = EXPERT_GUARDIANS.find((g) => g.id === l.id)!;
            const status = lessonStatus(l.id, student.lessons, true);
            const lp = student.lessons.find((x) => x.lessonId === l.id && x.isExpert);
            const locked = status === 'locked';
            const completed = status === 'completed';
            const battleReady = status === 'battle-ready';
            return (
              <div
                key={l.id}
                className={`card p-4 ${
                  locked ? 'opacity-50' : completed ? 'border-emerald' : battleReady ? 'border-ember animate-pulseGold' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="text-3xl">{guardian.emoji}</div>
                  <div className="flex-1">
                    <div className="font-bold text-ember">
                      שלב מומחים {l.id}: {guardian.name}
                    </div>
                    <div className="text-xs text-parchment/70">{l.title}</div>
                    {lp && (
                      <div className="text-xs mt-1 text-parchment/60">
                        ציון מומחים: {lp.quizBest}% {lp.battleDone && '⚔️'}
                      </div>
                    )}
                  </div>
                  {!locked && !battleReady && !completed && (
                    <button
                      onClick={() => setOpenLesson(openLesson === l.id ? null : l.id)}
                      className="btn-outline text-sm"
                    >
                      {openLesson === l.id ? 'סגור' : 'התחל'}
                    </button>
                  )}
                  {battleReady && (
                    <Link href={`/battle/${l.id}?expert=1`} className="btn-gold text-sm">
                      ⚔️ קרב
                    </Link>
                  )}
                  {completed && <span className="text-emerald font-bold">✅</span>}
                </div>

                {openLesson === l.id && !locked && !battleReady && (
                  <div className="mt-3">
                    <Quiz
                      questions={buildLessonQuiz(l.id, true)}
                      onComplete={async (pct, correct) => {
                        const earned = correct * 15;
                        const updated = await apiSave({
                          studentId: student.id,
                          points: student.points + earned,
                          lesson: {
                            lessonId: l.id,
                            isExpert: true,
                            progress: Math.max(50, pct),
                            quizBest: pct,
                            quizAttempts: 1,
                          },
                        });
                        setStudent(updated);
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}
