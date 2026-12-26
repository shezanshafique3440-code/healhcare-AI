import { getProvider } from "@/lib/ai";
import { DemoProvider } from "@/lib/ai/demo";
import type { ReportFile } from "@/lib/ai/types";
import { jsonError, jsonFailure, jsonOk } from "@/lib/api-response";
import { AppError } from "@/lib/app-error";
import { detectMediaType, MAX_FILE_BYTES } from "@/lib/file-type";
import { extractionSchema } from "@/lib/schemas";

export const maxDuration = 180;

const FORM_OVERHEAD_BYTES = 64 * 1024;

export async function POST(request: Request): Promise<Response> {
  if (Number(request.headers.get("content-length")) > MAX_FILE_BYTES + FORM_OVERHEAD_BYTES) {
    return jsonError("TOO_LARGE");
  }

  try {
    const form = await request.formData().catch(() => new FormData());
    const raw =
      form.get("demo") === "true"
        ? await new DemoProvider().extractReport()
        : await getProvider(false).extractReport(await readUpload(form), request.signal);

    const result = extractionSchema.safeParse(raw);
    if (!result.success) return jsonError("UNREADABLE");
    if (!result.data.isCbcReport) return jsonError("NOT_CBC");
    if (result.data.tests.length === 0) return jsonError("UNREADABLE");
    return jsonOk(result.data);
  } catch (error) {
    return jsonFailure(error);
  }
}

async function readUpload(form: FormData): Promise<ReportFile> {
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) throw new AppError("NO_FILE");
  if (file.size > MAX_FILE_BYTES) throw new AppError("TOO_LARGE");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mediaType = detectMediaType(bytes);
  if (!mediaType) throw new AppError("BAD_TYPE");
  return { bytes, mediaType };
}
