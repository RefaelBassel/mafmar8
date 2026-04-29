'use client';
import { useState } from 'react';
import type { Term } from '@/lib/content';

export default function Flashcards({ terms, isRashi = false }: { terms: Term[]; isRashi?: boolean }) {
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const t = terms[idx];

  function next() {
    setFlipped(false);
    setIdx((i) => (i + 1) % terms.length);
  }
  function prev() {
    setFlipped(false);
    setIdx((i) => (i - 1 + terms.length) % terms.length);
  }

  return (
    <div className="space-y-3">
      <div className="text-sm text-parchment/70 text-center">
        כרטיסיה {idx + 1} מתוך {terms.length} — לחץ/י על הכרטיסיה כדי להפוך
      </div>
      <button
        onClick={() => setFlipped((f) => !f)}
        className="w-full min-h-[200px] card p-6 flex items-center justify-center text-center transition hover:border-gold"
      >
        {flipped ? (
          <p className="text-lg leading-relaxed">{t.meaning}</p>
        ) : (
          <p className={`font-bold text-2xl text-gold-light ${isRashi ? 'rashi text-3xl' : ''}`}>
            {t.term}
          </p>
        )}
      </button>
      <div className="flex justify-between gap-2">
        <button onClick={prev} className="btn-outline flex-1">→ קודם</button>
        <button onClick={next} className="btn-outline flex-1">הבא ←</button>
      </div>
    </div>
  );
}
