const token = process.env.FLAGSMITH_API_TOKEN;
const projectId = process.env.FLAGSMITH_PROJECT_ID;
if (!token) throw new Error('FLAGSMITH_API_TOKEN missing');
if (!projectId) throw new Error('FLAGSMITH_PROJECT_ID missing');

const BASE = 'https://api.flagsmith.com/api/v1';

export async function createMultivariateFlag(plan: any) {
  const payload = {
    name: plan.flag_name,
    description: plan.description,
    project: projectId,
    initial_value: null,
    multivariate_options: plan.variants.map((v: any) => ({
      value: v.value,
      percentage_allocation: v.percentage,
    })),
    default_enabled: true,
    type: 'MULTIVARIATE',
  };
  const resp = await fetch(`${BASE}/features/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Token ${token}` },
    body: JSON.stringify(payload),
  });
  if (!resp.ok) throw new Error(`Flagsmith ${resp.status}: ${await resp.text()}`);
  return await resp.json();
}

export async function toggleFlag(flagId: number, enabled: boolean) {
  const resp = await fetch(`${BASE}/features/${flagId}/`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Token ${token}` },
    body: JSON.stringify({ enabled }),
  });
  if (!resp.ok) throw new Error(`Toggle failed ${resp.status}: ${await resp.text()}`);
  return await resp.json();
}
