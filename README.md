[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/RoshankumarOG/flagsmith-experiment-by-_the-lord)

# Switchyard — Rollout studio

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

## Connected Flagsmith and GitHub actions

Copy the settings in `.env.local.example` to the server environment. Set a strong random `SWITCHYARD_OPERATOR_KEY` and enter it in **Connected actions · Maintainers**. Use HTTPS when hosting off-device. Judge access to the rehearsal and public inspector needs no key.

| Action | Configuration and behavior |
| --- | --- |
| Flagged rollout | Set `FLAGSMITH_API_TOKEN` (organisation API token), `FLAGSMITH_PROJECT_ID` and `FLAGSMITH_DEMO_ENVIRONMENT_KEY`. Preview the studio plan and approve to create a disabled-by-default flag with a percentage segment override in that environment. Beta targeting uses the identity trait `beta=true`. |
| Guard a PR | Set `SWITCHYARD_GITHUB_REPO` and a repository-scoped `SWITCHYARD_GITHUB_TOKEN` with contents and pull-request write permissions. Select an open same-repository PR and JSX/TSX path. Review a proposed guard around a replaced component return and approve a companion draft PR. The file must already import Flagsmith and retain the fallback component. Other code shapes require manual review. |
| Remove a stale flag | Enter the flag key in the studio, select its guarded source file and choose the permanent behavior. Switchyard checks the configured environment for a stale or to-remove lifecycle state, previews the cleanup and opens a draft PR against the default branch. Merging and archival remain with the maintainer. |
| Promote a winner | Supply a running or paused Flagsmith experiment ID with computed results. Read the results, select control or a variant and explicitly approve completion. Switchyard rechecks the experiment before writing. Experiments require a Flagsmith instance configured for experimentation. |
| Explain an identity | Enter its identifier to read effective on/off states and remote values from the Flagsmith Flags API. Local rehearsal identities and remote users have independent targeting. |

For self-hosted [Flagsmith](https://github.com/Flagsmith/flagsmith), set `FLAGSMITH_API_BASE` and `FLAGSMITH_EDGE_BASE` to the respective API roots including `/api/v1`. Live operations count each upstream attempt against the shared budget. The inspector and maintainer actions use a local ignored `.switchyard-budget` directory by default. For deployment, configure one persistent shared `API_BUDGET_DIR` for all providers. Adjust `API_DAILY_LIMIT` within 0–100 to suit the demo. Reading the sample landing page and rehearsing locally consume no slots.

## Contributors

Original project by Roshan Kumar(senior developer and team leader) , Tanish Lather (senior developer of the team)and Ronit Khurana (junior developer). Frontend direction draws on [Taste Skill](https://github.com/Leonxlnx/taste-skill).
