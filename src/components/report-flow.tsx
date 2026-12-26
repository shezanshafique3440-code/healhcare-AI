"use client";

import { useEffect, useRef, useState } from "react";
import { AppError } from "@/lib/app-error";
import { requestExplanation, requestExtraction } from "@/lib/client-api";
import type { ErrorCode } from "@/lib/messages";
import type { ConfirmedRow, Extraction } from "@/lib/schemas";
import { DemoNotice } from "./notices";
import { type ExplanationState, ResultStep } from "./result-step";
import { ReviewStep } from "./review-step";
import { Loading } from "./ui";
import { UploadStep } from "./upload-step";

type Step =
  | { name: "upload"; error: ErrorCode | null }
  | { name: "reading" }
  | { name: "review"; extraction: Extraction; demo: boolean }
  | { name: "result"; rows: ConfirmedRow[]; isCritical: boolean; demo: boolean; state: ExplanationState };

/** Everything lives in this component's memory and disappears when the page closes. */
export function ReportFlow() {
  const [step, setStep] = useState<Step>({ name: "upload", error: null });
  const container = useRef<HTMLDivElement>(null);
  const pending = useRef<AbortController | null>(null);
  const isFirstRender = useRef(true);

  useEffect(() => () => pending.current?.abort(), []);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    window.scrollTo(0, 0);
    container.current?.querySelector("h1")?.focus({ preventScroll: true });
  }, [step.name]);

  function startRequest(): AbortSignal {
    pending.current?.abort();
    pending.current = new AbortController();
    return pending.current.signal;
  }

  function restart() {
    pending.current?.abort();
    setStep({ name: "upload", error: null });
  }

  async function read(file: File | null) {
    const signal = startRequest();
    setStep({ name: "reading" });
    try {
      const extraction = await requestExtraction(file, signal);
      if (!signal.aborted) setStep({ name: "review", extraction, demo: file === null });
    } catch (error) {
      if (!signal.aborted) setStep({ name: "upload", error: toErrorCode(error) });
    }
  }

  async function explain(rows: ConfirmedRow[], isCritical: boolean, demo: boolean) {
    const signal = startRequest();
    const show = (state: ExplanationState) => {
      if (!signal.aborted) setStep({ name: "result", rows, isCritical, demo, state });
    };
    show({ kind: "loading" });
    try {
      show({ kind: "ready", explanation: await requestExplanation(rows, demo, signal) });
    } catch (error) {
      show({ kind: "error", code: toErrorCode(error) });
    }
  }

  return (
    <div ref={container} className="space-y-5">
      {"demo" in step && step.demo && <DemoNotice />}

      {step.name === "upload" && (
        <UploadStep error={step.error} onFile={(file) => void read(file)} onDemo={() => void read(null)} />
      )}
      {step.name === "reading" && (
        <Loading onCancel={restart}>
          رپورٹ پڑھی جا رہی ہے… اس میں ایک منٹ یا اس سے زیادہ لگ سکتا ہے۔
        </Loading>
      )}
      {step.name === "review" && (
        <ReviewStep
          extraction={step.extraction}
          onCancel={restart}
          onConfirm={(rows, hasCriticalNotice) =>
            void explain(rows, hasCriticalNotice || rows.some((row) => row.markedCritical), step.demo)
          }
        />
      )}
      {step.name === "result" && (
        <ResultStep
          rows={step.rows}
          isCritical={step.isCritical}
          state={step.state}
          onRetry={() => void explain(step.rows, step.isCritical, step.demo)}
          onRestart={restart}
        />
      )}
    </div>
  );
}

function toErrorCode(error: unknown): ErrorCode {
  return error instanceof AppError ? error.code : "AI_FAILED";
}
