import { NextRequest, NextResponse } from 'next/server';
import { loginStudent } from '@/lib/queries';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { name, classCode } = await req.json();
    if (!name || !classCode) {
      return NextResponse.json({ error: 'name and classCode required' }, { status: 400 });
    }
    const student = await loginStudent(name, classCode);
    return NextResponse.json(student);
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ error: e.message ?? 'unknown error' }, { status: 500 });
  }
}
