import type { Config } from "@netlify/functions";
import { db } from "../../db/index.js";
import { errors } from "../../db/schema.js";
import { eq, and } from "drizzle-orm";

export default async (req: Request) => {
  const { next_run } = await req.json();
  console.log(`[Health Monitor] Running check. Next run: ${next_run}`);

  try {
    const allErrors = await db.select().from(errors);

    const open = allErrors.filter((e) => e.status === "open");
    const critical = open.filter((e) => e.severity === "critical");
    const resolved = allErrors.filter((e) => e.status === "resolved");

    console.log(
      `[Health Monitor] Status — Total: ${allErrors.length}, Open: ${open.length}, Critical: ${critical.length}, Resolved: ${resolved.length}`
    );

    if (critical.length > 0) {
      console.warn(
        `[Health Monitor] ALERT: ${critical.length} critical unresolved error(s) detected.`
      );
    }
  } catch (err) {
    console.error("[Health Monitor] Database check failed:", err);
  }
};

export const config: Config = {
  schedule: "@hourly",
};
