export const example = "Try a shorter signup form for 50% of beta members.";
export type Plan = {
  flag: string;
  betaOnly: boolean;
  exposure: number;
  source: string;
};
export function localPlan(goal: string): Plan {
  const percent = goal.match(/(\d+(?:\.\d+)?)\s*%/);
  const slug = goal
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 50);
  return {
    flag: /signup/i.test(goal)
      ? "short_signup"
      : "feature_" + (slug || "trial"),
    betaOnly: /beta/i.test(goal),
    exposure: Math.min(100, Number(percent?.[1] ?? 50)),
    source: "Local planner",
  };
}

export const roster = Array.from({ length: 64 }, (_, i) => ({
  id: "guest_" + String(i + 1).padStart(2, "0"),
  beta: (i * 19) % 64 < 32,
  bucket: Math.floor((((i * 37) % 64) * 100) / 64),
}));
export function changed(person: (typeof roster)[number], plan: Plan) {
  return (!plan.betaOnly || person.beta) && person.bucket < plan.exposure;
}
