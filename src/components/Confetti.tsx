'use client';
import { useEffect, useState } from 'react';

const COLORS = ['#d4a843', '#52c97a', '#ff6b6b', '#74b9ff', '#f5cf6e', '#a29bfe'];

export default function Confetti({ show, count = 80 }: { show: boolean; count?: number }) {
  const [pieces, setPieces] = useState<Array<{ id: number; left: string; bg: string; delay: string; duration: string; rotate: string }>>(
    []
  );
  useEffect(() => {
    if (!show) return setPieces([]);
    const arr = Array.from({ length: count }, (_, i) => ({
      id: i,
      left: Math.random() * 100 + '%',
      bg: COLORS[Math.floor(Math.random() * COLORS.length)],
      delay: Math.random() * 0.5 + 's',
      duration: 1.5 + Math.random() * 1.5 + 's',
      rotate: Math.random() * 360 + 'deg',
    }));
    setPieces(arr);
  }, [show, count]);
  if (!show) return null;
  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece"
          style={{
            left: p.left,
            top: '-20px',
            background: p.bg,
            animationDelay: p.delay,
            animationDuration: p.duration,
            transform: `rotate(${p.rotate})`,
          }}
        />
      ))}
    </div>
  );
}
