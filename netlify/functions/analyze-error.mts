import type { Config } from "@netlify/functions";
import Anthropic from "@anthropic-ai/sdk";
import { db } from "../../db/index.js";
import { errors, fixes } from "../../db/schema.js";
import { eq } from "drizzle-orm";

const anthropic = new Anthropic();

export default async (req: Request) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  let errorId: number;
  try {
    const body = await req.json();
    errorId = parseInt(body.errorId);
    if (isNaN(errorId)) throw new Error("invalid");
  } catch {
    return Response.json({ error: "Valid errorId is required" }, { status: 400 });
  }

  const [error] = await db.select().from(errors).where(eq(errors.id, errorId));
  if (!error) {
    return Response.json({ error: "Error not found" }, { status: 404 });
  }

  const prompt = `You are an expert web developer and site reliability engineer. A website error has been reported. Analyze it and return ONLY a JSON object — no markdown, no explanation outside the JSON.

Error Report:
- Site URL: ${error.url}
- Error Type: ${error.errorType}
- Severity: ${error.severity}
- Message: ${error.message}
${error.stackTrace ? `\nStack Trace:\n${error.stackTrace}` : ""}

Return this exact JSON structure:
{
  "suggestion": "one clear sentence describing the primary fix action",
  "explanation": "2-3 sentences explaining the root cause",
  "steps": ["specific actionable step 1", "step 2", "step 3"],
  "codeSnippet": "corrected code example or null if not applicable",
  "prevention": "one sentence on preventing this error in future deploys"
}`;

  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-5",
      max_tokens: 1024,
      messages: [{ role: "user", content: prompt }],
    });

    const responseText =
      message.content[0].type === "text" ? message.content[0].text : "";

    let analysis: {
      suggestion: string;
      explanation: string;
      steps: string[];
      codeSnippet: string | null;
      prevention: string;
    };

    try {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      analysis = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
    } catch {
      analysis = {
        suggestion: "Review the AI explanation below for fix details.",
        explanation: responseText,
        steps: [],
        codeSnippet: null,
        prevention: "",
      };
    }

    if (!analysis) {
      analysis = {
        suggestion: "Review the AI explanation below for fix details.",
        explanation: responseText,
        steps: [],
        codeSnippet: null,
        prevention: "",
      };
    }

    const [fix] = await db
      .insert(fixes)
      .values({
        errorId,
        suggestion: analysis.suggestion,
        explanation: analysis.explanation,
        codeSnippet: analysis.codeSnippet || null,
        aiModel: "claude-sonnet-4-5",
      })
      .returning();

    await db
      .update(errors)
      .set({ status: "in_progress" })
      .where(eq(errors.id, errorId));

    return Response.json({ fix, analysis });
  } catch (err) {
    console.error("Analysis error:", err);
    return Response.json({ error: "AI analysis failed. Please try again." }, { status: 500 });
  }
};

export const config: Config = {
  path: "/api/analyze",
};
