import type { ReportMediaType } from "@/lib/file-type";
import type { ConfirmedRow } from "@/lib/schemas";
import type { Status } from "@/lib/status";

export type ReportFile = { bytes: Uint8Array; mediaType: ReportMediaType };
export type RowToExplain = ConfirmedRow & { id: number; status: Status };

/**
 * The only thing the app knows about an AI service.
 * Both methods return unvalidated JSON; the API routes check it with Zod, so an
 * adapter cannot skip validation. Implementations must not log their input.
 */
export interface AiProvider {
  /** Should resolve to the shape of `extractionSchema`. */
  extractReport(file: ReportFile, signal: AbortSignal): Promise<unknown>;
  /** Should resolve to the shape of `explanationSchema`. */
  explainResults(rows: RowToExplain[], signal: AbortSignal): Promise<unknown>;
}
