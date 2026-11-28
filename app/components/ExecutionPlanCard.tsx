'use client';
import { useState } from 'react';

export default function ExecutionPlanCard({
  plan,
  onApprove,
  loading,
}: {
  plan: any;
  onApprove: (p: any) => void;
  loading: boolean;
}) {
  const [localPlan, setLocalPlan] = useState({ ...plan });
  const totalPct = localPlan.variants?.reduce((s: number, v: any) => s + Number(v.percentage), 0);
  const updateField = (field: string, value: any) =>
    setLocalPlan((p: any) => ({ ...p, [field]: value }));

  return (
    <div className="bg-gray-800 rounded-xl p-6 space-y-6 border border-gray-700">
      <h2 className="text-xl font-semibold text-indigo-300">Execution Plan</h2>
      <p className="text-xs text-gray-400">Review and edit below before provisioning.</p>

      <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        {[
          ['Flag name', 'flag_name'],
          ['Description', 'description'],
          ['Target environment', 'target_environment'],
          ['Success metric', 'success_metric'],
        ].map(([label, key]) => (
          <>
            <label className="text-gray-400 self-center">{label}</label>
            <input
              key={key}
              className="rounded-lg p-2 bg-gray-900 text-white border border-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={localPlan[key] ?? ''}
              onChange={e => updateField(key, e.target.value)}
            />
          </>
        ))}
      </div>

      <div>
        <h3 className="text-sm font-medium text-gray-300 mb-2">
          Variants {totalPct !== 100 && <span className="text-red-400 ml-1">(must sum to 100 - currently {totalPct})</span>}
        </h3>
        <div className="space-y-2">
          {localPlan.variants?.map((v: any, i: number) => (
            <div key={i} className="flex items-center space-x-2">
              <input
                className="flex-1 rounded-lg p-2 bg-gray-900 text-white border border-gray-700 focus:outline-none"
                value={v.value}
                onChange={e => {
                  const nv = [...localPlan.variants];
                  nv[i] = { ...nv[i], value: e.target.value };
                  updateField('variants', nv);
                }}
                placeholder="Variant value"
              />
              <input
                type="number"
                className="w-20 rounded-lg p-2 bg-gray-900 text-white border border-gray-700 focus:outline-none text-center"
                value={v.percentage}
                onChange={e => {
                  const nv = [...localPlan.variants];
                  nv[i] = { ...nv[i], percentage: Number(e.target.value) };
                  updateField('variants', nv);
                }}
              />
              <span className="text-gray-400 text-sm">%</span>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-medium text-gray-300 mb-1">JSON payload to be sent:</h3>
        <pre className="bg-gray-900 p-3 rounded-lg text-xs overflow-x-auto text-green-300">
          {JSON.stringify(localPlan, null, 2)}
        </pre>
      </div>

      <button
        disabled={loading || totalPct !== 100}
        className="w-full py-2 px-4 bg-green-600 rounded-lg hover:bg-green-500 disabled:opacity-50 font-semibold transition"
        onClick={() => onApprove(localPlan)}
      >
        {loading ? 'Provisioning...' : 'Approve & Provision'}
      </button>
    </div>
  );
}
