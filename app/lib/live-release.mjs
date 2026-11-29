import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { reserveCall } from "./quota.mjs";

export const digest = (value) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");
const required = (key) => {
  if (!process.env[key])
    throw Error("Configure " + key + " on the server first.");
  return process.env[key];
};
export function flagKey(value) {
  if (typeof value !== "string" || !/^[a-z][a-z0-9_]{0,59}$/.test(value))
    throw Error("Enter a lowercase flag key.");
  return value;
}
export function numberId(value) {
  if (!/^[1-9]\d{0,9}$/.test(String(value)))
    throw Error("Enter a valid numeric ID.");
  return Number(value);
}
export async function provider(
  url,
  headers,
  method = "GET",
  body,
  optional = false,
) {
  if (
    !(await reserveCall(
      process.env.API_BUDGET_DIR || resolve(".switchyard-budget"),
      Number(process.env.API_DAILY_LIMIT ?? 20),
    ))
  )
    throw Error(
      "Daily API budget reached. Existing changes are retained. Retry after the UTC reset.",
    );
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json", ...headers },
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (optional && res.status === 404) return null;
  if (!res.ok)
    throw Error(
      new URL(url).hostname +
        " returned HTTP " +
        res.status +
        ". Review permissions, target and available budget before retrying.",
    );
  return res.status === 204 ? {} : res.json();
}
export const management = (path, method, body) =>
  provider(
    (
      process.env.FLAGSMITH_API_BASE || "https://api.flagsmith.com/api/v1"
    ).replace(/\/$/, "") + path,
    { Authorization: "Api-Key " + required("FLAGSMITH_API_TOKEN") },
    method,
    body,
  );
export const projectPath = () =>
  "/projects/" + numberId(required("FLAGSMITH_PROJECT_ID"));
export const envPath = () =>
  "/environments/" +
  encodeURIComponent(required("FLAGSMITH_DEMO_ENVIRONMENT_KEY"));
export async function readEnvironment() {
  const env = await management(envPath() + "/");
  if (
    Number(env.project?.id ?? env.project) !==
    numberId(required("FLAGSMITH_PROJECT_ID"))
  )
    throw Error("Environment belongs to another Flagsmith project.");
  return env;
}
export function rolloutSpec(input) {
  const flag = flagKey(input.flag);
  if (
    typeof input.betaOnly !== "boolean" ||
    !Number.isFinite(input.exposure) ||
    input.exposure <= 0 ||
    input.exposure > 100
  )
    throw Error("Select a rollout percentage above zero and at most 100.");
  const conditions = [
    { operator: "PERCENTAGE_SPLIT", value: String(input.exposure) },
  ];
  if (input.betaOnly)
    conditions.push({ operator: "EQUAL", property: "beta", value: "true" });
  return {
    flag,
    betaOnly: input.betaOnly,
    exposure: input.exposure,
    rules: [{ type: "ALL", rules: [], conditions }],
  };
}
export async function provision(input) {
  const spec = rolloutSpec(input),
    env = await readEnvironment(),
    project = projectPath();
  const marker = "Switchyard " + digest([env.id, spec]).slice(0, 20);
  const features = (
    await management(
      project + "/features/?search=" + spec.flag + "&environment=" + env.id,
    )
  ).results;
  let feature = features.find((f) => f.name === spec.flag);
  if (feature && feature.description !== marker)
    throw Error(
      "This flag key already belongs to another plan. Choose a new key.",
    );
  if (!feature)
    feature = await management(project + "/features/", "POST", {
      name: spec.flag,
      default_enabled: false,
      description: marker,
    });
  const name = "sw_" + feature.id + "_" + digest(spec).slice(0, 10);
  const segments = await management(project + "/segments/?q=" + name);
  let segment = (segments.results || segments).find((s) => s.name === name);
  if (segment && segment.description !== marker)
    throw Error("Segment name is already in use.");
  if (!segment)
    segment = await management(project + "/segments/", "POST", {
      name,
      description: marker,
      rules: spec.rules,
    });
  const endpoint =
    envPath() + "/features/" + feature.id + "/create-segment-override/";
  const state = await management(
    envPath() + "/featurestates/?feature=" + feature.id,
  );
  const overrides = await management(
    "/features/feature-segments/?feature=" +
      feature.id +
      "&environment=" +
      env.id,
  );
  const existing = (overrides.results || overrides).find(
    (o) => (o.segment?.id ?? o.segment) === segment.id,
  );
  const matching =
    existing &&
    (state.results || state).find((s) => s.feature_segment === existing.id);
  if (existing && !matching?.enabled)
    throw Error("An existing override requires review in Flagsmith.");
  if (!matching)
    await management(endpoint, "POST", {
      enabled: true,
      feature_state_value: { type: "unicode", string_value: "variant" },
      feature_segment: { segment: segment.id },
    });
  return {
    message: "Flagsmith rollout configured",
    environment: env.name,
    flag: spec.flag,
    segment: name,
    exposure: spec.exposure,
    betaOnly: spec.betaOnly,
  };
}
export async function experiment(input, approve) {
  const id = numberId(input.experiment),
    base = envPath() + "/experiments/" + id + "/";
  const info = await management(base),
    results = await management(base + "results/");
  const options = await management(
    projectPath() +
      "/features/" +
      numberId(info.feature?.id ?? info.feature) +
      "/mv-options/",
  );
  const variants = (options.results || options).map((v) => ({
    id: v.id,
    name: v.key || v.string_value || String(v.id),
  }));
  const snapshot = {
    experiment: id,
    name: info.name,
    status: info.status,
    results,
    variants,
  };
  const revision = digest(snapshot);
  if (!approve) return { ...snapshot, revision };
  if (
    !results ||
    !Object.keys(results).length ||
    !["running", "paused"].includes(info.status) ||
    revision !== input.revision
  )
    throw Error(
      "Refresh the experiment results and review the current evidence before approval.",
    );
  const choice =
    input.variant === "control"
      ? { rollout_decision: "control" }
      : {
          rollout_decision: "variant",
          rollout_variant: numberId(input.variant),
        };
  if (
    choice.rollout_decision === "variant" &&
    !variants.some((v) => v.id === choice.rollout_variant)
  )
    throw Error("Select an available variant.");
  await management(base + "complete/", "POST", choice);
  return {
    message: "Flagsmith completed the experiment with the approved choice.",
    ...choice,
  };
}
export async function explainIdentity(input) {
  if (
    typeof input.identity !== "string" ||
    !input.identity.trim() ||
    input.identity.length > 160
  )
    throw Error("Enter an identity identifier of 1–160 characters.");
  const base = (
    process.env.FLAGSMITH_EDGE_BASE || "https://edge.api.flagsmith.com/api/v1"
  ).replace(/\/$/, "");
  const data = await provider(
    base + "/identities/?identifier=" + encodeURIComponent(input.identity),
    { "X-Environment-Key": required("FLAGSMITH_DEMO_ENVIRONMENT_KEY") },
  );
  return {
    identity: input.identity,
    flags: data.flags.map((f) => ({
      flag: f.feature.name,
      enabled: f.enabled,
      value: f.feature_state_value,
      explanation: f.enabled
        ? "This identity receives the enabled experience."
        : "This identity receives the fallback experience.",
    })),
    note: "Flagsmith returned these evaluated states. The evaluation response does not identify a matching rule.",
  };
}
