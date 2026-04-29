'use client';
import { useRouter } from 'next/navigation';
import type { StudentClient } from '@/lib/game-logic';
import { getLevel } from '@/lib/game-logic';
import { CHARACTERS } from '@/lib/content';
import { clearLocal } from '@/lib/client';

export default function TopBar({ student, back }: { student: StudentClient; back?: string }) {
  const router = useRouter();
  const lvl = getLevel(student.points);
  const char = CHARACTERS.find((c) => c.id === student.character);

  return (
    <header className="card mx-2 mt-2 px-3 py-2 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        {back && (
          <button onClick={() => router.push(back)} className="btn-outline !px-3 !py-2 text-sm">
            ← חזרה
          </button>
        )}
        <div className="flex items-center gap-2">
          <span className="text-2xl">{char?.emoji ?? '🧑‍🎓'}</span>
          <div>
            <div className="font-bold leading-tight">{student.name}</div>
            <div className="text-xs text-parchment/70">כיתה {student.classCode}</div>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <div className="text-center">
          <div className="text-xs text-parchment/60">דרגה</div>
          <div className="font-bold text-gold-light">{lvl.title}</div>
        </div>
        <div className="text-center">
          <div className="text-xs text-parchment/60">נקודות</div>
          <div className="font-bold text-gold">{student.points}</div>
        </div>
        <button
          onClick={() => {
            clearLocal();
            router.push('/');
          }}
          className="btn-outline !px-3 !py-2 text-sm"
          title="התנתקות"
        >
          יציאה
        </button>
      </div>
    </header>
  );
}
