'use client';
export default function StatusCard({
  status,
  onToggle,
}: {
  status: any;
  onToggle: () => void;
}) {
  return (
    <div className="bg-gray-800 rounded-xl p-6 space-y-4 border border-gray-700">
      <h2 className="text-xl font-semibold text-green-400">Flag Provisioned!</h2>
      {status.error ? (
        <p className="text-red-400">{status.error}</p>
      ) : (
        <>
          <p className="text-sm text-gray-300">
            Flag <span className="font-mono text-indigo-300">{status.flag_name}</span> is live in Flagsmith.
          </p>
          <div className="space-y-3">
            <div>
              <p className="text-xs font-medium text-gray-400 mb-1">React SDK snippet</p>
              <pre className="bg-gray-900 p-3 rounded-lg text-xs overflow-x-auto text-yellow-300 select-all">
                {status.react_snippet}
              </pre>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-400 mb-1">Python SDK snippet</p>
              <pre className="bg-gray-900 p-3 rounded-lg text-xs overflow-x-auto text-blue-300 select-all">
                {status.python_snippet}
              </pre>
            </div>
          </div>
          {status.enabled && (
            <button
              className="w-full py-2 px-4 bg-red-600 rounded-lg hover:bg-red-500 font-semibold transition mt-2"
              onClick={onToggle}
            >
              Disable Flag (Kill Switch)
            </button>
          )}
          {!status.enabled && (
            <p className="text-center text-red-400 text-sm font-medium">Flag has been disabled.</p>
          )}
        </>
      )}
    </div>
  );
}
