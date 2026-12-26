/**
 * npm run check-ai: sends the invented report in samples/ through the real AI
 * service and prints what went wrong. The app itself hides these details, because
 * they could contain report data. Only invented data is used here.
 */
import { readFile } from "node:fs/promises";
import { it } from "vitest";
import { getProvider } from "@/lib/ai";
import { explanationSchema, extractionSchema } from "@/lib/schemas";
import { calculateStatus } from "@/lib/status";

const secrets = [process.env.GEMINI_API_KEY, process.env.ANTHROPIC_API_KEY].filter((key) => !!key);

function print(text: string) {
  const safe = secrets.reduce<string>((result, key) => result.replaceAll(key ?? "", "[KEY]"), text);
  process.stdout.write(`${safe}\n`);
}

const realFetch = globalThis.fetch;
globalThis.fetch = async (...args) => {
  const started = Date.now();
  const seconds = () => `${((Date.now() - started) / 1000).toFixed(1)}s`;
  print(`  ${String(args[0]).split("/").pop()}`);
  try {
    const response = await realFetch(...args);
    print(`  HTTP ${response.status} (${seconds()})`);
    const body = await response.clone().text();
    if (!response.ok) print(body.slice(0, 1500));
    else print(`  finish: ${/"(?:finishReason|stop_reason|blockReason)":\s*"(\w+)"/.exec(body)?.[1] ?? "none"}`);
    return response;
  } catch (error) {
    const { name, message, cause } = error as Error;
    print(`  No connection (${seconds()}): ${name}: ${message} ${cause ? String(cause) : ""}`);
    throw error;
  }
};

it("check-ai", { timeout: 400_000 }, async () => {
  const signal = new AbortController().signal;
  try {
    print(`\nProvider: ${process.env.AI_PROVIDER || "anthropic"}`);
    const provider = getProvider(false);

    print("1. Reading the sample report...");
    const bytes = new Uint8Array(await readFile("samples/fake-cbc.png"));
    const report = extractionSchema.parse(
      await provider.extractReport({ bytes, mediaType: "image/png" }, signal),
    );
    for (const row of report.tests) {
      print(`  ${row.testName}: ${row.value} ${row.unit} (${row.refLow} - ${row.refHigh}) ${calculateStatus(row)}`);
    }

    print("2. Explaining in Urdu...");
    const rows = report.tests.map((row, id) => ({
      ...row,
      testName: row.testName ?? "?",
      id,
      status: calculateStatus(row),
    }));
    const explanation = explanationSchema.parse(await provider.explainResults(rows, signal));
    print(`  ${explanation.tests.length} explanations, ${explanation.questions.length} questions`);
    print("\nRESULT: OK\n");
  } catch (error) {
    print(`\nRESULT: FAILED (${error instanceof Error ? error.message : "unknown"})\n`);
  }
});
