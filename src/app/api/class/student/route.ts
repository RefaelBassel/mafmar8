import { NextRequest, NextResponse } from 'next/server';
import { addStudentManually, removeStudent } from '@/lib/queries';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { code, name } = await req.json();
    if (!code || !name) return NextResponse.json({ error: 'code & name required' }, { status: 400 });
    const data = await addStudentManually(code, name);
    return NextResponse.json(data);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { code, studentId } = await req.json();
    if (!code || !studentId)
      return NextResponse.json({ error: 'code & studentId required' }, { status: 400 });
    const data = await removeStudent(Number(studentId), code);
    return NextResponse.json(data);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
