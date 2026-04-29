'use client';
import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { GUARDIANS, EXPERT_GUARDIANS, CHARACTERS, LESSONS } from '@/lib/content';
import { buildLessonQuiz } from '@/lib/questions';
import { apiRefresh, apiSave, loadLocal } from '@/lib/client';
import type { StudentClient } from '@/lib/game-logic';
import TopBar from '@/components/TopBar';
import Confetti from '@/components/Confetti';

export default function BattlePage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const search = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const isExpert = search?.get('expert') === '1';
  const guardian = (isExpert ? EXPERT_GUARDIANS : GUARDIANS).find((g) => g.id === id)!;
  const lesson = LESSONS.find((l) => l.id === id)!;
  const questions = useMemo(() => buildLessonQuiz(id, isExpert).slice(0, 10), [id, isExpert]);

  const [student, setStudent] = useState<StudentClient | null>(null);
  const [playerHp, setPlayerHp] = useState(100);
  const [enemyHp, setEnemyHp] = useState(guardian?.hp ?? 50);
  const [qIdx, setQIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [animPlayer, setAnimPlayer] = useState('');
  const [animEnemy, setAnimEnemy] = useState('');
  const [phase, setPhase] = useState<'intro' | 'fight' | 'win' | 'lose'>('intro');
  const [pointsEarned, setPointsEarned] = useState(0);

  useEffect(() => {
    const local = loadLocal();
    if (!local) return router.replace('/');
    setStudent(local);
    apiRefresh(local.id).then(setStudent).catch(() => {});
  }, [router]);

  if (!student || !guardian) return null;
  const char = CHARACTERS.find((c) => c.id === student.character);
  const q = questions[qIdx];

  function pick(i: number) {
    if (picked !== null || phase !== 'fight') return;
    setPicked(i);
    if (i === q.correct) {
      setAnimPlayer('attack-left');
      setTimeout(() => setAnimPlayer(''), 400);
      setAnimEnemy('shake');
      setTimeout(() => setAnimEnemy(''), 400);
      const nextEnemy = Math.max(0, enemyHp - 10);
      setEnemyHp(nextEnemy);
      setPointsEarned((p) => p + 15);
      if (nextEnemy === 0) {
        setTimeout(() => endBattle(true), 600);
        return;
      }
    } else {
      setAnimEnemy('attack-right');
      setTimeout(() => setAnimEnemy(''), 400);
      setAnimPlayer('shake');
      setTimeout(() => setAnimPlayer(''), 400);
      const nextHp = Math.max(0, playerHp - 25);
      setPlayerHp(nextHp);
      if (nextHp === 0) {
        setTimeout(() => endBattle(false), 600);
        return;
      }
    }
    setTimeout(() => {
      if (qIdx === questions.length - 1) {
        endBattle(enemyHp - (i === q.correct ? 10 : 0) <= 0);
      } else {
        setPicked(null);
        setQIdx((x) => x + 1);
      }
    }, 900);
  }

  async function endBattle(win: boolean) {
    setPhase(win ? 'win' : 'lose');
    if (win && student) {
      const total = pointsEarned + 100;
      const updated = await apiSave({
        studentId: student.id,
        points: student.points + total,
        lesson: { lessonId: id, isExpert, battleDone: true, progress: 80 },
      });
      setStudent(updated);
    }
  }

  return (
    <main className="pb-12">
      <TopBar student={student} back={isExpert ? '/expert' : '/map'} />
      <Confetti show={phase === 'win'} />
      <div className="max-w-3xl mx-auto px-3 mt-4">
        <div className="card p-4 text-center mb-3">
          <h1 className="title text-xl text-gold-light">
            {isExpert ? '🔥 קרב מומחים — ' : 'קרב בוס — '}
            {lesson.title}
          </h1>
        </div>

        {phase === 'intro' && (
          <div className="card p-6 text-center space-y-4 animate-fadeIn">
            <div className="text-7xl animate-float">{guardian.emoji}</div>
            <h2 className="title text-2xl text-ember">{guardian.name}</h2>
            <p className="parchment !p-3 max-w-md mx-auto">{guardian.taunt}</p>
            <button onClick={() => setPhase('fight')} className="btn-gold text-lg">
              ⚔️ התחל קרב
            </button>
          </div>
        )}

        {phase === 'fight' && q && (
          <>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div className="card p-3 text-center">
                <div className={`text-5xl ${animPlayer}`}>{char?.emoji ?? '🧑‍🎓'}</div>
                <div className="font-bold text-emerald mt-1">אתה</div>
                <div className="hp-bar mt-1">
                  <div className="hp-bar-fill player" style={{ width: `${playerHp}%` }} />
                </div>
                <div className="text-xs mt-1">{playerHp} / 100</div>
              </div>
              <div className="card p-3 text-center">
                <div className={`text-5xl ${animEnemy}`}>{guardian.emoji}</div>
                <div className="font-bold text-ember mt-1">{guardian.name}</div>
                <div className="hp-bar mt-1">
                  <div
                    className="hp-bar-fill enemy"
                    style={{ width: `${(enemyHp / guardian.hp) * 100}%` }}
                  />
                </div>
                <div className="text-xs mt-1">
                  {enemyHp} / {guardian.hp}
                </div>
              </div>
            </div>

            <div className="card p-4">
              <div className="text-sm text-parchment/60 mb-2">
                שאלה {qIdx + 1} מתוך {questions.length}
              </div>
              <h3 className={`text-lg font-bold mb-3 ${q.isRashi ? 'rashi text-2xl' : ''}`}>
                {q.question}
              </h3>
              <div className="space-y-2">
                {q.options.map((opt, i) => {
                  const isPicked = picked === i;
                  const isCorrect = picked !== null && i === q.correct;
                  const isWrong = isPicked && i !== q.correct;
                  return (
                    <button
                      key={i}
                      onClick={() => pick(i)}
                      disabled={picked !== null}
                      className={`w-full text-right px-4 py-3 rounded-xl border transition ${
                        isCorrect
                          ? 'bg-emerald/20 border-emerald'
                          : isWrong
                          ? 'bg-ember/20 border-ember'
                          : picked !== null
                          ? 'border-gold/10 opacity-50'
                          : 'border-gold/30 hover:bg-gold/10'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {phase === 'win' && (
          <div className="card p-8 text-center space-y-3 animate-fadeIn">
            <div className="text-7xl victory">{char?.emoji ?? '🏆'}</div>
            <h2 className="title text-3xl text-emerald">ניצחת!</h2>
            <p className="text-parchment/80">הבסת את {guardian.name}</p>
            <p className="text-2xl text-gold">+{pointsEarned + 100} נקודות</p>
            <div className="flex gap-2 justify-center pt-3">
              {id === 8 ? (
                <Link href={isExpert ? '/expert' : '/map'} className="btn-gold">
                  חזרה למפה
                </Link>
              ) : (
                <Link href={isExpert ? `/expert` : `/minigame/${id}`} className="btn-gold">
                  {isExpert ? 'חזרה למפת המומחים' : '🎮 למיני משחק'}
                </Link>
              )}
            </div>
          </div>
        )}

        {phase === 'lose' && (
          <div className="card p-8 text-center space-y-3 animate-fadeIn">
            <div className="text-7xl defeated">{char?.emoji ?? '🥲'}</div>
            <h2 className="title text-3xl text-ember">הפסדת...</h2>
            <p className="text-parchment/80">חזור ולמד שוב — {guardian.name} עוד יתבוסס!</p>
            <div className="flex gap-2 justify-center pt-3">
              <button onClick={() => location.reload()} className="btn-gold">
                נסה שוב
              </button>
              <Link href={`/lesson/${id}`} className="btn-outline">
                לחזרה
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
