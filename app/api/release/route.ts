import { timingSafeEqual } from "node:crypto";
import {
  digest,
  experiment,
  explainIdentity,
  provision,
  rolloutSpec,
} from "@/app/lib/live-release.mjs";
import { reviewProject } from "@/app/lib/review-pr.mjs";

export async function POST(request: Request) {
  const secret = process.env.SWITCHYARD_OPERATOR_KEY;
  const auth = request.headers.get("Authorization") || "";
  if (
    !secret ||
    !timingSafeEqual(
      Buffer.from(digest(auth)),
      Buffer.from(digest("Bearer " + secret)),
    )
  )
    return Response.json(
      {
        error: "A configured maintainer key is required for connected actions.",
      },
      { status: 403 },
    );
  try {
    const input = await request.json();
    let result;
    switch (input.action) {
      case "identity":
        result = await explainIdentity(input);
        break;
      case "preview-rollout": {
        const spec = rolloutSpec(input);
        result = {
          ...spec,
          project: process.env.FLAGSMITH_PROJECT_ID,
          environment:
            process.env.SWITCHYARD_ENVIRONMENT_LABEL ||
            "Configured environment",
          revision: digest([
            spec,
            process.env.FLAGSMITH_PROJECT_ID,
            process.env.FLAGSMITH_DEMO_ENVIRONMENT_KEY,
          ]),
        };
        break;
      }
      case "rollout":
        if (
          input.revision !==
          digest([
            rolloutSpec(input),
            process.env.FLAGSMITH_PROJECT_ID,
            process.env.FLAGSMITH_DEMO_ENVIRONMENT_KEY,
          ])
        )
          throw Error("Preview this rollout before approving it.");
        result = await provision(input);
        break;
      case "results":
      case "promote":
        result = await experiment(input, input.action === "promote");
        break;
      case "preview-pr":
      case "open-pr":
        result = await reviewProject(input, input.action === "open-pr");
        break;
      default:
        throw Error("Unknown release action.");
    }
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return Response.json(
      {
        error: err instanceof Error ? err.message : "Connected action failed.",
      },
      { status: 400 },
    );
  }
}
