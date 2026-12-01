[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/RoshankumarOG/flagsmith-experiment-by-_the-lord)

# Switchyard - Rollout studio

A no-login feature-flag playground built from Prompt-to-Experiment Studio for the Flagsmith hackathon. Each judge gets an independent sandbox in their browser tab. Refresh to start again.

## Run it

Use Node 22.13 or newer. Run `npm ci`, then `npm run dev`. Open http://localhost:3000. No keys or accounts are required. Run `npm run build` and `npm start` for the production version.

## Three-minute judge walkthrough

1. Generate the default signup plan. Change the audience to Everyone and watch the outside-beta count increase. Select a highlighted general-audience identity to inspect its bucket and see why it would receive the new form.
2. Switch back to Beta members and approve the sandbox rollout. The inspector now shows the experience actually selected by the local sandbox.
3. Open Code review and apply the guard to the sample patch. In Decision, compare the early and completed evidence fixtures. Approve the winning version.
4. Open Cleanup and prepare the local draft. Use Roll back to return all sample identities to the original form.

The roster, evidence and PR are fixtures. Rollout, promotion, rollback and cleanup are local simulations. The optional Flagsmith lookup reads enabled states for the selected synthetic identity from a dedicated demo environment. Its remote result is independent of the simulated configuration.

## Optional live integrations and cap

Copy `.env.local.example` to `.env.local`. Set `GEMINI_API_KEY` for assisted flag naming or `FLAGSMITH_DEMO_ENVIRONMENT_KEY` for identity lookup. Set `API_BUDGET_DIR` to an absolute path on persistent storage outside the public directory. Set `API_DAILY_LIMIT` to an integer from 0 to 100 (default 20, 0 disables calls).

Gemini and Flagsmith share one global daily allowance, reset at midnight UTC. Each attempted outbound request consumes a slot, including timeouts and failures. Missing storage, invalid limits or reservation failures close live access. For multiple replicas the directory must be on the same volume supporting atomic exclusive file creation. For ephemeral hosting, leave live credentials unset and use the zero-call demo.

Run `node --test tests/*.test.mjs` for the quota and targeting checks.

## Connect a website or repository

Open **Connect a project** in the studio. Paste a public page or a GitHub repository URL and choose **Inspect link**. Websites show metadata, headings, forms and same-site links from the returned HTML. GitHub snapshots show repository metadata, up to 20 root entries and five recent open pull requests. Choose **Use this in the studio** to rehearse a suggested change against the sample audience. A URL provides public context only.
