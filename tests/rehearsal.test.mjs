import test from "node:test";
import assert from "node:assert/strict";
import { changed, localPlan, roster, example } from "../app/lib/rehearsal.ts";

test("the same sample exposes a targeting leak and verifies its correction", () => {
  const plan = localPlan(example);
  assert.equal(plan.exposure, 50);
  assert.equal(plan.betaOnly, true);
  assert.ok(roster.some((p) => changed(p, plan)));
  assert.ok(roster.every((p) => p.beta || !changed(p, plan)));
  assert.ok(
    roster.some((p) => !p.beta && changed(p, { ...plan, betaOnly: false })),
  );
  assert.equal(
    roster.filter((p) => changed(p, { ...plan, exposure: 0 })).length,
    0,
  );
});
