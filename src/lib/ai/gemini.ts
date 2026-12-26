import "server-only";
import { z } from "zod";
import { AppError } from "@/lib/app-error";
import { explanationSchema, extractionSchema } from "@/lib/schemas";
import { EXPLANATION_PROMPT, EXTRACTION_PROMPT } from "./prompts";
import type { AiProvider, ReportFile, RowToExplain } from "./types";

const DEFAULT_MODEL = "gemini-3.8-flash";
/** Lighter model for when the main one is overloaded, over its quota or too slow. */
const FALLBACK_MODEL = "gemini-flash-lite-latest";
// Together these must stay below maxDuration in the API routes.
const FIRST_TIMEOUT_MS = 60_000;
const FALLBACK_TIMEOUT_MS = 100_000;

type Part = { text: string } | { inlineData: { mimeType: string; data: string } };

const replySchema = z.object({
  candidates: z
    .array(
      z.object({
        finishReason: z.string().optional(),
        content: z.object({
          parts: z.array(z.object({ text: z.string().optional(), thought: z.boolean().optional() })),
        }),
      }),
    )
    .min(1),
});

const errorSchema = z.object({
  error: z.object({ details: z.array(z.object({ reason: z.string().optional() })) }),
});

export class GeminiProvider implements AiProvider {
  private readonly model: string;

  constructor(private readonly apiKey: string, model?: string) {
    this.model = model || DEFAULT_MODEL;
  }

  extractReport({ bytes, mediaType }: ReportFile, signal: AbortSignal): Promise<unknown> {
    const data = Buffer.from(bytes).toString("base64");
    return this.request(
      EXTRACTION_PROMPT,
      [{ inlineData: { mimeType: mediaType, data } }, { text: "Transcribe the CBC rows of this report." }],
      extractionSchema,
      signal,
    );
  }

  explainResults(rows: RowToExplain[], signal: AbortSignal): Promise<unknown> {
    return this.request(EXPLANATION_PROMPT, [{ text: JSON.stringify(rows) }], explanationSchema, signal);
  }

  private async request(
    system: string,
    parts: Part[],
    schema: z.ZodType,
    signal: AbortSignal,
  ): Promise<unknown> {
    const body = JSON.stringify({
      store: false, // turns off the project's own request logging
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts }],
      generationConfig: {
        responseMimeType: "application/json",
        responseJsonSchema: toGeminiSchema(schema),
      },
    });
    try {
      return await this.send(this.model, body, signal, FIRST_TIMEOUT_MS);
    } catch (error) {
      const busy = error instanceof AppError && error.code === "BUSY";
      if (!busy || signal.aborted) throw error;
      return this.send(FALLBACK_MODEL, body, signal, FALLBACK_TIMEOUT_MS);
    }
  }

  private async send(
    model: string,
    requestBody: string,
    signal: AbortSignal,
    timeoutMs: number,
  ): Promise<unknown> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const timeout = AbortSignal.timeout(timeoutMs);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": this.apiKey },
        body: requestBody,
        cache: "no-store",
        signal: AbortSignal.any([signal, timeout]),
      });
      const body: unknown = await response.json();
      if (!response.ok) throw toAppError(response.status, body);

      const candidate = replySchema.parse(body).candidates[0];
      if (candidate?.finishReason !== "STOP") throw new AppError("AI_FAILED");
      const text = candidate.content.parts
        .filter((part) => !part.thought)
        .map((part) => part.text ?? "")
        .join("");
      return JSON.parse(text);
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(timeout.aborted ? "BUSY" : "AI_FAILED");
    }
  }
}

/**
 * Sends only the shape. Gemini supports a subset of JSON Schema and can reject a
 * schema whose limits make it too complex. The routes check every limit with Zod.
 */
function toGeminiSchema(schema: z.ZodType): unknown {
  const result = z.toJSONSchema(schema, {
    override: ({ jsonSchema }) => {
      for (const limit of ["minLength", "maxLength", "minItems", "maxItems", "minimum", "maximum"] as const) {
        delete jsonSchema[limit];
      }
    },
  });
  delete result.$schema;
  return result;
}

function toAppError(status: number, body: unknown): AppError {
  if ([429, 500, 503, 504].includes(status)) return new AppError("BUSY");
  if (status === 413) return new AppError("TOO_LARGE");
  // Gemini reports a wrong key as 400, so the reason has to be checked too.
  const reasons = errorSchema.safeParse(body).data?.error.details.map((detail) => detail.reason);
  if ([401, 403, 404].includes(status) || reasons?.includes("API_KEY_INVALID")) {
    return new AppError("NOT_CONFIGURED");
  }
  return new AppError("AI_FAILED");
}
