'use client';
import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  DISCUSSION_TERMS,
  DISCUSSION_TERMS_2,
  LESSONS,
  PUNCTUATION_RULES,
  RASHI_WORDS,
  SEDARIM,
} from '@/lib/content';
import { buildLessonQuiz } from '@/lib/questions';
import { apiRefresh, apiSave, loadLocal } from '@/lib/client';
import type { StudentClient } from '@/lib/game-logic';
import { lessonStatus } from '@/lib/game-logic';
import TopBar from '@/components/TopBar';
import Quiz from '@/components/Quiz';
import Flashcards from '@/components/Flashcards';
import MatchGame from '@/components/MatchGame';

type Tab = 'learn' | 'flash' | 'match' | 'quiz';

function tabsForLesson(id: number): Tab[] {
  if (id === 1 || id === 2) return ['learn', 'flash', 'match', 'quiz'];
  if (id === 3) return ['learn', 'match', 'quiz'];
  if (id === 4) return ['learn', 'flash', 'quiz'];
  if (id === 5 || id === 6) return ['learn', 'quiz'];
  return ['quiz'];
}

const TAB_LABELS: Record<Tab, string> = {
  learn: 'למידה',
  flash: 'כרטיסיות',
  match: 'התאמה',
  quiz: 'חידון',
};

export default function LessonPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = Number(params.id);
  const lesson = LESSONS.find((l) => l.id === id);
  const [student, setStudent] = useState<StudentClient | null>(null);
  const [tab, setTab] = useState<Tab>('learn');
  const tabs = tabsForLesson(id);
  const quizQuestions = useMemo(() => buildLessonQuiz(id, false), [id]);

  useEffect(() => {
    const local = loadLocal();
    if (!local) return router.replace('/');
    setStudent(local);
    apiRefresh(local.id).then(setStudent).catch(() => {});
    setTab(tabsForLesson(id)[0]);
  }, [router, id]);

  if (!student || !lesson) return null;

  async function onQuizComplete(percent: number, _correct: number) {
    if (!student) return;
    const pointsEarned = _correct * 15;
    const updated = await apiSave({
      studentId: student.id,
      points: student.points + pointsEarned,
      lesson: {
        lessonId: id,
        progress: Math.max(50, percent),
        quizBest: percent,
        quizAttempts: 1,
      },
    });
    setStudent(updated);
  }

  async function onMatchComplete(matched: number, total: number) {
    if (!student) return;
    const isPerfect = matched === total;
    // 10 points per correct match. Perfect-round bonus only when nothing was missed.
    const earned = matched * 10 + (isPerfect ? 30 : 0);
    const updated = await apiSave({
      studentId: student.id,
      points: student.points + earned,
      lesson: { lessonId: id, progress: 30 },
    });
    setStudent(updated);
  }

  const lp = student.lessons.find((l) => l.lessonId === id && !l.isExpert);
  const status = lessonStatus(id, student.lessons, false);

  return (
    <main className="pb-12">
      <TopBar student={student} back="/map" />
      <div className="max-w-3xl mx-auto px-3 mt-4">
        <div className="card p-4 mb-3 flex items-center gap-3">
          <div className="text-4xl">{lesson.icon}</div>
          <div className="flex-1">
            <h1 className="title text-xl font-bold text-gold-light">
              שלב {lesson.id}: {lesson.title}
            </h1>
            <p className="text-parchment/70 text-sm">{lesson.subtitle}</p>
          </div>
          {status === 'battle-ready' && (
            <Link href={`/battle/${id}`} className="btn-gold">
              ⚔️ לקרב
            </Link>
          )}
          {status === 'completed' && lp?.miniGameDone && (
            <span className="text-emerald font-bold">✅ הושלם</span>
          )}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-3">
          {tabs.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2 rounded-t-xl font-bold text-sm transition ${
                tab === t
                  ? 'bg-bg-card border-x border-t border-gold/30 text-gold-light'
                  : 'bg-bg-deep/40 text-parchment/60 hover:text-parchment'
              }`}
            >
              {TAB_LABELS[t]}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="card p-5 min-h-[300px]">
          {tab === 'learn' && <LessonLearnContent id={id} />}
          {tab === 'flash' && <FlashcardsTab id={id} />}
          {tab === 'match' && <MatchTab id={id} onComplete={onMatchComplete} />}
          {tab === 'quiz' && (
            <Quiz questions={quizQuestions} onComplete={onQuizComplete} />
          )}
        </div>

        {lp?.quizBest !== undefined && lp.quizBest >= 50 && !lp.battleDone && (
          <Link href={`/battle/${id}`} className="btn-gold w-full mt-4 block text-center text-lg">
            ⚔️ קרב הבוס מחכה!
          </Link>
        )}
        {lp?.battleDone && !lp.miniGameDone && id !== 8 && (
          <Link
            href={`/minigame/${id}`}
            className="btn-outline w-full mt-4 block text-center"
          >
            🎮 מיני משחק (בונוס — לא חובה להתקדם)
          </Link>
        )}
      </div>
    </main>
  );
}

function LessonLearnContent({ id }: { id: number }) {
  if (id === 1) {
    return (
      <div className="space-y-3">
        <h2 className="title text-lg text-gold-light">17 מונחי דיון ראשונים</h2>
        <p className="text-sm text-parchment/70 mb-3">
          מונחי הדיון הם מילות הקישור של הגמרא — שלטי הניווט שמסבירים מה קורה בסוגיה.
        </p>
        <ul className="space-y-2">
          {DISCUSSION_TERMS.map((t) => (
            <li key={t.term} className="border-r-2 border-gold pr-3">
              <div className="font-bold text-gold-light">{t.term}</div>
              <div className="text-sm text-parchment/80">{t.meaning}</div>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (id === 2) {
    return (
      <div className="space-y-3">
        <h2 className="title text-lg text-gold-light">17 מונחי דיון נוספים</h2>
        <ul className="space-y-2">
          {DISCUSSION_TERMS_2.map((t) => (
            <li key={t.term} className="border-r-2 border-gold pr-3">
              <div className="font-bold text-gold-light">{t.term}</div>
              <div className="text-sm text-parchment/80">{t.meaning}</div>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (id === 3) {
    return (
      <div className="space-y-3">
        <h2 className="title text-lg text-gold-light">ששת סדרי המשנה</h2>
        <p className="text-sm text-parchment/70">המשנה מחולקת ל-6 סדרים עיקריים:</p>
        {SEDARIM.map((s) => (
          <div key={s.name} className="border-r-2 border-gold pr-3">
            <div className="font-bold text-gold-light">{s.name}</div>
            <div className="text-sm text-parchment/80">{s.topic}</div>
            <div className="text-xs text-parchment/60 mt-1">
              מסכתות: {s.masekhtot.join(', ')}
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (id === 4) {
    return (
      <div className="space-y-3">
        <h2 className="title text-lg text-gold-light">כתב רש"י</h2>
        <p className="text-sm text-parchment/70 mb-3">
          רש"י (רבי שלמה יצחקי) פירש את התלמוד והמקרא. בדפוס משתמשים ב"כתב רש"י" שונה מהאות הרגילה.
          חשוב להכיר את האותיות המיוחדות.
        </p>
        <div className="grid sm:grid-cols-2 gap-2">
          {RASHI_WORDS.map((w, i) => (
            <div key={i} className="bg-bg-deep/40 rounded-lg p-3">
              <div className="rashi text-xl text-gold-light">{w.rashi}</div>
              <div className="text-sm text-parchment/70 mt-1">= {w.print}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (id === 5) {
    return (
      <div className="space-y-3">
        <h2 className="title text-lg text-gold-light">כללי פיסוק הגמרא</h2>
        <p className="text-sm text-parchment/70 mb-3">
          הגמרא נכתבה בלי סימני פיסוק. שלושה כללי אצבע יעזרו לפסק נכון:
        </p>
        {PUNCTUATION_RULES.map((r) => (
          <div key={r.name} className="bg-bg-deep/40 rounded-xl p-4 border border-gold/20">
            <div className="font-bold text-gold-light mb-1">{r.name}</div>
            <div className="text-sm">{r.desc}</div>
          </div>
        ))}
      </div>
    );
  }
  if (id === 6) {
    return (
      <div className="space-y-3">
        <h2 className="title text-lg text-gold-light">מד"ט: מקרה, דין וטעם</h2>
        <p className="text-sm text-parchment/70">
          כדי להבין סוגיה הלכתית נחפש שלושה מרכיבים:
        </p>
        <div className="bg-bg-deep/40 rounded-xl p-4 border-r-4 border-gold">
          <div className="font-bold text-gold-light">מקרה</div>
          <div className="text-sm">תיאור המצב העובדתי שעליו דנים.</div>
        </div>
        <div className="bg-bg-deep/40 rounded-xl p-4 border-r-4 border-emerald">
          <div className="font-bold text-emerald">דין</div>
          <div className="text-sm">
            ההכרעה ההלכתית — חייב/פטור/מותר/אסור/כשר/פסול וכו'.
          </div>
        </div>
        <div className="bg-bg-deep/40 rounded-xl p-4 border-r-4 border-ember">
          <div className="font-bold text-ember">טעם</div>
          <div className="text-sm">
            הנימוק או ההסבר — לרוב פסוק מהתורה או סברא הגיונית.
          </div>
        </div>
      </div>
    );
  }
  if (id === 7) {
    return (
      <div className="text-center space-y-3">
        <div className="text-5xl">⚔️</div>
        <h2 className="title text-lg text-gold-light">תרגול משולב</h2>
        <p className="text-parchment/70">
          חידון מסכם הכולל שאלות מכל הנושאים שלמדנו — מונחים, סדרים, פיסוק ומד"ט.
          עברו ישירות לטאב "חידון".
        </p>
      </div>
    );
  }
  if (id === 8) {
    return (
      <div className="text-center space-y-3">
        <div className="text-5xl">🏆</div>
        <h2 className="title text-lg text-gold-light">מבחן מסכם — סימולציית מפמ"ר</h2>
        <p className="text-parchment/70">
          14 שאלות מכל הנושאים: מונחי דיון, סדרי המשנה, כתב רש"י, פיסוק ומד"ט.
        </p>
        <p className="text-sm text-parchment/60">
          שאלות פתוחות עם טקסטים אמיתיים זמינות במצב "סימולציית מבחן" בעמוד הראשי.
        </p>
      </div>
    );
  }
  return null;
}

function FlashcardsTab({ id }: { id: number }) {
  if (id === 1) return <Flashcards terms={DISCUSSION_TERMS} />;
  if (id === 2) return <Flashcards terms={DISCUSSION_TERMS_2} />;
  if (id === 4)
    return (
      <Flashcards
        terms={RASHI_WORDS.map((w) => ({ term: w.rashi, meaning: w.print }))}
        isRashi
      />
    );
  return null;
}

function MatchTab({
  id,
  onComplete,
}: {
  id: number;
  onComplete: (matched: number, total: number) => void;
}) {
  if (id === 1) return <MatchGame terms={DISCUSSION_TERMS} onComplete={onComplete} />;
  if (id === 2) return <MatchGame terms={DISCUSSION_TERMS_2} onComplete={onComplete} />;
  if (id === 3)
    return (
      <MatchGame
        terms={SEDARIM.map((s) => ({ term: s.name, meaning: s.topic }))}
        onComplete={onComplete}
      />
    );
  return null;
}
