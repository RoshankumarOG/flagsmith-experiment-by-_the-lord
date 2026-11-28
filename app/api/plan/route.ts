import { NextResponse } from 'next/server';
import { generatePlan } from '@/app/lib/gemini';

export async function POST(req: Request) {
  try {
    const { goal } = await req.json();
    if (!goal?.trim()) return NextResponse.json({ error: 'Missing goal' }, { status: 400 });
    const plan = await generatePlan(goal);
    return NextResponse.json(plan);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
