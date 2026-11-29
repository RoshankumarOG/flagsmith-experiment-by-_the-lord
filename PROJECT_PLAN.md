# Prompt-to-Experiment Studio

**Draft for team review.** Take one feature from request to rollout to retirement. For the hackathon demo, use a shorter signup form. Keep the six-field form as the fallback so reviewers can see what happens when the flag is off.

## Starting point

**Implementation checkpoint.** Switchyard has a no-login rehearsal with 64 synthetic identities, a public project inspector and separate maintainer controls. Maintainers can create a targeted Flagsmith rollout, inspect real experiment results, approve a winner, explain an identity and open guard or cleanup draft PRs for supported JSX changes. The server enforces a daily request budget. The connected write paths have automated provider-mock coverage and require verification against the team's configured environment. See the README for setup and supported inputs.

The original cloned Next.js app contained a Gemini prompt planner, an editable experiment card, Flagsmith provisioning code, React and Python snippets, and a kill-switch button. The historical inventory below explains why the public demo isolates changes.

The original planner included a target environment, while its provisioning code sent a project-level request with the flag enabled by default. The snippets used the project ID as the SDK environment identifier. Its kill-switch UI also reported success without checking the server response.

## What the project will do

| Capability | What the agent does | What the reviewer can verify |
| --- | --- | --- |
| Turn a feature request into a flagged rollout | Convert “try a shorter signup form for 10% of beta users” into an editable plan with a flag, fallback, eligible audience, exposure, variant split and signup-completion metric. Provision the approved plan in the selected environment. | Someone outside beta always gets the existing form. The 10% exposure applies within beta. Variant weights apply only to enrolled users. |
| Review risky PR changes | Read a GitHub PR diff, point to the changed signup path and explain the risk. Prepare a patch that puts the new form behind the flag and retains the old path. Ask the author when a safe fallback is unclear. | The suggested patch includes checks for both paths. A maintainer reviews and merges it through GitHub. |
| Open cleanup PRs for stale flags | Identify flags past their review date, check rollout state across environments and locate code references. For a confirmed permanent winner, open a draft PR removing the losing branch, flag lookup and obsolete tests. | The PR links the rollout decision and keeps tests for the winning behavior. Unknown consumers block flag archival. A maintainer merges the PR and confirms deployment before archival. |
| Roll out a winner after human approval | Compare signup completions per exposed visitor against the agreed minimum sample, decision rule and error-rate limit. Show counts, observation window and proposed change. Mark inconclusive results as such. | Only approval of the exact winner, environment and audience triggers promotion. If the flag changed since review, request a fresh decision. Read back the result and retain the previous configuration for rollback. |
| Explain which flags a user sees | Look up a test identity in a selected environment and list evaluated flags, enabled states and values. Explain the relevant trait, segment or override when evidence is available. | Two sample identities can receive different signup experiences. Each answer shows its environment and distinguishes observed values from inferred reasons. |

## Standout feature — Rollout Rehearsal

Before approval, let the reviewer ask **“Who would change if we shipped this?”** Run a fixed roster of synthetic identities through the current and proposed settings in an isolated demo environment. Show each identity's current form, proposed form and the rule that explains the change when available. Keep the roster stable between runs so the team can compare edits.

The demo includes one rule that accidentally admits non-beta users. The rehearsal highlights an outside-beta identity changing forms. The reviewer fixes the rule and reruns the same roster before approval. Label the counts as sample results. An evaluation failure leaves the preview incomplete.

## Build and demo order

1. **Make one flag reliable end to end.** Use the existing Next.js app and Flagsmith integration. Bind writes to the chosen environment, authorize write routes server-side, use the correct SDK environment key, and confirm both provisioning and rollback by evaluating the demo form. Show an error if either operation fails.
2. **Connect GitHub.** Use a designated demo repository and scoped GitHub App credentials. Feed the changed signup code into PR review. Show its suggested guard and verify both paths before merging.
3. **Add identity explanations and rehearsal.** Reuse the same flag evaluation flow for the lookup and the before/after table. Demonstrate the targeting mistake and correction.
4. **Decide and retire.** Start with a labeled fixture of exposure, completion and error counts. Demonstrate an inconclusive result, then a qualifying winner. Record the human approval, promote the winner in the demo environment, and open the cleanup PR. Make retries reuse the existing decision or PR.

**Integrations and data.** Gemini drafts plans and explanations. Flagsmith supplies evaluated flag values and rollout configuration. GitHub supplies diffs and hosts draft PRs. Keep provider credentials server-side. Save approval records with reviewer, time, environment and configuration so the cleanup PR can link back to the decision.

## Team review

- Demo repository and Flagsmith environment:
- Eligibility rule, sample-size threshold and error-rate limit:
- Who may approve rollout, rollback and archival:
- Features to add, change or cut:
