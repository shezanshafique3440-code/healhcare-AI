import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";
import { AppError } from "@/lib/app-error";
import { explanationSchema, extractionSchema } from "@/lib/schemas";
import { EXPLANATION_PROMPT, EXTRACTION_PROMPT } from "./prompts";
import type { AiProvider, ReportFile, RowToExplain } from "./types";

const DEFAULT_MODEL = "claude-opus-5-6";

export class AnthropicProvider implements AiProvider {
  private readonly client: Anthropic;
  private readonly model: string;

  constructor(apiKey: string, model?: string) {
    this.model = model || DEFAULT_MODEL;
    this.client = new Anthropic({
      apiKey,
      timeout: 80_000,
      maxRetries: 1,
      // Keeps request bodies out of the logs even if ANTHROPIC_LOG=debug is set.
      logLevel: "off",
    });
  }

  extractReport({ bytes, mediaType }: ReportFile, signal: AbortSignal): Promise<unknown> {
    const data = Buffer.from(bytes).toString("base64");
    const file: Anthropic.Beta.BetaContentBlockParam =
      mediaType === "application/pdf"
        ? { type: "document", source: { type: "base64", media_type: mediaType, data } }
        : { type: "image", source: { type: "base64", media_type: mediaType, data } };

    return this.request(
      EXTRACTION_PROMPT,
      [file, { type: "text", text: "Transcribe the CBC rows of this report." }],
      extractionSchema,
      signal,
    );
  }

  explainResults(rows: RowToExplain[], signal: AbortSignal): Promise<unknown> {
    return this.request(
      EXPLANATION_PROMPT,
      [{ type: "text", text: JSON.stringify(rows) }],
      explanationSchema,
      signal,
    );
  }

  private async request(
    system: string,
    content: Anthropic.Beta.BetaContentBlockParam[],
    schema: z.ZodType,
    signal: AbortSignal,
  ): Promise<unknown> {
    let response: Anthropic.Beta.BetaMessage;
    try {
      response = await this.client.beta.messages.create(
        {
          model: this.model,
          max_tokens: 16_000,
          system,
          messages: [{ role: "user", content }],
          output_config: { effort: "medium", format: zodOutputFormat(schema) },
          // If the model declines, the API retries on its own fallback model.
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
        },
        { signal },
      );
    } catch (error) {
      throw toAppError(error);
    }

    if (response.stop_reason !== "end_turn") throw new AppError("AI_FAILED");
    const text = response.content.findLast((block) => block.type === "text")?.text;
    try {
      return JSON.parse(text ?? "");
    } catch {
      throw new AppError("AI_FAILED");
    }
  }
}

function toAppError(error: unknown): AppError {
  if (error instanceof Anthropic.AuthenticationError) return new AppError("NOT_CONFIGURED");
  if (error instanceof Anthropic.PermissionDeniedError) return new AppError("NOT_CONFIGURED");
  if (error instanceof Anthropic.RateLimitError) return new AppError("BUSY");
  if (error instanceof Anthropic.APIError && error.status === 529) return new AppError("BUSY");
  if (error instanceof Anthropic.APIError && error.status === 413) return new AppError("TOO_LARGE");
  return new AppError("AI_FAILED");
}
