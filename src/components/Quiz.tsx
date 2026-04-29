'use client';
import { useState } from 'react';
import type { QuizQuestion } from '@/lib/questions';

export default function Quiz({
  questions,
  onComplete,
}: {
  questions: QuizQuestion[];
  onComplete: (percent: number, correctCount: number) => void;
}) {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);

  if (!questions.length) return <div className="text-center py-8">אין שאלות זמינות.</div>;

  const q = questions[idx];

  function pick(i: number) {
    if (picked !== null) return;
    setPicked(i);
    if (i === q.correct) setCorrect((c) => c + 1);
  }

  function next() {
    if (idx === questions.length - 1) {
      const pct = Math.round((correct / questions.length) * 100);
      setDone(true);
      onComplete(pct, correct);
    } else {
      setIdx((i) => i + 1);
      setPicked(null);
    }
  }

  if (done) {
    const pct = Math.round((correct / questions.length) * 100);
    return (
      <div className="card p-6 text-center animate-fadeIn">
        <div className="text-5xl mb-3">{pct >= 70 ? '🎉' : pct >= 50 ? '👍' : '💪'}</div>
        <h3 className="text-xl font-bold text-gold-light mb-2">החידון הסתיים!</h3>
        <p className="text-3xl font-black text-gold">{pct}%</p>
        <p className="text-parchment/70 mt-1">
          {correct} מתוך {questions.length} נכונות
        </p>
      </div>
    );
  }

  return (
    <div className="card p-5 animate-fadeIn">
      <div className="flex justify-between text-sm text-parchment/70 mb-3">
        <span>שאלה {idx + 1} מתוך {questions.length}</span>
        <span>נכונות: {correct}</span>
      </div>
      <h3 className={`text-lg sm:text-xl font-bold mb-4 ${q.isRashi ? 'rashi text-2xl' : ''}`}>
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
                  ? 'bg-emerald/20 border-emerald text-emerald'
                  : isWrong
                  ? 'bg-ember/20 border-ember text-ember'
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
      {picked !== null && (
        <div className="mt-4">
          {q.explain && (
            <div className="text-sm text-parchment/70 mb-3 p-3 bg-bg-deep/50 rounded-lg">
              💡 {q.explain}
            </div>
          )}
          <button onClick={next} className="btn-gold w-full">
            {idx === questions.length - 1 ? 'סיום' : 'הבא'}
          </button>
        </div>
      )}
    </div>
  );
}
