"use client";
import { useState } from "react";
import ProjectConnection from "../components/ProjectConnection";
import LiveTools from "../components/LiveTools";
import {
  Activity,
  ArrowRight,
  Check,
  Flag,
  GitBranch,
  GitPullRequest,
  Layers,
  RotateCcw,
  Shuffle,
} from "lucide-react";
import {
  changed,
  example,
  localPlan,
  roster,
  type Plan,
} from "../lib/rehearsal";

const stages = ["Rehearsal", "Code review", "Decision", "Cleanup"] as const;
type Stage = (typeof stages)[number];
const first = localPlan(example);

export default function Studio() {
  const [goal, setGoal] = useState(example);
  const [projectName, setProjectName] = useState("");
  const [plan, setPlan] = useState(first);
  const [stage, setStage] = useState<Stage>("Rehearsal");
  const [person, select] = useState(0);
  const [live, setLive] = useState(false);
  const [approved, approve] = useState(false);
  const [draft, setDraft] = useState(false);
  const [guard, setGuard] = useState(false);
  const [sample, setSample] = useState("complete");
  const [busy, setBusy] = useState(false);
  const [message, say] = useState("");
  const [remote, setRemote] = useState("");
  const [inspecting, setInspecting] = useState(false);
  const identity = roster[person];
  const exposed = roster.filter((p) => changed(p, plan));
  const leaks = exposed.filter((p) => !p.beta).length;
  function edit(next: Plan) {
    setPlan(next);
    setLive(false);
    approve(false);
    setDraft(false);
    setGuard(false);
    setRemote("");
    say("");
  }
  async function generate() {
    setBusy(true);
    try {
      const response = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goal }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      edit(result);
      setStage("Rehearsal");
      say("Plan ready to rehearse.");
    } catch {
      say("Planner unavailable. Your previous rehearsal is still open.");
    } finally {
      setBusy(false);
    }
  }
  async function inspect() {
    setInspecting(true);
    try {
      const response = await fetch("/api/identity?id=" + identity.id);
      const result = await response.json();
      setRemote(
        result.message ||
          result.flags
            ?.map(
              (f: { name: string; enabled: boolean }) =>
                f.name + " " + (f.enabled ? "on" : "off"),
            )
            .join(" · ") ||
          "This identity has no flags.",
      );
    } catch {
      setRemote("Flagsmith is unavailable.");
    } finally {
      setInspecting(false);
    }
  }
  const picked = changed(identity, plan);
  const currentNew =
    live && (!plan.betaOnly || identity.beta) && (approved || picked);
  return (
    <>
      <header>
        <div className="bar">
          <a href="/" className="brand">
            <i>
              <GitBranch size={22} />
            </i>{" "}
            Switchyard
          </a>
          <span className="mode">
            <b /> Studio sandbox
          </span>
        </div>
      </header>
      <main>
        <section className="intro">
          <div className="kicker">
            <span /> FEATURE OPERATIONS
          </div>
          <h1>
            Rollout studio<span>.</span>
          </h1>
          <p>
            Rehearse a release, inspect who changes, and decide when it ships.
          </p>
        </section>
        <ProjectConnection
          onRehearse={(idea, title) => {
            setGoal(idea);
            edit(localPlan(idea));
            setProjectName(title);
            setStage("Rehearsal");
            setSample("complete");
            document.getElementById("rollout-workflow")?.scrollIntoView();
          }}
        />
        {projectName && (
          <p className="project-context">
            Rehearsing <strong>{projectName}</strong> with sample identities and
            experiment results. Changes stay in this tab.
          </p>
        )}
        <nav id="rollout-workflow" aria-label="Workflow">
          {stages.map((s, i) => {
            const Icon = [Shuffle, GitPullRequest, Activity, Layers][i];
            return (
              <button
                key={s}
                aria-current={s === stage ? "page" : undefined}
                onClick={() => {
                  setStage(s);
                  say("");
                }}
              >
                <Icon size={16} />
                {s}
              </button>
            );
          })}
        </nav>
        <div className="workspace">
          <aside>
            <div className="kicker">
              <Flag size={14} /> ROLLOUT PLAN
            </div>
            <h2>Feature request</h2>
            <label htmlFor="request">What would you like to test?</label>
            <textarea
              id="request"
              maxLength={500}
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              disabled={busy}
            />
            <button
              className="primary"
              disabled={busy || !goal.trim()}
              onClick={generate}
            >
              {busy ? "Planning…" : "Generate plan"}
              <ArrowRight size={16} />
            </button>
            <hr />
            <label htmlFor="flag">Flag key</label>
            <input
              id="flag"
              value={plan.flag}
              maxLength={60}
              onChange={(e) =>
                edit({
                  ...plan,
                  flag: e.target.value.replace(/[^a-z0-9_]/g, ""),
                })
              }
            />
            <label htmlFor="audience">Audience</label>
            <select
              id="audience"
              value={plan.betaOnly ? "beta" : "all"}
              onChange={(e) =>
                edit({ ...plan, betaOnly: e.target.value === "beta" })
              }
            >
              <option value="beta">Beta members</option>
              <option value="all">Everyone</option>
            </select>
            <label htmlFor="exposure">
              Exposure <strong>{plan.exposure}%</strong>
            </label>
            <input
              type="range"
              id="exposure"
              min="0"
              max="100"
              value={plan.exposure}
              onChange={(e) => edit({ ...plan, exposure: +e.target.value })}
            />
            <small>{plan.source} · Sandbox configuration</small>
          </aside>
          <section className="panel">
            <div className="kicker">
              <span />
              {plan.flag || "UNTITLED FLAG"}
            </div>
            {stage === "Rehearsal" && (
              <>
                <h2>Audience rehearsal</h2>
                <p>
                  Select an identity to compare its current and proposed
                  experience.
                </p>
                <div className="metrics">
                  <div>
                    <em>{roster.length}</em>
                    <small>Sample identities</small>
                  </div>
                  <div>
                    <em>{exposed.length}</em>
                    <small>In proposed rollout</small>
                  </div>
                  <div>
                    <em className={leaks ? "warn" : ""}>{leaks}</em>
                    <small>Outside beta</small>
                  </div>
                </div>
                <div className="maphead">
                  <h3>Exposure map</h3>
                  <small>
                    <b className="key" /> Proposed variant
                  </small>
                </div>
                <div className="matrix" aria-label="64 sample identities">
                  {roster.map((p, i) => (
                    <button
                      key={p.id}
                      aria-label={
                        p.id +
                        ", " +
                        (changed(p, plan) ? "proposed variant" : "fallback")
                      }
                      aria-pressed={person === i}
                      className={
                        (changed(p, plan) ? "hit " : "") +
                        (i === person ? "selected" : "")
                      }
                      disabled={inspecting}
                      onClick={() => {
                        select(i);
                        setRemote("");
                      }}
                    >
                      {i === person ? (
                        <Check size={15} />
                      ) : (
                        String(i + 1).padStart(2, "0")
                      )}
                    </button>
                  ))}
                </div>
                <div className="inspector">
                  <div>
                    <strong>{identity.id}</strong>
                    <small>
                      {identity.beta ? "Beta member" : "General audience"} ·
                      bucket {identity.bucket}
                    </small>
                  </div>
                  <div>
                    {currentNew ? "Variant" : "Fallback"} →{" "}
                    {picked ? "Variant" : "Fallback"}
                    <small>
                      {!plan.betaOnly || identity.beta
                        ? picked
                          ? "Inside exposure threshold"
                          : "Outside exposure threshold"
                        : "Excluded by audience rule"}
                    </small>
                  </div>
                </div>
                <button
                  className="link"
                  disabled={inspecting}
                  onClick={inspect}
                >
                  {inspecting ? "Checking…" : "Check Flagsmith environment"} →
                </button>
                {remote && <p role="status">{remote}</p>}
                {leaks > 0 && (
                  <p className="notice">
                    {leaks} general-audience identities would receive the
                    variant. Select Beta members to restrict exposure.
                  </p>
                )}
                <button
                  className="primary"
                  disabled={!plan.flag || live || !exposed.length}
                  onClick={() => {
                    setLive(true);
                    say("Rollout approved in your sandbox.");
                  }}
                >
                  {live ? "Rollout active" : "Approve sandbox rollout"}
                  <ArrowRight size={16} />
                </button>
              </>
            )}
            {stage === "Code review" && (
              <>
                <h2>Review the change</h2>
                <p>
                  The sample pull request replaces the signup form for every
                  visitor. Keep the original form available when the flag is
                  off.
                </p>
                <div className="file">
                  <GitPullRequest size={16} /> demo / Signup.tsx
                </div>
                <pre>
                  <del>− return &lt;OriginalForm /&gt;</del>
                  {"\n"}
                  <ins>
                    {guard
                      ? "+ return flags." +
                        plan.flag +
                        " ? <ShortForm /> : <OriginalForm />"
                      : "+ return <ShortForm />"}
                  </ins>
                </pre>
                <button
                  className="primary"
                  disabled={guard || !plan.flag}
                  onClick={() => setGuard(true)}
                >
                  {guard
                    ? "Guard added to sample patch"
                    : "Apply suggested flag guard"}
                  <GitBranch size={16} />
                </button>
              </>
            )}
            {stage === "Decision" && (
              <>
                <h2>Choose the winner</h2>
                <p>
                  Compare signup completions in the sample experiment. Promotion
                  needs 100 visitors per arm, a 5-point lift and errors below
                  2%.
                </p>
                <label htmlFor="sample">Evidence fixture</label>
                <select
                  id="sample"
                  disabled={approved}
                  value={sample}
                  onChange={(e) => setSample(e.target.value)}
                >
                  <option value="complete">Completed experiment</option>
                  <option value="early">Early results</option>
                </select>
                <table>
                  <thead>
                    <tr>
                      <th>Experience</th>
                      <th>Completed</th>
                      <th>Error rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Original form</td>
                      <td>{sample === "early" ? "5 / 10" : "110 / 200"}</td>
                      <td>1%</td>
                    </tr>
                    <tr>
                      <td>Short form</td>
                      <td>{sample === "early" ? "7 / 10" : "140 / 200"}</td>
                      <td>1%</td>
                    </tr>
                  </tbody>
                </table>
                <p>
                  {approved
                    ? "Winner promoted to the full eligible audience."
                    : sample === "early"
                      ? "Inconclusive. Both arms need more visitors."
                      : !live
                        ? "Approve a sandbox rollout in Rehearsal first."
                        : "Short form leads by 15 percentage points. Promote it to all eligible users?"}
                </p>
                <button
                  className="primary"
                  disabled={!live || approved || sample === "early"}
                  onClick={() => approve(true)}
                >
                  Approve winning variant
                  <Check size={16} />
                </button>
              </>
            )}
            {stage === "Cleanup" && (
              <>
                <h2>Retire the flag</h2>
                <p>
                  The demo fixture assumes the review date has passed. After
                  promotion, prepare a draft that keeps the winning experience
                  for its approved audience.
                </p>
                <button
                  className="primary"
                  disabled={!approved || draft}
                  onClick={() => setDraft(true)}
                >
                  {draft ? "Draft prepared" : "Prepare cleanup PR"}
                  <GitPullRequest size={16} />
                </button>
                {!approved && (
                  <p>Promote a winner in Decision to unlock cleanup.</p>
                )}
                {draft && (
                  <>
                    <div className="file">Local draft · Retire {plan.flag}</div>
                    <pre>
                      {plan.betaOnly
                        ? "return user.beta ? <ShortForm /> : <OriginalForm />"
                        : "return <ShortForm />"}
                    </pre>
                    <p>
                      Review remaining consumers and deploy the patch before
                      archiving the flag.
                    </p>
                  </>
                )}
              </>
            )}
          </section>
        </div>
        <LiveTools key={JSON.stringify(plan)} plan={plan} />
        <footer>
          <span role="status">
            {message ||
              (live
                ? "Sandbox rollout active"
                : "Sandbox changes stay in this tab.")}
          </span>
          {live && (
            <button
              className="link"
              onClick={() => {
                setLive(false);
                approve(false);
                setDraft(false);
                say("Rolled back. Every identity sees the fallback.");
              }}
            >
              <RotateCcw size={14} /> Roll back
            </button>
          )}
        </footer>
      </main>
    </>
  );
}
