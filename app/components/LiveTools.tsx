"use client";
import { useState } from "react";
import type { Plan } from "../lib/rehearsal";

const actions = {
  rollout: "Create a flagged rollout",
  guard: "Review a pull request",
  cleanup: "Remove a stale flag",
  winner: "Promote an experiment winner",
  identity: "Explain an identity",
} as const;
type Mode = keyof typeof actions;
type Reply = {
  revision?: string;
  url?: string;
  variants?: { id: number; name: string }[];
  message?: string;
  results?: unknown;
  flags?: {
    flag: string;
    enabled: boolean;
    value: unknown;
    explanation: string;
  }[];
  note?: string;
  before?: string;
  after?: string;
  repo?: string;
  base?: string;
  file?: string;
  [key: string]: unknown;
};

export default function LiveTools({ plan }: { plan: Plan }) {
  const [mode, setMode] = useState<Mode>("rollout"),
    [key, setKey] = useState("");
  const [pr, setPr] = useState(""),
    [file, setFile] = useState(""),
    [experiment, setExperiment] = useState("");
  const [identity, setIdentity] = useState("guest_01"),
    [keep, setKeep] = useState("on"),
    [variant, setVariant] = useState("");
  const [result, setResult] = useState<Reply | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const action =
    mode === "rollout"
      ? "preview-rollout"
      : mode === "winner"
        ? "results"
        : mode === "identity"
          ? "identity"
          : "preview-pr";
  function reset() {
    setResult(null);
    setError("");
    setVariant("");
  }
  async function run(write = false) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/release", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + key,
        },
        body: JSON.stringify({
          ...plan,
          mode,
          pr,
          file,
          experiment,
          identity,
          keep,
          variant,
          revision: result?.revision,
          action: write
            ? mode === "rollout"
              ? "rollout"
              : mode === "winner"
                ? "promote"
                : "open-pr"
            : action,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw Error(data.error);
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="project-connect live-tools">
      <summary>Connected actions · Maintainers</summary>
      <p>
        Use the server-configured Flagsmith environment and GitHub repository.
        The public project inspector and sample rehearsal stay available to
        everyone.
      </p>
      <fieldset disabled={busy}>
        <label>
          Maintainer key
          <input
            type="password"
            autoComplete="off"
            value={key}
            onChange={(e) => {
              setKey(e.target.value);
              reset();
            }}
          />
        </label>
        <label>
          Action
          <select
            value={mode}
            onChange={(e) => {
              setMode(e.target.value as Mode);
              reset();
            }}
          >
            {Object.entries(actions).map(([v, text]) => (
              <option key={v} value={v}>
                {text}
              </option>
            ))}
          </select>
        </label>
        {mode === "rollout" && (
          <p>
            Use the current studio plan for <code>{plan.flag}</code> at{" "}
            {plan.exposure}% of{" "}
            {plan.betaOnly
              ? "identities with the beta trait"
              : "all identities"}
            .
          </p>
        )}
        {mode === "guard" && (
          <label>
            Open pull request number
            <input
              value={pr}
              inputMode="numeric"
              onChange={(e) => {
                setPr(e.target.value);
                reset();
              }}
            />
          </label>
        )}
        {(mode === "guard" || mode === "cleanup") && (
          <label>
            JSX or TSX file for {plan.flag}
            <input
              value={file}
              placeholder="src/Signup.tsx"
              onChange={(e) => {
                setFile(e.target.value);
                reset();
              }}
            />
          </label>
        )}
        {mode === "cleanup" && (
          <label>
            Permanent behavior to propose in the draft
            <select
              value={keep}
              onChange={(e) => {
                setKeep(e.target.value);
                reset();
              }}
            >
              <option value="on">Keep the enabled branch</option>
              <option value="off">Keep the fallback branch</option>
            </select>
          </label>
        )}
        {mode === "winner" && (
          <label>
            Flagsmith experiment ID
            <input
              inputMode="numeric"
              value={experiment}
              onChange={(e) => {
                setExperiment(e.target.value);
                reset();
              }}
            />
          </label>
        )}
        {mode === "identity" && (
          <label>
            Flagsmith identity identifier
            <input
              value={identity}
              onChange={(e) => {
                setIdentity(e.target.value);
                reset();
              }}
            />
          </label>
        )}
        <button className="primary" disabled={!key} onClick={() => run()}>
          {busy
            ? "Working…"
            : mode === "identity"
              ? "Read evaluated flags"
              : mode === "winner"
                ? "Read experiment results"
                : "Preview change"}
        </button>
        {error && <p role="alert">{error}</p>}
        {result && (
          <div className="project-report" role="status">
            {result.flags ? (
              <>
                {result.flags.length === 0 && <p>No flags returned.</p>}
                {result.flags.map((f) => (
                  <p key={f.flag}>
                    <strong>{f.flag}</strong> · {f.enabled ? "On" : "Off"} ·{" "}
                    {String(f.value ?? "No value")}
                    <br />
                    {f.explanation}
                  </p>
                ))}
                <small>{result.note}</small>
              </>
            ) : result.before ? (
              <>
                <p>
                  {result.repo} · {result.base} · {result.file}
                </p>
                <pre>
                  − {result.before}
                  {"\n"}+ {result.after}
                </pre>
              </>
            ) : (
              <pre>
                {JSON.stringify(
                  Object.fromEntries(
                    Object.entries(result).filter(([k]) => k !== "revision"),
                  ),
                  null,
                  2,
                )}
              </pre>
            )}
            {result.url && (
              <a href={result.url} target="_blank" rel="noreferrer">
                View draft on GitHub →
              </a>
            )}
            {result.revision && mode === "winner" && (
              <label>
                Winning experience selected from the evidence
                <select
                  value={variant}
                  onChange={(e) => setVariant(e.target.value)}
                >
                  <option value="">Select a winner</option>
                  <option value="control">Control</option>
                  {result.variants?.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {result.revision && (
              <button
                className="primary"
                disabled={mode === "winner" && (!variant || !result.results)}
                onClick={() => run(true)}
              >
                {mode === "rollout"
                  ? "Approve Flagsmith rollout"
                  : mode === "winner"
                    ? "Approve winner and complete experiment"
                    : "Approve and open draft PR"}
              </button>
            )}
          </div>
        )}
      </fieldset>
    </details>
  );
}
