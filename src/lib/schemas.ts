import { z } from "zod";

export const MAX_ROWS = 50;

const measurement = z.number().nonnegative().nullable();

export const labRowSchema = z.object({
  testName: z.string().trim().min(1).max(100).nullable(),
  value: measurement,
  unit: z.string().trim().max(40).nullable(),
  refLow: measurement,
  refHigh: measurement,
  /** True only if the report itself marks this value as critical. */
  markedCritical: z.boolean(),
});
export type LabRow = z.infer<typeof labRowSchema>;

export const extractionSchema = z.object({
  isCbcReport: z.boolean(),
  /** A critical/panic notice on the report that is not tied to a single row. */
  hasCriticalNotice: z.boolean(),
  tests: z.array(labRowSchema).max(MAX_ROWS),
});
export type Extraction = z.infer<typeof extractionSchema>;

/** A row the user has checked. The name is required by now. */
export const confirmedRowSchema = labRowSchema.extend({
  testName: z.string().trim().min(1).max(100),
});
export type ConfirmedRow = z.infer<typeof confirmedRowSchema>;

export const explainRequestSchema = z.object({
  confirmed: z.literal(true),
  demo: z.boolean(),
  tests: z.array(confirmedRowSchema).min(1).max(MAX_ROWS),
});

export const explanationSchema = z.object({
  tests: z.array(
    z.object({
      id: z.number().int(),
      measures: z.string().trim().min(1).max(1200),
      statusMeaning: z.string().trim().min(1).max(1200),
    }),
  ),
  questions: z.array(z.string().trim().min(1).max(500)).length(3),
});
export type Explanation = z.infer<typeof explanationSchema>;

/** Every row must be explained exactly once, or cards would show the wrong text. */
export function coversEveryRow(explanation: Explanation, rowCount: number): boolean {
  const ids = new Set(explanation.tests.map((t) => t.id));
  return (
    explanation.tests.length === rowCount &&
    ids.size === rowCount &&
    [...ids].every((id) => id >= 0 && id < rowCount)
  );
}
