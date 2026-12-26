import "server-only";
import { AppError } from "@/lib/app-error";
import { AnthropicProvider } from "./anthropic";
import { DemoProvider } from "./demo";
import type { AiProvider } from "./types";

/**
 * To swap the AI service, implement AiProvider and add a case here.
 * Demo data is returned only when the user asked for the demo. A missing key is
 * an error, so nobody can mistake fake values for their own report.
 */
export function getProvider(demo: boolean): AiProvider {
  if (demo) return new DemoProvider();

  switch (process.env.AI_PROVIDER || "anthropic") {
    case "anthropic": {
      const apiKey = process.env.ANTHROPIC_API_KEY;
      if (!apiKey) throw new AppError("NOT_CONFIGURED");
      return new AnthropicProvider(apiKey, process.env.ANTHROPIC_MODEL);
    }
    default:
      throw new AppError("NOT_CONFIGURED");
  }
}
