import { inspectProject } from "@/app/lib/public-project.mjs";

export async function POST(request: Request) {
  const data = await request.json().catch(() => null);
  try {
    return Response.json(await inspectProject(data?.url));
  } catch (error) {
    const raw = error instanceof Error ? error.message : "";
    const message = /^(Enter |Use |The daily |This |Source returned )/.test(raw)
      ? raw
      : "Could not read this public source. Check the URL and try again.";
    return Response.json(
      { error: message },
      { status: message.startsWith("The daily") ? 429 : 400 },
    );
  }
}
