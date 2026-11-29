"use client";
import { useState, type FormEvent } from "react";
import { ExternalLink, Link2 } from "lucide-react";

type Report = {
  kind: string;
  title: string;
  url: string;
  description: string;
  facts: [string, string][];
  sections: {
    title: string;
    items: { label: string; url?: string }[];
    note?: string;
  }[];
  idea: string;
};

export default function ProjectConnection({
  onRehearse,
}: {
  onRehearse: (idea: string, title: string) => void;
}) {
  const [link, setLink] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function connect(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setReport(null);
    try {
      const response = await fetch("/api/project", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: link }),
      });
      const data = await response.json();
      if (!response.ok)
        throw Error(data.error || "Could not inspect this link.");
      setReport(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not inspect this link.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section id="connect" className="project-connect">
      <h2>
        <Link2 size={22} /> Connect a project
      </h2>
      <form onSubmit={connect}>
        <label htmlFor="project-url">Public website or GitHub repository</label>
        <div className="connect-row">
          <input
            id="project-url"
            type="text"
            inputMode="url"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={2000}
            required
            placeholder="github.com/owner/repo or yoursite.com"
            value={link}
            disabled={busy}
            onChange={(e) => setLink(e.target.value)}
          />
          <button className="primary" disabled={busy || !link.trim()}>
            {busy ? "Reading project…" : "Inspect link"}
          </button>
        </div>
      </form>
      <button
        className="link"
        disabled={busy}
        onClick={() => setLink("https://github.com/Flagsmith/flagsmith")}
      >
        Use the Flagsmith repository
      </button>
      {error && <p role="alert">{error}</p>}
      {report && (
        <div className="project-report" aria-live="polite">
          <small>{report.kind} · Read-only snapshot</small>
          <h3>
            <a href={report.url} target="_blank" rel="noreferrer">
              {report.title} <ExternalLink size={14} />
            </a>
          </h3>
          {report.description && <p>{report.description}</p>}
          <dl>
            {report.facts.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <div className="source-sections">
            {report.sections.map((section) => (
              <details key={section.title} open>
                <summary>{section.title}</summary>
                {section.items.length ? (
                  <ul>
                    {section.items.map((item, i) => (
                      <li key={i}>
                        {item.url ? (
                          <a href={item.url} target="_blank" rel="noreferrer">
                            {item.label}
                          </a>
                        ) : (
                          item.label
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>{section.note || "None found in this snapshot."}</p>
                )}
              </details>
            ))}
          </div>
          <h4>Suggested rehearsal</h4>
          <p>{report.idea}</p>
          <button
            className="primary"
            onClick={() => onRehearse(report.idea, report.title)}
          >
            Use this in the studio →
          </button>
        </div>
      )}
    </section>
  );
}
