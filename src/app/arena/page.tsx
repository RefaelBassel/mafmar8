'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiArenaBoard, apiArenaSave, apiRefresh, apiSave, loadLocal } from '@/lib/client';
import { buildArenaQuiz } from '@/lib/questions';
import type { StudentClient } from '@/lib/game-logic';
import TopBar from '@/components/TopBar';

export default function ArenaPage() {
  const router = useRouter();
  const [student, setStudent] = useState<StudentClient | null>(null);
  const [phase, setPhase] = useState<'menu' | 'play' | 'done'>('menu');
  const [board, setBoard] = useState<any[]>([]);
  const [questions, setQuestions] = useState(() => buildArenaQuiz(20));
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [qStart, setQStart] = useState(0);
  const totalStartRef = useRef(0);

  useEffect(() => {
    const local = loadLocal();
    if (!local) return router.replace('/');
    setStudent(local);
    apiRefresh(local.id).then(setStudent).catch(() => {});
    if (local.classCode) apiArenaBoard(local.classCode).then(setBoard).catch(() => {});
  }, [router]);

  function start() {
    setQuestions(buildArenaQuiz(20));
    setIdx(0);
    setScore(0);
    setPicked(null);
    setQStart(performance.now());
    totalStartRef.current = performance.now();
    setPhase('play');
  }

  function pick(i: number) {
    if (picked !== null) return;
    setPicked(i);
    const q = questions[idx];
    const sec = (performance.now() - qStart) / 1000;
    let earned = 0;
    if (i === q.correct) {
      earned = 10 + Math.max(0, Math.round(5 - sec));
      setScore((s) => s + earned);
    }
    setTimeout(() => {
      if (idx === questions.length - 1) finish();
      else {
        setIdx((x) => x + 1);
        setPicked(null);
        setQStart(performance.now());
      }
    }, 700);
  }

  async function finish() {
    setPhase('done');
    const totalTime = Math.round((performance.now() - totalStartRef.current) / 1000);
    if (!student) return;
    await apiArenaSave(student.id, score, totalTime);
    const updated = await apiSave({
      studentId: student.id,
      points: student.points + score,
      bestArenaScore: score,
    });
    setStudent(updated);
    if (student.classCode) apiArenaBoard(student.classCode).then(setBoard);
  }

  if (!student) return null;

  return (
    <main className="pb-12">
      <TopBar student={student} back="/map" />
      <div className="max-w-2xl mx-auto px-3 mt-4">
        {phase === 'menu' && (
          <div className="card p-6 text-center space-y-3">
            <div className="text-6xl">⚡</div>
            <h1 className="title text-2xl text-gold-light">זירת המהירות</h1>
            <p className="text-parchment/80">
              20 שאלות אקראיות מכל הנושאים. ככל שתענה מהר יותר — תקבל יותר נקודות!
            </p>
            <p className="text-sm text-parchment/60">
              בסיס: 10 נקודות לכל נכון · בונוס מהירות: עד 5 נוספות לשאלה
            </p>
            <p>השיא שלך: <b className="text-gold">{student.bestArenaScore}</b></p>
            <button onClick={start} className="btn-gold text-lg">⚡ התחל</button>
            <div className="pt-4 border-t border-gold/20 mt-4 text-right">
              <h3 className="font-bold text-gold-light mb-2">🏆 לוח השיאים בכיתה</h3>
              {board.length === 0 && <p className="text-parchment/60 text-sm">עדיין אין שיאים.</p>}
              <ol className="space-y-1">
                {board.slice(0, 10).map((b, i) => (
                  <li key={b.id} className="flex justify-between text-sm">
                    <span>
                      {i + 1}. {b.name} {b.id === student.id && <span className="text-gold">(אתה)</span>}
                    </span>
                    <span className="text-gold">{b.bestScore}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
        {phase === 'play' && questions[idx] && (
          <ArenaQuestion
            q={questions[idx]}
            picked={picked}
            score={score}
            idx={idx}
            total={questions.length}
            onPick={pick}
            qStart={qStart}
          />
        )}
        {phase === 'done' && (
          <div className="card p-8 text-center space-y-3 animate-fadeIn">
            <div className="text-6xl">🏁</div>
            <h2 className="text-2xl text-gold-light font-bold">סיימת!</h2>
            <p className="text-3xl font-black text-gold">{score} נקודות</p>
            <p className="text-parchment/80">
              {score > student.bestArenaScore ? '🎉 שיא חדש!' : `השיא שלך: ${student.bestArenaScore}`}
            </p>
            <div className="flex gap-2 justify-center pt-3">
              <button onClick={start} className="btn-gold">סיבוב נוסף</button>
              <Link href="/map" className="btn-outline">חזרה למפה</Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

function ArenaQuestion({ q, picked, score, idx, total, onPick, qStart }: any) {
  const [secLeft, setSecLeft] = useState(5);
  useEffect(() => {
    const t = setInterval(() => {
      const sec = (performance.now() - qStart) / 1000;
      setSecLeft(Math.max(0, 5 - sec));
    }, 100);
    return () => clearInterval(t);
  }, [qStart]);
  return (
    <div className="card p-5 animate-fadeIn">
      <div className="flex justify-between text-sm text-parchment/70 mb-2">
        <span>שאלה {idx + 1} / {total}</span>
        <span>נקודות: <b className="text-gold">{score}</b></span>
        <span>בונוס: <b className="text-emerald">+{Math.round(secLeft)}</b></span>
      </div>
      <h3 className={`text-lg font-bold mb-3 ${q.isRashi ? 'rashi text-2xl' : ''}`}>{q.question}</h3>
      <div className="space-y-2">
        {q.options.map((opt: string, i: number) => {
          const isPicked = picked === i;
          const isCorrect = picked !== null && i === q.correct;
          const isWrong = isPicked && i !== q.correct;
          return (
            <button
              key={i}
              onClick={() => onPick(i)}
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
  );
}
