import { suggestName } from "@/app/lib/gemini";
import { localPlan } from "@/app/lib/rehearsal";

export async function POST(request: Request) {
  const data = await request.json().catch(() => null);
  const goal = typeof data?.goal === "string" ? data.goal.trim() : "";
  if (!goal || goal.length > 500)
    return Response.json(
      { error: "Enter a request of 1–500 characters." },
      { status: 400 },
    );
  const suggestion = await suggestName(goal);
  const plan = localPlan(goal);
  return Response.json({
    ...plan,
    flag: suggestion.name ?? plan.flag,
    source: suggestion.source,
  });
}
