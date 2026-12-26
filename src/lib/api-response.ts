import "server-only";
import { AppError } from "./app-error";
import type { ErrorCode } from "./messages";

const HTTP_STATUS: Record<ErrorCode, number> = {
  NO_FILE: 400,
  TOO_LARGE: 413,
  BAD_TYPE: 415,
  NOT_CONFIGURED: 503,
  NOT_CBC: 422,
  UNREADABLE: 422,
  BAD_REQUEST: 400,
  BUSY: 503,
  BAD_EXPLANATION: 502,
  AI_FAILED: 502,
  NETWORK: 502,
};

const NO_STORE = { "Cache-Control": "no-store" };

export function jsonOk(body: unknown): Response {
  return Response.json(body, { headers: NO_STORE });
}

export function jsonError(code: ErrorCode): Response {
  return Response.json({ error: code }, { status: HTTP_STATUS[code], headers: NO_STORE });
}

/** Turns any failure into a code. The error itself is dropped: it may hold report data. */
export function jsonFailure(error: unknown): Response {
  return jsonError(error instanceof AppError ? error.code : "AI_FAILED");
}
