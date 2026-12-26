import type { ErrorCode } from "./messages";

/** Carries a code only, never provider text, which could echo report data. */
export class AppError extends Error {
  constructor(readonly code: ErrorCode) {
    super(code);
    this.name = "AppError";
  }
}
