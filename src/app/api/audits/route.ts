import { randomBytes } from "node:crypto";
import { z } from "zod";
import { parseWebsite } from "@/lib/url";
import { AppError } from "@/server/errors";
import { createAudit } from "@/server/report-store";
import { route } from "@/server/route";
import { appServices } from "@/server/services";
import { identify, newVisitorCookie } from "@/server/visitor";
import { businessDescription, budgetReached } from "./shared";

const FREE_PER_DAY = 3;

const body = z.union([z.object({ url: z.string().min(1).max(2_000) }), businessDescription]);

/** Starts a report, or finds the one already made for this site today. The stream does the work. */
export const POST = route({ body }, async ({ request, body }) => {
  const { call, hashSecret, dailyBudget } = await appServices();
  const visitor = identify(request, hashSecret);
  const fresh = visitor.deviceHash ? null : newVisitorCookie(hashSecret);

  const result = await createAudit(call, {
    publicId: randomBytes(12).toString("base64url"),
    deviceHash: visitor.deviceHash ?? fresh?.deviceHash ?? "",
    ipHash: visitor.ipHash,
    ...businessFrom(body),
    perDay: FREE_PER_DAY,
    dailyBudget,
  });

  if (result.result === "budget_reached") throw budgetReached();
  if (!("publicId" in result)) {
    throw new AppError(
      "rate_limited",
      `You have used your ${FREE_PER_DAY} free checks for today. You get ${FREE_PER_DAY} more after midnight UTC.`,
    );
  }
  return Response.json(
    { publicId: result.publicId },
    { status: 201, headers: fresh ? { "set-cookie": fresh.cookie } : {} },
  );
});

function businessFrom(input: z.infer<typeof body>) {
  if ("name" in input) {
    return { domain: null, url: null, name: input.name, description: input.description };
  }
  const website = parseWebsite(input.url);
  if (!website.ok) {
    throw website.reason === "blocked"
      ? new AppError("blocked_address", "That is not a public website address.")
      : new AppError(
          "invalid_url",
          "That does not look like a website address. Try something like example.com.",
        );
  }
  return { domain: website.domain, url: website.url, name: null, description: null };
}
