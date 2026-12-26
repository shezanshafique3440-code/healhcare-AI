export type Status = "LOW" | "NORMAL" | "HIGH" | "UNKNOWN";

type Measurement = {
  value: number | null;
  refLow: number | null;
  refHigh: number | null;
};

/**
 * Compares a value with the range printed on the report, and with nothing else.
 * There are deliberately no built-in "usual" ranges.
 *
 * - Both limits count as inside the range.
 * - NORMAL needs both limits. With only one, a value beyond that limit is still
 *   LOW or HIGH, but any other value is UNKNOWN: the other limit may exist and
 *   simply have been unreadable.
 */
export function calculateStatus({ value, refLow, refHigh }: Measurement): Status {
  if (value === null || !Number.isFinite(value)) return "UNKNOWN";
  if (refLow !== null && !Number.isFinite(refLow)) return "UNKNOWN";
  if (refHigh !== null && !Number.isFinite(refHigh)) return "UNKNOWN";
  if (refLow !== null && refHigh !== null && refLow > refHigh) return "UNKNOWN";

  if (refLow !== null && value < refLow) return "LOW";
  if (refHigh !== null && value > refHigh) return "HIGH";
  if (refLow !== null && refHigh !== null) return "NORMAL";
  return "UNKNOWN";
}
