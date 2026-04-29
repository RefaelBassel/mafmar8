import { NextRequest, NextResponse } from 'next/server';
import { teacherLogin } from '@/lib/queries';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { code, password } = await req.json();
    const cls = await teacherLogin(code, password);
    if (!cls) return NextResponse.json({ error: 'invalid credentials' }, { status: 401 });
    return NextResponse.json({ id: cls.id, code: cls.code });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
