'use client';
import { useState } from 'react';
import ExecutionPlanCard from '@/app/components/ExecutionPlanCard';
import StatusCard from '@/app/components/StatusCard';

export default function Home() {
  const [goal, setGoal] = useState('');
  const [plan, setPlan] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState<any>(null);

  const handlePlan = async () => {
    setLoading(true); setError(''); setPlan(null); setStatus(null);
    try {
      const res = await fetch('/api/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goal }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setPlan(data);
    } catch (e: any) { setError(e.message); }
    setLoading(false);
  };

  const handleProvision = async (approvedPlan: any) => {
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/provision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(approvedPlan),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setStatus(data);
    } catch (e: any) { setError(e.message); }
    setLoading(false);
  };

  const handleToggle = async () => {
    if (!plan?.flag_name) return;
    try {
      await fetch('/api/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ flagName: plan.flag_name }),
      });
      setStatus((prev: any) => ({ ...prev, enabled: false }));
    } catch (e: any) { setError(e.message); }
  };

  return (
    <div className="max-w-3xl w-full space-y-8 py-8">
      <div className="text-center">
        <h1 className="text-4xl font-extrabold tracking-tight text-indigo-400">
          Prompt-to-Experiment Studio
        </h1>
        <p className="mt-1 text-sm text-gray-400">by ROSHAN KUMAR</p>
      </div>

      {!plan && (
        <div className="bg-gray-800 rounded-xl p-6 space-y-4">
          <label className="block text-sm font-medium text-gray-300">
            Describe your experiment goal
          </label>
          <textarea
            className="w-full rounded-lg p-3 bg-gray-900 text-white border border-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            rows={4}
            placeholder='e.g. "A/B test a 3-field vs 6-field signup form for 50% of users"'
            value={goal}
            onChange={e => setGoal(e.target.value)}
          />
          <button
            disabled={!goal.trim() || loading}
            className="w-full py-2 px-4 bg-indigo-600 rounded-lg hover:bg-indigo-500 disabled:opacity-50 font-semibold transition"
            onClick={handlePlan}
          >
            {loading ? 'Generating...' : 'Generate Plan with AI'}
          </button>
        </div>
      )}

      {error && (
        <div className="bg-red-900/50 border border-red-500 text-red-300 p-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {plan && !status && (
        <ExecutionPlanCard plan={plan} onApprove={handleProvision} loading={loading} />
      )}

      {status && <StatusCard status={status} onToggle={handleToggle} />}
    </div>
  );
}
