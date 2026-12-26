import { getProvider } from "@/lib/ai";
import { jsonError, jsonFailure, jsonOk } from "@/lib/api-response";
import { isUnsafeText } from "@/lib/safety";
import { coversEveryRow, explainRequestSchema, explanationSchema } from "@/lib/schemas";
import { calculateStatus } from "@/lib/status";

export const maxDuration = 180;

export async function POST(request: Request): Promise<Response> {
  const body = explainRequestSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return jsonError("BAD_REQUEST");

  try {
    // Statuses are worked out here, not taken from the browser or the AI.
    const rows = body.data.tests.map((row, id) => ({ ...row, id, status: calculateStatus(row) }));
    const raw = await getProvider(body.data.demo).explainResults(rows, request.signal);

    const result = explanationSchema.safeParse(raw);
    if (!result.success || !coversEveryRow(result.data, rows.length)) {
      return jsonError("BAD_EXPLANATION");
    }
    const texts = [
      ...result.data.tests.flatMap((t) => [t.measures, t.statusMeaning]),
      ...result.data.questions,
    ];
    if (texts.some(isUnsafeText)) return jsonError("BAD_EXPLANATION");

    return jsonOk(result.data);
  } catch (error) {
    return jsonFailure(error);
  }
}
