'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  apiAddStudent,
  apiClassRoster,
  apiRemoveStudent,
  apiTeacherLogin,
} from '@/lib/client';
import { CHARACTERS } from '@/lib/content';

const TEACHER_LS_KEY = 'gemara_teacher_v1';

export default function TeacherPage() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [pw, setPw] = useState('');
  const [loggedCode, setLoggedCode] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [newName, setNewName] = useState('');

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem(TEACHER_LS_KEY) : null;
    if (saved) {
      setLoggedCode(saved);
      apiClassRoster(saved).then(setData).catch(() => {});
    }
  }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      await apiTeacherLogin(code, pw);
      localStorage.setItem(TEACHER_LS_KEY, code.trim().toLowerCase());
      setLoggedCode(code.trim().toLowerCase());
      const d = await apiClassRoster(code);
      setData(d);
    } catch (e: any) {
      setErr('פרטי כניסה שגויים');
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem(TEACHER_LS_KEY);
    setLoggedCode(null);
    setData(null);
  }

  async function add() {
    if (!loggedCode || !newName.trim()) return;
    const d = await apiAddStudent(loggedCode, newName);
    setData(d);
    setNewName('');
  }

  async function remove(id: number, name: string) {
    if (!loggedCode) return;
    if (!confirm(`להסיר את ${name}?`)) return;
    const d = await apiRemoveStudent(loggedCode, id);
    setData(d);
  }

  if (!loggedCode) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4">
        <div className="card max-w-md w-full p-6 text-right">
          <Link href="/" className="text-sm text-parchment/60 hover:underline">← חזרה</Link>
          <h1 className="title text-2xl text-gold-light mt-2 text-center mb-4">כניסת מורה</h1>
          <form onSubmit={login} className="space-y-3">
            <input
              className="input"
              placeholder="קוד כיתה"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
            <input
              type="password"
              className="input"
              placeholder='סיסמה (ברירת מחדל: "mora2026" או קוד הכיתה)'
              value={pw}
              onChange={(e) => setPw(e.target.value)}
            />
            {err && <div className="text-ember text-sm">{err}</div>}
            <button className="btn-gold w-full" disabled={loading}>
              {loading ? 'מתחבר...' : 'כניסה'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  if (!data) return <main className="p-6 text-center">טוען...</main>;

  const rawStuds: any[] = data.students;
  // Sort by achievement: points → battles won → progress (all descending).
  // Inactive students (0 points & 0 battles) sink to the bottom but stay alphabetical there.
  const studs = [...rawStuds].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.battlesWon !== a.battlesWon) return b.battlesWon - a.battlesWon;
    if (b.avgProgress !== a.avgProgress) return b.avgProgress - a.avgProgress;
    return a.name.localeCompare(b.name, 'he');
  });
  const totalPoints = studs.reduce((a, s) => a + s.points, 0);
  const avgPoints = studs.length ? Math.round(totalPoints / studs.length) : 0;
  const totalProgress = studs.reduce((a, s) => a + s.avgProgress, 0);
  const avgProgress = studs.length ? Math.round(totalProgress / studs.length) : 0;

  function rankBadge(idx: number, points: number) {
    if (points === 0) return <span className="text-parchment/40">–</span>;
    if (idx === 0) return <span title="מקום ראשון">🥇</span>;
    if (idx === 1) return <span title="מקום שני">🥈</span>;
    if (idx === 2) return <span title="מקום שלישי">🥉</span>;
    return <span className="text-parchment/60 text-sm">#{idx + 1}</span>;
  }

  return (
    <main className="pb-12">
      <header className="card mx-2 mt-2 px-3 py-2 flex items-center justify-between gap-3">
        <div>
          <div className="font-bold text-gold-light">לוח בקרה — כיתה {loggedCode}</div>
          <div className="text-xs text-parchment/60">{studs.length} תלמידים</div>
        </div>
        <button onClick={logout} className="btn-outline !px-3 !py-2 text-sm">
          יציאה
        </button>
      </header>

      <div className="max-w-5xl mx-auto px-3 mt-4 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat label="תלמידים" value={studs.length} />
          <Stat label="ממוצע נקודות" value={avgPoints} />
          <Stat label="ממוצע התקדמות" value={`${avgProgress}%`} />
          <Stat
            label="קרבות שנוצחו"
            value={studs.reduce((a, s) => a + s.battlesWon, 0)}
          />
        </div>

        <div className="card p-4">
          <h3 className="font-bold text-gold-light mb-2">הוספת תלמיד</h3>
          <div className="flex gap-2">
            <input
              className="input flex-1"
              placeholder="שם התלמיד/ה"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <button onClick={add} className="btn-gold">הוסף</button>
          </div>
        </div>

        <div className="card p-2 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-gold-light">
              <tr>
                <th className="p-2 text-center w-12">דירוג</th>
                <th className="text-right p-2">שם</th>
                <th className="p-2">דמות</th>
                <th className="p-2">נקודות</th>
                <th className="p-2">קרבות</th>
                <th className="p-2">התקדמות</th>
                <th className="p-2">פעיל לאחרונה</th>
                <th className="p-2"></th>
              </tr>
            </thead>
            <tbody>
              {studs.map((s, idx) => {
                const ch = CHARACTERS.find((c) => c.id === s.character);
                const isTop3 = idx < 3 && s.points > 0;
                return (
                  <tr
                    key={s.id}
                    className={`border-t border-gold-light/20 ${
                      isTop3 ? 'bg-gold-light/10' : ''
                    }`}
                  >
                    <td className="p-2 text-center text-xl">{rankBadge(idx, s.points)}</td>
                    <td className="p-2 font-bold">{s.name}</td>
                    <td className="p-2 text-center text-2xl">{ch?.emoji ?? '–'}</td>
                    <td className="p-2 text-center text-gold font-bold">{s.points}</td>
                    <td className="p-2 text-center">{s.battlesWon}/8</td>
                    <td className="p-2">
                      <div className="hp-bar w-24 mx-auto">
                        <div
                          className="hp-bar-fill player"
                          style={{ width: `${s.avgProgress}%` }}
                        />
                      </div>
                      <div className="text-xs text-center mt-1">{s.avgProgress}%</div>
                    </td>
                    <td className="p-2 text-center text-xs text-parchment/60">
                      {s.lastActive ? new Date(s.lastActive).toLocaleString('he-IL') : '–'}
                    </td>
                    <td className="p-2 text-center">
                      <button
                        onClick={() => remove(s.id, s.name)}
                        className="text-ember hover:underline text-sm"
                      >
                        הסר
                      </button>
                    </td>
                  </tr>
                );
              })}
              {studs.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center p-6 text-parchment/60">
                    עדיין אין תלמידים
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: any }) {
  return (
    <div className="card p-3 text-center">
      <div className="text-2xl font-black text-gold">{value}</div>
      <div className="text-xs text-parchment/70 mt-1">{label}</div>
    </div>
  );
}
