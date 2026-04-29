import { NextRequest, NextResponse } from 'next/server';
import { getArenaLeaderboard, saveArenaScore } from '@/lib/queries';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { studentId, score, timeSeconds } = await req.json();
    if (!studentId) return NextResponse.json({ error: 'studentId required' }, { status: 400 });
    await saveArenaScore(Number(studentId), Number(score), Number(timeSeconds));
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('class');
  if (!code) return NextResponse.json({ error: 'class required' }, { status: 400 });
  try {
    const board = await getArenaLeaderboard(code);
    return NextResponse.json(board);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
