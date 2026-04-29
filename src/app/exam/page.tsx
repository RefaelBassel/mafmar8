'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { EXAM_PASSAGES } from '@/lib/content';
import { apiRefresh, apiSave, loadLocal } from '@/lib/client';
import type { StudentClient } from '@/lib/game-logic';
import TopBar from '@/components/TopBar';

type SelfRate = 'success' | 'partial' | 'fail';

export default function ExamPage() {
  const router = useRouter();
  const [student, setStudent] = useState<StudentClient | null>(null);
  const [passageIdx, setPassageIdx] = useState(0);
  const [qIdx, setQIdx] = useState(0);
  const [answer, setAnswer] = useState('');
  const [showModel, setShowModel] = useState(false);
  const [results, setResults] = useState<SelfRate[]>([]);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const local = loadLocal();
    if (!local) return router.replace('/');
    setStudent(local);
    apiRefresh(local.id).then(setStudent).catch(() => {});
  }, [router]);

  if (!student) return null;
  const passage = EXAM_PASSAGES[passageIdx];

  function rate(r: SelfRate) {
    setResults((a) => [...a, r]);
    setAnswer('');
    setShowModel(false);
    if (qIdx < passage.questions.length - 1) {
      setQIdx((x) => x + 1);
    } else if (passageIdx < EXAM_PASSAGES.length - 1) {
      setPassageIdx((x) => x + 1);
      setQIdx(0);
    } else {
      finish([...results, r]);
    }
  }

  async function finish(all: SelfRate[]) {
    setDone(true);
    const success = all.filter((r) => r === 'success').length;
    const partial = all.filter((r) => r === 'partial').length;
    const earned = success * 20 + partial * 10;
    if (student) {
      const updated = await apiSave({
        studentId: student.id,
        points: student.points + earned,
        achievementsToAdd: ['exam_completed'],
      });
      setStudent(updated);
    }
  }

  const totalQs = EXAM_PASSAGES.reduce((a, p) => a + p.questions.length, 0);
  const doneQs = EXAM_PASSAGES.slice(0, passageIdx).reduce((a, p) => a + p.questions.length, 0) + qIdx;

  if (done) {
    const success = results.filter((r) => r === 'success').length;
    const partial = results.filter((r) => r === 'partial').length;
    return (
      <main className="pb-12">
        <TopBar student={student} back="/map" />
        <div className="max-w-2xl mx-auto px-3 mt-4">
          <div className="card p-8 text-center space-y-3 animate-fadeIn">
            <div className="text-6xl">📝</div>
            <h2 className="title text-2xl text-gold-light">סיימת את הסימולציה!</h2>
            <div className="text-lg space-y-1">
              <p>✅ הצלחתי במלואן: <b className="text-emerald">{success}</b></p>
              <p>🟡 בערך: <b className="text-gold">{partial}</b></p>
              <p>🔴 לא הצלחתי: <b className="text-ember">{results.length - success - partial}</b></p>
            </div>
            <p className="text-gold text-xl">+{success * 20 + partial * 10} נקודות</p>
            <Link href="/map" className="btn-gold inline-block">חזרה למפה</Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="pb-12">
      <TopBar student={student} back="/map" />
      <div className="max-w-2xl mx-auto px-3 mt-4">
        <div className="card p-3 mb-3 text-center">
          <h1 className="title text-xl text-gold-light">📝 סימולציית מבחן מפמ"ר</h1>
          <p className="text-xs text-parchment/60 mt-1">
            סוגיה {passageIdx + 1}/{EXAM_PASSAGES.length} · שאלה {doneQs + 1}/{totalQs}
          </p>
        </div>

        <div className="parchment mb-3">
          <div className="font-bold mb-2 text-center" style={{ color: '#7a4f10' }}>
            {passage.title}
          </div>
          <p className="text-base">{passage.text}</p>
        </div>

        <div className="card p-4">
          <div className="font-bold text-gold-light mb-2">
            שאלה {qIdx + 1}: {passage.questions[qIdx].q}
          </div>
          <textarea
            className="input min-h-[120px]"
            placeholder="כתוב/י את התשובה כאן..."
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            disabled={showModel}
          />
          {!showModel ? (
            <button onClick={() => setShowModel(true)} className="btn-gold mt-3 w-full">
              הצג תשובה לדוגמה
            </button>
          ) : (
            <>
              <div className="parchment !text-sm mt-3">
                <b>תשובה לדוגמה:</b>
                <div className="mt-1">{passage.questions[qIdx].model}</div>
              </div>
              <div className="grid grid-cols-3 gap-2 mt-3">
                <button onClick={() => rate('success')} className="btn bg-emerald text-bg-deep">
                  ✅ הצלחתי
                </button>
                <button onClick={() => rate('partial')} className="btn bg-gold text-bg-deep">
                  🟡 בערך
                </button>
                <button onClick={() => rate('fail')} className="btn bg-ember text-white">
                  🔴 לא הצלחתי
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
