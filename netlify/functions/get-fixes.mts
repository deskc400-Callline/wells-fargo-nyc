import type { Config, Context } from "@netlify/functions";
import { db } from "../../db/index.js";
import { fixes } from "../../db/schema.js";
import { eq, desc } from "drizzle-orm";

export default async (req: Request, context: Context) => {
  const errorId = parseInt(context.params.errorId);

  if (isNaN(errorId)) {
    return Response.json({ error: "Invalid error ID" }, { status: 400 });
  }

  if (req.method === "GET") {
    try {
      const errorFixes = await db
        .select()
        .from(fixes)
        .where(eq(fixes.errorId, errorId))
        .orderBy(desc(fixes.createdAt))
        .limit(5);

      return Response.json(errorFixes);
    } catch {
      return Response.json({ error: "Failed to fetch fixes" }, { status: 500 });
    }
  }

  return new Response("Method not allowed", { status: 405 });
};

export const config: Config = {
  path: "/api/fixes/:errorId",
};
