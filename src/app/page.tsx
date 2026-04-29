'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiLogin, loadLocal } from '@/lib/client';

export default function LoginPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const s = loadLocal();
    if (s) {
      router.replace(s.character ? '/map' : '/select-character');
    }
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !code.trim()) {
      setErr('נא למלא שם וקוד כיתה');
      return;
    }
    setLoading(true);
    setErr(null);
    try {
      const s = await apiLogin(name, code);
      router.push(s.character ? '/map' : '/select-character');
    } catch (e: any) {
      setErr(e.message ?? 'שגיאה בהתחברות');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="card max-w-md w-full p-8 text-center animate-fadeIn">
        <div className="text-6xl mb-3 animate-float">📜</div>
        <h1 className="title text-3xl font-black text-gold-light mb-1">הרפתקת הגמרא</h1>
        <p className="text-parchment/70 mb-1">סימולציית מבחן מפמ"ר 2026</p>
        <p className="text-xs text-parchment/50 mb-6">תאריך המבחן: 26 במאי</p>

        <form onSubmit={submit} className="space-y-3 text-right">
          <div>
            <label className="text-sm text-parchment/80 mb-1 block">שם פרטי</label>
            <input
              className="input"
              placeholder="לדוגמה: שירה"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={32}
            />
          </div>
          <div>
            <label className="text-sm text-parchment/80 mb-1 block">קוד כיתה</label>
            <input
              className="input"
              placeholder="לדוגמה: 8a"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              maxLength={32}
            />
          </div>
          {err && <div className="text-ember text-sm">{err}</div>}
          <button className="btn-gold w-full text-lg" disabled={loading}>
            {loading ? 'מתחבר...' : 'כניסה להרפתקה'}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-gold/20 text-sm">
          <Link href="/teacher" className="text-gold-light hover:underline">
            כניסת מורה →
          </Link>
        </div>
      </div>
    </main>
  );
}
