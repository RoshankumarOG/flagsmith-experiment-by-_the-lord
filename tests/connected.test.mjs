import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  projectUrl,
  publicAddress,
  websiteReport,
} from "../app/lib/public-project.mjs";
import {
  guardedEdit,
  cleanupEdit,
  reviewProject,
} from "../app/lib/review-pr.mjs";
import {
  rolloutSpec,
  provision,
  experiment,
  explainIdentity,
} from "../app/lib/live-release.mjs";

test("public snapshots extract evidence without accepting local or credentialed URLs", () => {
  assert.throws(() => projectUrl("https://name:secret@example.com"));
  assert.throws(() => projectUrl("http://127.0.0.1"));
  assert.equal(publicAddress("169.254.169.254"), false);
  const report = websiteReport(
    '<title>Studio</title><h1>Signup</h1><form></form><a href="/start">Start</a><a href="https://elsewhere.example">Other</a>',
    projectUrl("example.com"),
  );
  assert.deepEqual(report.sections[1].items, [
    { label: "Start", url: "https://example.com/start" },
  ]);
  assert.equal(report.facts[1][1], "1");
});

const source =
  'import flagsmith from "flagsmith";\nimport Original from "./Original";\nimport New from "./New";\nexport function View(){\n  return <New />;\n}';
const patch = "@@ -5 +5 @@\n-  return <Original />;\n+  return <New />;";
test("review and retirement preserve either branch and reject ambiguous changes", () => {
  const edit = guardedEdit(source, patch, "signup");
  const guarded = source.replace(edit.before, edit.after);
  assert.equal(
    cleanupEdit(guarded, "signup", "off").after,
    "  return <Original />;",
  );
  assert.equal(cleanupEdit(guarded, "signup", "on").after, edit.before);
  assert.throws(() => guardedEdit(source, patch + "\n" + patch, "signup"));
  assert.throws(() =>
    rolloutSpec({ flag: "signup", betaOnly: true, exposure: -1 }),
  );
});

test("connected workflow previews and approvals with recorded provider calls", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "switchyard-connected-"));
  const env = {
    API_BUDGET_DIR: dir,
    API_DAILY_LIMIT: "100",
    FLAGSMITH_API_TOKEN: "test",
    FLAGSMITH_PROJECT_ID: "1",
    FLAGSMITH_DEMO_ENVIRONMENT_KEY: "env",
    SWITCHYARD_GITHUB_TOKEN: "test",
    SWITCHYARD_GITHUB_REPO: "team/app",
  };
  const previous = Object.fromEntries(
    Object.keys(env).map((k) => [k, process.env[k]]),
  );
  Object.assign(process.env, env);
  t.after(async () => {
    for (const [k, v] of Object.entries(previous)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
    await rm(dir, { recursive: true, force: true });
  });
  let completed = false,
    guarded = false,
    stale = true;
  const writes = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const p = new URL(url).pathname,
      method = options.method,
      body = options.body && JSON.parse(options.body);
    let data;
    if (method !== "GET") writes.push([method, p, body]);
    if (p.endsWith("/environments/env/"))
      data = { id: 2, project: 1, name: "Stage" };
    else if (p.endsWith("/features/"))
      data =
        method === "POST"
          ? { id: 3 }
          : {
              results: guarded
                ? [
                    {
                      id: 3,
                      name: "signup",
                      lifecycle_stage: stale ? "stale" : "live",
                    },
                  ]
                : [],
            };
    else if (p.endsWith("/segments/"))
      data = method === "POST" ? { id: 4 } : { results: [] };
    else if (p.endsWith("/featurestates/") || p.endsWith("/feature-segments/"))
      data = { results: [] };
    else if (p.endsWith("/create-segment-override/")) {
      assert.equal(body.feature_segment.segment, 4);
      data = { id: 7 };
    } else if (p.endsWith("/experiments/5/"))
      data = { name: "Signup", status: "running", feature: 3 };
    else if (p.endsWith("/results/"))
      data = {
        variants: [{ variant: "short", conversions: 84, evaluations: 100 }],
      };
    else if (p.endsWith("/mv-options/"))
      data = { results: [{ id: 6, key: "short" }] };
    else if (p.endsWith("/complete/")) {
      completed = true;
      data = {};
    } else if (p.endsWith("/identities/"))
      data = {
        flags: [
          {
            feature: { name: "signup" },
            enabled: true,
            feature_state_value: "short",
          },
        ],
      };
    else if (p.endsWith("/pulls/9"))
      data = {
        state: "open",
        head: { ref: "topic", sha: "abc", repo: { full_name: "team/app" } },
      };
    else if (p.endsWith("/files"))
      data = [{ filename: "View.tsx", status: "modified", patch }];
    else if (p.endsWith("/contents/View.tsx"))
      data =
        method === "PUT"
          ? {}
          : {
              encoding: "base64",
              sha: "blob",
              size: 180,
              content: Buffer.from(
                guarded
                  ? source.replace(
                      "  return <New />;",
                      guardedEdit(source, patch, "signup").after,
                    )
                  : source,
              ).toString("base64"),
            };
    else if (p.endsWith("/pulls"))
      data =
        method === "POST"
          ? { html_url: "https://github.com/team/app/pull/10" }
          : [];
    else if (p.includes("/git/ref/heads/switchyard/"))
      return new Response(null, { status: 404 });
    else if (p.endsWith("/git/refs")) data = {};
    else if (p.endsWith("/repos/team/app")) data = { default_branch: "main" };
    else if (p.endsWith("/git/ref/heads/main"))
      data = { object: { sha: "def" } };
    else throw Error("Unexpected provider call " + p);
    return Response.json(data);
  });
  const plan = { flag: "signup", exposure: 25, betaOnly: true };
  await provision(plan);
  assert.equal(writes[0][2].default_enabled, false);
  assert.deepEqual(
    writes[1][2].rules[0].conditions.map((c) => c.operator),
    ["PERCENTAGE_SPLIT", "EQUAL"],
  );
  const review = { ...plan, mode: "guard", file: "View.tsx", pr: 9 };
  const preview = await reviewProject(review, false);
  await assert.rejects(
    reviewProject({ ...review, revision: "old" }, true),
    /changed/,
  );
  assert.ok(
    (await reviewProject({ ...review, revision: preview.revision }, true)).url,
  );
  guarded = true;
  const cleanup = { ...review, mode: "cleanup", keep: "off" };
  const retirement = await reviewProject(cleanup, false);
  assert.ok(
    (await reviewProject({ ...cleanup, revision: retirement.revision }, true))
      .url,
  );
  stale = false;
  await assert.rejects(reviewProject(cleanup, false), /not marked/);
  const exp = { experiment: 5, variant: 6 };
  const evidence = await experiment(exp, false);
  await assert.rejects(
    experiment({ ...exp, revision: "old" }, true),
    /Refresh/,
  );
  assert.equal(completed, false);
  await experiment({ ...exp, revision: evidence.revision }, true);
  assert.equal(completed, true);
  assert.equal(
    (await explainIdentity({ identity: "guest_01" })).flags[0].value,
    "short",
  );
});
