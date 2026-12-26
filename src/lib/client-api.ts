import { AppError } from "./app-error";
import { isErrorCode } from "./messages";
import {
  type ConfirmedRow,
  type Explanation,
  explanationSchema,
  type Extraction,
  extractionSchema,
} from "./schemas";

/** null means the demo. */
export async function requestExtraction(file: File | null, signal: AbortSignal): Promise<Extraction> {
  const form = new FormData();
  if (file) form.set("file", await shrinkImage(file));
  else form.set("demo", "true");
  return extractionSchema.parse(await post("/api/extract", { body: form, signal }));
}

export async function requestExplanation(
  tests: ConfirmedRow[],
  demo: boolean,
  signal: AbortSignal,
): Promise<Explanation> {
  const body = JSON.stringify({ confirmed: true, demo, tests });
  const headers = { "Content-Type": "application/json" };
  return explanationSchema.parse(await post("/api/explain", { body, headers, signal }));
}

async function post(url: string, init: RequestInit): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, { ...init, method: "POST" });
  } catch {
    throw new AppError("NETWORK");
  }
  const body: unknown = await response.json().catch(() => null);
  if (response.ok) return body;
  const code = body && typeof body === "object" && "error" in body ? body.error : null;
  if (isErrorCode(code)) throw new AppError(code);
  // A host may reject a large upload before our route sees it.
  throw new AppError(response.status === 413 ? "TOO_LARGE" : "AI_FAILED");
}

const MAX_EDGE_PX = 2576;

/**
 * Re-encodes photos before upload: faster on mobile data, within AI image
 * limits, and without photo metadata such as location. PDFs go as they are, and
 * so does an image the browser cannot decode.
 */
async function shrinkImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_EDGE_PX / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
    return blob ? new File([blob], "report.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}
