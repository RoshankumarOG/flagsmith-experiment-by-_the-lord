import { reserveCall } from "@/app/lib/quota.mjs";
import { roster } from "@/app/lib/rehearsal";

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  if (!roster.some((p) => p.id === id))
    return Response.json(
      { message: "Unknown sample identity." },
      { status: 400 },
    );
  const key = process.env.FLAGSMITH_DEMO_ENVIRONMENT_KEY;
  if (!key)
    return Response.json({
      message:
        "No Flagsmith demo environment connected. The explanation above uses the sandbox roster.",
    });
  try {
    if (
      !(await reserveCall(
        process.env.API_BUDGET_DIR,
        Number(process.env.API_DAILY_LIMIT ?? 20),
      ))
    ) {
      return Response.json(
        {
          message:
            "Live API budget closed. Sandbox evaluation remains available.",
        },
        { status: 429 },
      );
    }
    const res = await fetch(
      (
        process.env.FLAGSMITH_EDGE_BASE ||
        "https://edge.api.flagsmith.com/api/v1"
      ).replace(/\/$/, "") +
        "/identities/?identifier=" +
        id,
      {
        headers: { "X-Environment-Key": key },
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!res.ok) throw new Error();
    const { flags } = await res.json();
    return Response.json({
      flags: flags.map(
        (f: { feature: { name: string }; enabled: boolean }) => ({
          name: f.feature.name,
          enabled: f.enabled,
        }),
      ),
    });
  } catch {
    return Response.json(
      { message: "Live evaluation unavailable. The sandbox is still active." },
      { status: 503 },
    );
  }
}
