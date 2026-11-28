import { NextResponse } from 'next/server';
import { createMultivariateFlag } from '@/app/lib/flagsmith';

export async function POST(req: Request) {
  try {
    const plan = await req.json();
    if (!plan?.flag_name) return NextResponse.json({ error: 'Invalid plan' }, { status: 400 });
    const totalPct = plan.variants?.reduce((s: number, v: any) => s + Number(v.percentage), 0);
    if (totalPct !== 100) return NextResponse.json({ error: `Variant percentages must sum to 100 (got ${totalPct})` }, { status: 400 });
    await createMultivariateFlag(plan);
    const projectId = process.env.FLAGSMITH_PROJECT_ID ?? '';
    const reactSnippet = [
      `import flagsmith from 'flagsmith';`,
      ``,
      `flagsmith.init({ environmentID: '${projectId}' });`,
      `const value = flagsmith.getValue('${plan.flag_name}');`,
    ].join('\n');
    const pythonSnippet = [
      `from flagsmith import Flagsmith`,
      ``,
      `flagsmith = Flagsmith(environment_id='${projectId}')`,
      `value = flagsmith.get_environment_flags().get_feature_value('${plan.flag_name}')`,
    ].join('\n');
    return NextResponse.json({ flag_name: plan.flag_name, snippet_payload: plan, react_snippet: reactSnippet, python_snippet: pythonSnippet, enabled: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
