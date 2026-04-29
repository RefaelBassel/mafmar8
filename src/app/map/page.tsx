'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { LESSONS, CHARACTERS } from '@/lib/content';
import { apiRefresh, loadLocal } from '@/lib/client';
import { expertUnlocked, getStars, lessonStatus } from '@/lib/game-logic';
import type { StudentClient } from '@/lib/game-logic';
import TopBar from '@/components/TopBar';

export default function MapPage() {
  const router = useRouter();
  const [student, setStudent] = useState<StudentClient | null>(null);

  useEffect(() => {
    const local = loadLocal();
    if (!local) return router.replace('/');
    if (!local.character) return router.replace('/select-character');
    setStudent(local);
    apiRefresh(local.id).then(setStudent).catch(() => {});
  }, [router]);

  if (!student) return null;
  const char = CHARACTERS.find((c) => c.id === student.character);
  const expertOk = expertUnlocked(student.lessons);

  return (
    <main className="pb-12">
      <TopBar student={student} />

      <div className="max-w-3xl mx-auto px-3 mt-4">
        <div className="card p-4 mb-4 flex flex-wrap gap-2 justify-around">
          <Link href="/arena" className="btn-outline">⚡ זירת מהירות</Link>
          <Link href="/exam" className="btn-outline">📝 סימולציית מבחן</Link>
          {expertOk ? (
            <Link href="/expert" className="btn-gold">🔥 עולם המומחים</Link>
          ) : (
            <button disabled className="btn-outline opacity-50" title="נפתח אחרי השלמת כל 8 השלבים">
              🔥 עולם המומחים (נעול)
            </button>
          )}
        </div>

        <div className="text-center mb-2">
          <h2 className="title text-2xl text-gold-light">מפת ההרפתקה</h2>
          <p className="text-parchment/60 text-sm">8 שלבים לקראת המבחן</p>
        </div>

        <div className="relative pl-4 pr-4 py-4">
          <div className="map-path right-1/2 translate-x-1/2 top-4 bottom-4" />
          <div className="space-y-4 relative z-10">
            {LESSONS.map((l, idx) => {
              const status = lessonStatus(l.id, student.lessons, false);
              const lp = student.lessons.find((x) => x.lessonId === l.id && !x.isExpert);
              const stars = lp ? getStars(lp.quizBest) : 0;
              const locked = status === 'locked';
              const completed = status === 'completed';
              const battleReady = status === 'battle-ready';

              return (
                <div key={l.id} className={`flex items-center gap-3 ${idx % 2 === 0 ? '' : 'flex-row-reverse'}`}>
                  <div className="flex-1">
                    <Link
                      href={locked ? '#' : `/lesson/${l.id}`}
                      className={`block card p-4 transition-all ${
                        locked
                          ? 'opacity-50 grayscale pointer-events-none'
                          : battleReady
                          ? 'border-ember animate-pulseGold'
                          : completed
                          ? 'border-emerald'
                          : 'hover:border-gold'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="text-3xl">{l.icon}</div>
                        <div className="flex-1">
                          <div className="font-bold text-gold-light">
                            שלב {l.id}: {l.title}
                          </div>
                          <div className="text-sm text-parchment/70">{l.subtitle}</div>
                          <div className="text-xs mt-1">
                            {locked && <span>🔒 נעול</span>}
                            {completed && <span className="text-emerald">✅ הושלם</span>}
                            {battleReady && <span className="text-ember">⚔️ מוכן לקרב!</span>}
                            {!locked && !completed && !battleReady && <span>זמין ללימוד</span>}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-gold">
                            {Array.from({ length: 3 }).map((_, i) => (
                              <span key={i} className={i < stars ? 'opacity-100' : 'opacity-20'}>
                                ★
                              </span>
                            ))}
                          </div>
                          {lp && (
                            <div className="text-xs text-parchment/60 mt-1">
                              ציון: {lp.quizBest}%
                            </div>
                          )}
                        </div>
                      </div>
                    </Link>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-bg-deep border-2 border-gold flex items-center justify-center text-xl">
                    {completed ? '✅' : battleReady ? '⚔️' : locked ? '🔒' : char?.emoji ?? '✨'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </main>
  );
}
