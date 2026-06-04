import type { Config, Context } from "@netlify/functions";
import { db } from "../../db/index.js";
import { errors } from "../../db/schema.js";
import { eq } from "drizzle-orm";

export default async (req: Request, context: Context) => {
  const id = parseInt(context.params.id);

  if (isNaN(id)) {
    return Response.json({ error: "Invalid ID" }, { status: 400 });
  }

  if (req.method === "PATCH") {
    try {
      const body = await req.json();
      const { status } = body;

      if (!["open", "in_progress", "resolved"].includes(status)) {
        return Response.json({ error: "Invalid status" }, { status: 400 });
      }

      const [updated] = await db
        .update(errors)
        .set({
          status,
          resolvedAt: status === "resolved" ? new Date() : null,
        })
        .where(eq(errors.id, id))
        .returning();

      if (!updated) {
        return Response.json({ error: "Error not found" }, { status: 404 });
      }

      return Response.json(updated);
    } catch {
      return Response.json({ error: "Failed to update error" }, { status: 500 });
    }
  }

  return new Response("Method not allowed", { status: 405 });
};

export const config: Config = {
  path: "/api/errors/:id",
};
