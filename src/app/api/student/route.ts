import { NextRequest, NextResponse } from 'next/server';
import { getStudentFull, saveStudentProgress } from '@/lib/queries';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const id = Number(req.nextUrl.searchParams.get('id'));
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
  try {
    const s = await getStudentFull(id);
    return NextResponse.json(s);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body.studentId) return NextResponse.json({ error: 'studentId required' }, { status: 400 });
    const s = await saveStudentProgress(body);
    return NextResponse.json(s);
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
