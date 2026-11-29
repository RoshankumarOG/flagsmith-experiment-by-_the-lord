import { reserveCall } from "./quota.mjs";

export async function suggestName(goal: string) {
  const key = process.env.GEMINI_API_KEY;
  if (!key || !process.env.API_BUDGET_DIR) return { source: "Local planner" };
  try {
    const allowed = await reserveCall(
      process.env.API_BUDGET_DIR,
      Number(process.env.API_DAILY_LIMIT ?? 20),
    );
    if (!allowed) return { source: "Local planner · daily budget closed" };
    const model = encodeURIComponent(
      process.env.GEMINI_MODEL || "gemini-2.5-flash",
    );
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        redirect: "error",
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text:
                    "Return only a short snake_case feature flag name for this request: " +
                    goal,
                },
              ],
            },
          ],
          generationConfig: {
            maxOutputTokens: 128,
            thinkingConfig: { thinkingBudget: 0 },
          },
        }),
      },
    );
    if (response.ok) {
      const name = (
        await response.json()
      ).candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (typeof name === "string" && /^[a-z][a-z0-9_]{0,59}$/.test(name))
        return { source: "Gemini-assisted", name };
    }
  } catch {
    /* A storage or provider failure leaves the local planner available. */
  }
  return { source: "Local planner · live service unavailable" };
}
