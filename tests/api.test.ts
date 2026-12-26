import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as explain } from "@/app/api/explain/route";
import { POST as extract } from "@/app/api/extract/route";
import { MAX_FILE_BYTES } from "@/lib/file-type";
import type { ConfirmedRow, Extraction } from "@/lib/schemas";

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const row: ConfirmedRow = {
  testName: "Hemoglobin", value: 10.2, unit: "g/dL", refLow: 12, refHigh: 15.5, markedCritical: false,
};
const extraction: Extraction = { isCbcReport: true, hasCriticalNotice: false, tests: [row] };
const explanation = {
  tests: [{ id: 0, measures: "یہ خون کا ٹیسٹ ہے۔", statusMeaning: "یہ حد سے کم ہے۔" }],
  questions: ["سوال ایک؟", "سوال دو؟", "سوال تین؟"],
};

const fetchMock = vi.fn<typeof fetch>();

function aiReplies(output: unknown, stopReason = "end_turn") {
  fetchMock.mockImplementation(async () =>
    Response.json({
      id: "msg_1", type: "message", role: "assistant", model: "test", stop_reason: stopReason,
      content: [{ type: "text", text: typeof output === "string" ? output : JSON.stringify(output) }],
      usage: { input_tokens: 1, output_tokens: 1 },
    }),
  );
}

function sentBody() {
  return JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
}

function upload(bytes: number[] | Uint8Array<ArrayBuffer>, name = "report.png") {
  const form = new FormData();
  form.set("file", new File([new Uint8Array(bytes)], name));
  return extract(new Request("http://test/api/extract", { method: "POST", body: form }));
}

function demoUpload() {
  const form = new FormData();
  form.set("demo", "true");
  return extract(new Request("http://test/api/extract", { method: "POST", body: form }));
}

function askExplain(body: unknown) {
  return explain(new Request("http://test/api/explain", { method: "POST", body: JSON.stringify(body) }));
}

async function expectError(response: Response, status: number, error: string) {
  expect(await response.json()).toEqual({ error });
  expect(response.status).toBe(status);
}

const consoleSpies = (["log", "info", "warn", "error", "debug"] as const).map((m) => vi.spyOn(console, m));

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
  vi.stubEnv("ANTHROPIC_LOG", "debug");
  vi.stubEnv("AI_PROVIDER", "");
});

afterEach(() => {
  // Report data must never be logged, on any path these tests take.
  for (const spy of consoleSpies) expect(spy).not.toHaveBeenCalled();
  fetchMock.mockReset();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("POST /api/extract", () => {
  it("sends the file to the AI and returns validated rows, uncached", async () => {
    aiReplies(extraction);
    const response = await upload(PNG);
    expect(await response.json()).toEqual(extraction);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(sentBody().messages[0].content[0]).toEqual({
      type: "image",
      source: { type: "base64", media_type: "image/png", data: Buffer.from(PNG).toString("base64") },
    });
    expect(sentBody().output_config.format.type).toBe("json_schema");
  });

  it("sends a PDF as a document", async () => {
    aiReplies(extraction);
    await upload(new TextEncoder().encode("%PDF-1.7"), "report.pdf");
    expect(sentBody().messages[0].content[0].type).toBe("document");
  });

  it("keeps null for unreadable fields", async () => {
    const tests = [{ testName: null, value: null, unit: null, refLow: null, refHigh: null, markedCritical: false }];
    aiReplies({ ...extraction, tests });
    expect((await (await upload(PNG)).json()).tests).toEqual(tests);
  });

  it("rejects bad files without calling the AI", async () => {
    await expectError(await upload([1, 2, 3]), 415, "BAD_TYPE");
    await expectError(await upload([]), 400, "NO_FILE");
    await expectError(await upload(new Uint8Array(MAX_FILE_BYTES + 1)), 413, "TOO_LARGE");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects AI output of the wrong shape", async () => {
    aiReplies({ ...extraction, tests: [{ ...row, value: "10.2" }] });
    await expectError(await upload(PNG), 422, "UNREADABLE");
    aiReplies("not json");
    await expectError(await upload(PNG), 502, "AI_FAILED");
  });

  it("does not use a refused or cut-off answer", async () => {
    aiReplies(extraction, "refusal");
    await expectError(await upload(PNG), 502, "AI_FAILED");
    aiReplies(extraction, "max_tokens");
    await expectError(await upload(PNG), 502, "AI_FAILED");
  });

  it("rejects reports that are not a CBC", async () => {
    aiReplies({ isCbcReport: false, hasCriticalNotice: false, tests: [] });
    await expectError(await upload(PNG), 422, "NOT_CBC");
  });

  it("never returns demo data for a real upload when the key is missing", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    await expectError(await upload(PNG), 503, "NOT_CONFIGURED");
  });

  it("maps provider errors to a code only", async () => {
    fetchMock.mockImplementation(async () =>
      Response.json({ error: { type: "authentication_error", message: "secret detail" } }, { status: 401 }),
    );
    await expectError(await upload(PNG), 503, "NOT_CONFIGURED");
  });
});

describe("POST /api/explain", () => {
  it("computes statuses on the server and returns the explanation", async () => {
    aiReplies(explanation);
    const response = await askExplain({ confirmed: true, demo: false, tests: [{ ...row, status: "NORMAL" }] });
    expect(await response.json()).toEqual(explanation);
    expect(JSON.parse(sentBody().messages[0].content[0].text)).toEqual([{ ...row, id: 0, status: "LOW" }]);
  });

  it("refuses unconfirmed or invalid values", async () => {
    await expectError(await askExplain({ confirmed: false, demo: false, tests: [row] }), 400, "BAD_REQUEST");
    await expectError(await askExplain({ confirmed: true, demo: false, tests: [] }), 400, "BAD_REQUEST");
    await expectError(await askExplain("nonsense"), 400, "BAD_REQUEST");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("blocks unsafe, incomplete or mismatched explanations", async () => {
    const ask = () => askExplain({ confirmed: true, demo: false, tests: [row] });
    aiReplies({ ...explanation, tests: [{ ...explanation.tests[0], statusMeaning: "آپ بالکل ٹھیک ہیں۔" }] });
    await expectError(await ask(), 502, "BAD_EXPLANATION");
    aiReplies({ ...explanation, questions: ["ایک؟"] });
    await expectError(await ask(), 502, "BAD_EXPLANATION");
    aiReplies({ ...explanation, tests: [{ ...explanation.tests[0], id: 7 }] });
    await expectError(await ask(), 502, "BAD_EXPLANATION");
  });
});

describe("Gemini adapter", () => {
  function geminiReplies(output: unknown, finishReason = "STOP") {
    fetchMock.mockImplementation(async () =>
      Response.json({
        candidates: [
          { finishReason, content: { parts: [{ text: "thinking", thought: true }, { text: JSON.stringify(output) }] } },
        ],
      }),
    );
  }

  beforeEach(() => {
    vi.stubEnv("AI_PROVIDER", "gemini");
    vi.stubEnv("GEMINI_API_KEY", "gemini-key");
  });

  it("extracts a report, keeping the key out of the URL", async () => {
    geminiReplies(extraction);
    expect(await (await upload(PNG)).json()).toEqual(extraction);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(String(url)).toMatch(/models\/gemini-3\.8-flash:generateContent$/);
    expect(new Headers(init?.headers).get("x-goog-api-key")).toBe("gemini-key");
    expect(sentBody().store).toBe(false);
    expect(sentBody().contents[0].parts[0].inlineData).toEqual({
      mimeType: "image/png",
      data: Buffer.from(PNG).toString("base64"),
    });
    expect(JSON.stringify(sentBody().generationConfig)).not.toMatch(/\$schema|"(min|max)/);
  });

  it("explains confirmed values", async () => {
    geminiReplies(explanation);
    const response = await askExplain({ confirmed: true, demo: false, tests: [row] });
    expect(await response.json()).toEqual(explanation);
  });

  it("does not use a blocked or cut-off answer", async () => {
    geminiReplies(extraction, "MAX_TOKENS");
    await expectError(await upload(PNG), 502, "AI_FAILED");
    fetchMock.mockImplementation(async () => Response.json({ promptFeedback: { blockReason: "OTHER" } }));
    await expectError(await upload(PNG), 502, "AI_FAILED");
  });

  it("tries the lighter model once when the main one is busy", async () => {
    geminiReplies(extraction);
    fetchMock.mockImplementationOnce(async () => Response.json({}, { status: 503 }));
    expect(await (await upload(PNG)).json()).toEqual(extraction);
    expect(fetchMock.mock.calls.map(([url]) => String(url).split("/").pop())).toEqual([
      "gemini-3.8-flash:generateContent",
      "gemini-flash-lite-latest:generateContent",
    ]);
  });

  it("tries the lighter model when the main one is too slow", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValueOnce(AbortSignal.abort());
    geminiReplies(extraction);
    fetchMock.mockImplementationOnce(async (_url, init) => {
      init?.signal?.throwIfAborted();
      throw new Error("the signal should have been aborted");
    });
    expect(await (await upload(PNG)).json()).toEqual(extraction);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    timeout.mockRestore();
  });

  it("maps errors to codes", async () => {
    const fail = (status: number, body: unknown) =>
      fetchMock.mockImplementation(async () => Response.json(body, { status }));
    fail(400, { error: { details: [{ reason: "API_KEY_INVALID" }, { locale: "en-US" }] } });
    await expectError(await upload(PNG), 503, "NOT_CONFIGURED");
    fail(400, { error: { message: "other" } });
    await expectError(await upload(PNG), 502, "AI_FAILED");
    fail(429, {});
    await expectError(await upload(PNG), 503, "BUSY");
    vi.stubEnv("GEMINI_API_KEY", "");
    await expectError(await upload(PNG), 503, "NOT_CONFIGURED");
  });
});

describe("demo mode", () => {
  it("runs the whole flow without a key or a network call", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const report: Extraction = await (await demoUpload()).json();
    expect(report.tests.length).toBeGreaterThan(5);
    const response = await askExplain({ confirmed: true, demo: true, tests: report.tests });
    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result.tests).toHaveLength(report.tests.length);
    expect(result.questions).toHaveLength(3);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
