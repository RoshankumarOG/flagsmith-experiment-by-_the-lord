import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  GitBranch,
  GitPullRequest,
  ToggleRight,
  Users,
} from "lucide-react";
import ExposurePreview from "./components/ExposurePreview";
import "./landing.css";

const workflow = [
  {
    icon: Users,
    title: "Rehearse the audience",
    text: "Describe your feature and set an exposure level. Inspect any sample identity to see which rule put them in the rollout.",
  },
  {
    icon: GitPullRequest,
    title: "Review the change",
    text: "Follow a sample pull request from an unguarded code change to a flag check that preserves the original experience.",
  },
  {
    icon: ToggleRight,
    title: "Decide what ships",
    text: "Compare experiment results, approve the winner, and prepare a cleanup draft. Roll back in one click.",
  },
];

export default function Home() {
  return (
    <div className="site">
      <header className="site-header">
        <div className="site-wrap site-bar">
          <Link href="/" className="brand">
            <i>
              <GitBranch size={21} />
            </i>
            Switchyard
          </Link>
          <div className="site-links">
            <a href="#workflow">Workflow</a>
            <Link className="site-launch" href="/studio">
              Open studio <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </header>
      <main className="site-main">
        <section className="site-wrap hero">
          <div className="hero-copy">
            <h1>
              Rehearse your
              <br />
              <em>next rollout.</em>
            </h1>
            <p>
              See who gets a feature before you ship it. Turn a request into a
              flag, test its audience, and review the release in one place.
            </p>
            <Link href="/studio" className="studio-button">
              Open studio <ArrowRight size={19} />
            </Link>
            <small>No account or API key needed.</small>
            <Link className="connect-home" href="/studio#connect">Inspect a website or GitHub repo →</Link>
          </div>
          <ExposurePreview />
          <a className="workflow-jump" href="#workflow">
            <ArrowDown size={16} /> How it works
          </a>
        </section>
        <section id="workflow" className="workflow-section">
          <div className="site-wrap workflow-inner">
            <div>
              <h2>
                From request
                <br />
                to release.
              </h2>
              <p>
                Try the full workflow with a shorter signup form and a fixed
                audience of 64 sample identities.
              </p>
            </div>
            <div>
              {workflow.map(({ icon: Icon, title, text }) => (
                <article key={title}>
                  <Icon aria-hidden size={22} />
                  <div>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>
      <footer className="site-wrap site-footer">
        <span>Switchyard</span>
        <Link href="/studio">
          Open studio <ArrowRight size={15} />
        </Link>
      </footer>
    </div>
  );
}
