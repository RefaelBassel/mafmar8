'use client';
import { useEffect, useMemo, useState } from 'react';
import type { Term } from '@/lib/content';
import { shuffle } from '@/lib/questions';

export default function MatchGame({
  terms,
  onComplete,
}: {
  terms: Term[];
  onComplete: (matchedCount: number) => void;
}) {
  const sample = useMemo(() => shuffle(terms).slice(0, 6), [terms]);
  const [leftOrder] = useState(() => shuffle(sample.map((_, i) => i)));
  const [rightOrder] = useState(() => shuffle(sample.map((_, i) => i)));
  const [pickedLeft, setPickedLeft] = useState<number | null>(null);
  const [pickedRight, setPickedRight] = useState<number | null>(null);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [wrong, setWrong] = useState<{ l: number; r: number } | null>(null);

  useEffect(() => {
    if (pickedLeft !== null && pickedRight !== null) {
      if (pickedLeft === pickedRight) {
        const next = new Set(matched);
        next.add(pickedLeft);
        setMatched(next);
        setPickedLeft(null);
        setPickedRight(null);
        if (next.size === sample.length) {
          setTimeout(() => onComplete(next.size), 400);
        }
      } else {
        setWrong({ l: pickedLeft, r: pickedRight });
        setTimeout(() => {
          setWrong(null);
          setPickedLeft(null);
          setPickedRight(null);
        }, 600);
      }
    }
  }, [pickedLeft, pickedRight, matched, sample.length, onComplete]);

  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="space-y-2">
        <div className="text-center text-sm text-parchment/60 mb-1">מונחים</div>
        {leftOrder.map((i) => {
          const isMatched = matched.has(i);
          const isPicked = pickedLeft === i;
          const isWrong = wrong?.l === i;
          return (
            <button
              key={`L${i}`}
              disabled={isMatched}
              onClick={() => setPickedLeft(i)}
              className={`w-full p-3 rounded-xl text-sm font-bold transition ${
                isMatched
                  ? 'bg-emerald/10 border border-emerald/40 text-emerald/60 line-through'
                  : isWrong
                  ? 'bg-ember/20 border border-ember shake'
                  : isPicked
                  ? 'bg-gold/20 border-2 border-gold'
                  : 'bg-bg-deep/40 border border-gold/20 hover:border-gold'
              }`}
            >
              {sample[i].term}
            </button>
          );
        })}
      </div>
      <div className="space-y-2">
        <div className="text-center text-sm text-parchment/60 mb-1">משמעויות</div>
        {rightOrder.map((i) => {
          const isMatched = matched.has(i);
          const isPicked = pickedRight === i;
          const isWrong = wrong?.r === i;
          return (
            <button
              key={`R${i}`}
              disabled={isMatched}
              onClick={() => setPickedRight(i)}
              className={`w-full p-3 rounded-xl text-xs leading-snug transition text-right ${
                isMatched
                  ? 'bg-emerald/10 border border-emerald/40 text-emerald/60 line-through'
                  : isWrong
                  ? 'bg-ember/20 border border-ember shake'
                  : isPicked
                  ? 'bg-gold/20 border-2 border-gold'
                  : 'bg-bg-deep/40 border border-gold/20 hover:border-gold'
              }`}
            >
              {sample[i].meaning}
            </button>
          );
        })}
      </div>
    </div>
  );
}
