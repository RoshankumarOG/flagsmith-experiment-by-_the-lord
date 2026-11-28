import { NextResponse } from 'next/server';
import { toggleFlag } from '@/app/lib/flagsmith';

export async function POST(req: Request) {
  try {
    const { flagName } = await req.json();
    if (!flagName) return NextResponse.json({ error: 'flagName required' }, { status: 400 });
    const lookupResp = await fetch(
      `https://api.flagsmith.com/api/v1/features/?project=${process.env.FLAGSMITH_PROJECT_ID}&search=${flagName}`,
      { headers: { Authorization: `Token ${process.env.FLAGSMITH_API_TOKEN}` } }
    );
    const { results } = await lookupResp.json();
    const flag = results?.find((f: any) => f.name === flagName);
    if (!flag) return NextResponse.json({ error: 'Flag not found in Flagsmith' }, { status: 404 });
    await toggleFlag(flag.id, false);
    return NextResponse.json({ success: true, flagName });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
