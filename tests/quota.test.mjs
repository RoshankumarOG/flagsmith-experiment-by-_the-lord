import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { reserveCall } from "../app/lib/quota.mjs";

test("workers share a daily cap, reset at UTC midnight, and fail closed without storage", async () => {
  const dir = await mkdtemp(join(tmpdir(), "switchyard-"));
  try {
    const day = new Date("2026-01-01T23:59:59Z");
    const results = await Promise.all(
      Array.from({ length: 12 }, () => reserveCall(dir, 3, day)),
    );
    assert.equal(results.filter(Boolean).length, 3);
    assert.equal(await reserveCall(dir, 3, day), false);
    assert.equal(await reserveCall(dir, 3, new Date(+day + 1000)), true);
    assert.equal(await reserveCall(undefined, 3, day), false);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
