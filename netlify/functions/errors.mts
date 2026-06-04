import type { Config } from "@netlify/functions";
import { db } from "../../db/index.js";
import { errors } from "../../db/schema.js";
import { desc } from "drizzle-orm";

export default async (req: Request) => {
  if (req.method === "GET") {
    try {
      const allErrors = await db
        .select()
        .from(errors)
        .orderBy(desc(errors.createdAt))
        .limit(100);
      return Response.json(allErrors);
    } catch {
      return Response.json({ error: "Failed to fetch errors" }, { status: 500 });
    }
  }

  if (req.method === "POST") {
    try {
      const body = await req.json();
      const { url, errorType, message, severity, stackTrace, userAgent } = body;

      if (!url || !errorType || !message) {
        return Response.json(
          { error: "url, errorType, and message are required" },
          { status: 400 }
        );
      }

      const [newError] = await db
        .insert(errors)
        .values({
          url,
          errorType,
          message,
          severity: severity || "medium",
          stackTrace: stackTrace || null,
          userAgent: userAgent || null,
        })
        .returning();

      return Response.json(newError, { status: 201 });
    } catch {
      return Response.json({ error: "Failed to create error" }, { status: 500 });
    }
  }

  return new Response("Method not allowed", { status: 405 });
};

export const config: Config = {
  path: "/api/errors",
};
