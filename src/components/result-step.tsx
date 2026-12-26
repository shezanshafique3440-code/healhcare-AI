import { DISCLAIMER, ERROR_MESSAGES, type ErrorCode, STATUS_LABEL } from "@/lib/messages";
import type { ConfirmedRow, Explanation } from "@/lib/schemas";
import { calculateStatus, type Status } from "@/lib/status";
import { CriticalNotice, EmergencyNotice } from "./notices";
import { Button, ErrorBox, Loading } from "./ui";

export type ExplanationState =
  | { kind: "loading" }
  | { kind: "error"; code: ErrorCode }
  | { kind: "ready"; explanation: Explanation };

// NORMAL is not green on purpose: green would read as "you are fine".
const STATUS_STYLE: Record<Status, { icon: string; className: string }> = {
  LOW: { icon: "↓", className: "bg-blue-100 text-blue-950" },
  NORMAL: { icon: "=", className: "bg-stone-200 text-stone-900" },
  HIGH: { icon: "↑", className: "bg-orange-100 text-orange-950" },
  UNKNOWN: { icon: "?", className: "bg-violet-100 text-violet-950" },
};

type Props = {
  rows: ConfirmedRow[];
  isCritical: boolean;
  state: ExplanationState;
  onRetry: () => void;
  onRestart: () => void;
};

export function ResultStep({ rows, isCritical, state, onRetry, onRestart }: Props) {
  const explanation = state.kind === "ready" ? state.explanation : null;

  return (
    <div className="space-y-5">
      <h1 tabIndex={-1} className="text-2xl font-bold outline-none">آپ کی رپورٹ کی وضاحت</h1>

      {isCritical && <CriticalNotice />}
      <EmergencyNotice />

      {state.kind === "loading" && <Loading>آسان اردو میں وضاحت تیار ہو رہی ہے…</Loading>}
      {state.kind === "error" && (
        <ErrorBox>
          <p>{ERROR_MESSAGES[state.code]}</p>
          <Button variant="secondary" className="my-2" onClick={onRetry}>دوبارہ کوشش کریں</Button>
        </ErrorBox>
      )}

      <p className="text-sm text-stone-700">
        ہر نتیجے کا موازنہ صرف آپ کی رپورٹ پر چھپی حد سے کیا گیا ہے۔ حد کے اندر ہونے سے یہ طے نہیں ہوتا کہ صحت
        کا کوئی مسئلہ موجود نہیں۔
      </p>

      <ul className="space-y-3">
        {rows.map((row, id) => {
          const status = calculateStatus(row);
          const style = STATUS_STYLE[status];
          const text = explanation?.tests.find((test) => test.id === id);
          return (
            <li key={id} className="rounded-xl border border-stone-300 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 dir="ltr" className="font-latin text-lg font-bold wrap-anywhere">{row.testName}</h2>
                <div className="flex flex-wrap gap-2">
                  {row.markedCritical && (
                    <span dir="ltr" className="rounded-full bg-red-800 px-3 font-latin text-sm font-bold text-white">
                      CRITICAL
                    </span>
                  )}
                  <span className={`rounded-full px-3 text-sm font-bold ${style.className}`}>
                    <span aria-hidden className="font-latin">{style.icon}</span> {STATUS_LABEL[status]}{" "}
                    <span className="font-latin text-xs">({status})</span>
                  </span>
                </div>
              </div>
              <dl className="flex flex-wrap gap-x-6">
                <div className="flex gap-2">
                  <dt className="text-stone-600">نتیجہ:</dt>
                  <dd dir="ltr" className="font-latin font-bold">{row.value ?? "—"} {row.unit}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="text-stone-600">رپورٹ کی حد:</dt>
                  <dd dir="ltr" className="font-latin">{formatRange(row)}</dd>
                </div>
              </dl>
              {text && (
                <div className="mt-2 space-y-1 border-t border-stone-200 pt-2">
                  <p><strong>یہ کیا ناپتا ہے؟</strong> {text.measures}</p>
                  <p><strong>اس کا عمومی مطلب:</strong> {text.statusMeaning}</p>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {explanation && (
        <section className="rounded-xl border border-teal-700 bg-teal-50 p-4">
          <h2 className="text-lg font-bold">ڈاکٹر سے پوچھنے کے لیے 3 سوال</h2>
          <ol className="list-decimal space-y-1 ps-6">
            {explanation.questions.map((question, index) => <li key={index}>{question}</li>)}
          </ol>
        </section>
      )}

      <p className="rounded-xl bg-amber-100 px-4 py-2 text-center font-bold text-amber-950">{DISCLAIMER}</p>

      <Button variant="secondary" className="w-full" onClick={onRestart}>نئی رپورٹ دیکھیں</Button>
    </div>
  );
}

function formatRange({ refLow, refHigh }: ConfirmedRow): string {
  if (refLow !== null && refHigh !== null) return `${refLow} – ${refHigh}`;
  if (refLow !== null) return `≥ ${refLow}`;
  if (refHigh !== null) return `≤ ${refHigh}`;
  return "—";
}
