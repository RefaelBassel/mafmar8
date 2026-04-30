'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Term } from '@/lib/content';
import { shuffle } from '@/lib/questions';

/**
 * Matching exercise.
 *
 * Pedagogical rule (per teacher request): a wrong pick is permanent — both
 * the term and the meaning that were chosen become "burned" and unavailable
 * for the rest of the round. This:
 *   - prevents trial-and-error learning,
 *   - reflects the student's actual mastery in the score,
 *   - mirrors how a real exam works.
 *
 * The round ends when every item is either matched or burned. The parent
 * receives both the number of correct matches AND the total, so it can grant
 * a perfect-completion bonus only when warranted.
 */
export default function MatchGame({
  terms,
  onComplete,
}: {
  terms: Term[];
  onComplete: (matchedCount: number, total: number) => void;
}) {
  const sample = useMemo(() => shuffle(terms).slice(0, 6), [terms]);
  const [leftOrder] = useState(() => shuffle(sample.map((_, i) => i)));
  const [rightOrder] = useState(() => shuffle(sample.map((_, i) => i)));
  const [pickedLeft, setPickedLeft] = useState<number | null>(null);
  const [pickedRight, setPickedRight] = useState<number | null>(null);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [burnedLeft, setBurnedLeft] = useState<Set<number>>(new Set());
  const [burnedRight, setBurnedRight] = useState<Set<number>>(new Set());
  const [wrong, setWrong] = useState<{ l: number; r: number } | null>(null);
  const finishedRef = useRef(false);

  // Resolve a pair when both sides are picked
  useEffect(() => {
    if (pickedLeft === null || pickedRight === null) return;
    if (pickedLeft === pickedRight) {
      const next = new Set(matched);
      next.add(pickedLeft);
      setMatched(next);
      setPickedLeft(null);
      setPickedRight(null);
    } else {
      // Wrong — burn both and surface a brief red highlight before the disable kicks in.
      setWrong({ l: pickedLeft, r: pickedRight });
      const wrongL = pickedLeft;
      const wrongR = pickedRight;
      setTimeout(() => {
        setBurnedLeft((b) => new Set(b).add(wrongL));
        setBurnedRight((b) => new Set(b).add(wrongR));
        setWrong(null);
        setPickedLeft(null);
        setPickedRight(null);
      }, 700);
    }
  }, [pickedLeft, pickedRight, matched]);

  // End round when nothing is left to play
  useEffect(() => {
    if (finishedRef.current) return;
    const consumedLefts = matched.size + burnedLeft.size;
    if (consumedLefts >= sample.length) {
      finishedRef.current = true;
      setTimeout(() => onComplete(matched.size, sample.length), 600);
    }
  }, [matched, burnedLeft, sample.length, onComplete]);

  const remaining = sample.length - matched.size - burnedLeft.size;

  return (
    <div className="space-y-3">
      <div className="text-center text-sm text-parchment/70">
        ✅ נכונות: <b className="text-emerald">{matched.size}</b> ·
        ❌ טעויות: <b className="text-ember">{burnedLeft.size}</b> ·
        ⏳ נשארו: <b>{remaining}</b>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <div className="text-center text-sm text-parchment/60 mb-1">מונחים</div>
          {leftOrder.map((i) => {
            const isMatched = matched.has(i);
            const isBurned = burnedLeft.has(i);
            const isPicked = pickedLeft === i;
            const isWrong = wrong?.l === i;
            const disabled = isMatched || isBurned;
            return (
              <button
                key={`L${i}`}
                disabled={disabled}
                onClick={() => setPickedLeft(i)}
                className={`w-full p-3 rounded-xl text-sm font-bold transition text-right ${
                  isMatched
                    ? 'bg-emerald/15 border-2 border-emerald text-emerald'
                    : isBurned
                    ? 'bg-ember/15 border-2 border-ember text-ember line-through opacity-70'
                    : isWrong
                    ? 'bg-ember/30 border-2 border-ember shake'
                    : isPicked
                    ? 'bg-gold/20 border-2 border-gold'
                    : 'bg-bg-deep/40 border border-gold-light/40 hover:border-gold'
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
            const isBurned = burnedRight.has(i);
            const isPicked = pickedRight === i;
            const isWrong = wrong?.r === i;
            const disabled = isMatched || isBurned;
            return (
              <button
                key={`R${i}`}
                disabled={disabled}
                onClick={() => setPickedRight(i)}
                className={`w-full p-3 rounded-xl text-xs leading-snug transition text-right ${
                  isMatched
                    ? 'bg-emerald/15 border-2 border-emerald text-emerald'
                    : isBurned
                    ? 'bg-ember/15 border-2 border-ember text-ember line-through opacity-70'
                    : isWrong
                    ? 'bg-ember/30 border-2 border-ember shake'
                    : isPicked
                    ? 'bg-gold/20 border-2 border-gold'
                    : 'bg-bg-deep/40 border border-gold-light/40 hover:border-gold'
                }`}
              >
                {sample[i].meaning}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
