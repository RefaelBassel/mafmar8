'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CHARACTERS } from '@/lib/content';
import { apiSave, loadLocal } from '@/lib/client';
import type { StudentClient } from '@/lib/game-logic';

export default function SelectCharacterPage() {
  const router = useRouter();
  const [student, setStudent] = useState<StudentClient | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const s = loadLocal();
    if (!s) return router.replace('/');
    if (s.character) return router.replace('/map');
    setStudent(s);
  }, [router]);

  async function confirm() {
    if (!picked || !student) return;
    setSaving(true);
    await apiSave({ studentId: student.id, character: picked });
    router.push('/map');
  }

  if (!student) return null;
  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="card max-w-2xl w-full p-6 sm:p-8 animate-fadeIn">
        <h1 className="title text-2xl font-black text-gold-light text-center mb-2">
          בחר/י דמות להרפתקה
        </h1>
        <p className="text-parchment/70 text-center mb-6">
          הדמות תלווה אותך בכל שלבי המסע — אפשר לבחור פעם אחת בלבד
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {CHARACTERS.map((c) => (
            <button
              key={c.id}
              onClick={() => setPicked(c.id)}
              className={`p-4 rounded-2xl border-2 transition-all ${
                picked === c.id
                  ? 'bg-gold/15 border-gold animate-pulseGold'
                  : 'border-gold/20 hover:border-gold/60 bg-bg-deep/40'
              }`}
            >
              <div className="text-5xl mb-2">{c.emoji}</div>
              <div className="font-bold text-gold-light">{c.name}</div>
              <div className="text-xs text-parchment/70 mt-1">{c.desc}</div>
            </button>
          ))}
        </div>
        <button
          onClick={confirm}
          disabled={!picked || saving}
          className="btn-gold w-full mt-6 text-lg disabled:opacity-50"
        >
          {saving ? 'שומר...' : 'יוצא להרפתקה ⚔️'}
        </button>
      </div>
    </main>
  );
}
