"use client";

import { useState } from "react";
import { parseNumberInput } from "@/lib/number-input";
import { type ConfirmedRow, confirmedRowSchema, type Extraction, type LabRow, MAX_ROWS } from "@/lib/schemas";
import { CriticalNotice } from "./notices";
import { Button, ErrorBox } from "./ui";

type TextField = "testName" | "value" | "unit" | "refLow" | "refHigh";
type DraftRow = Record<TextField, string> & { key: number; markedCritical: boolean };

const COLUMNS: { field: TextField; label: string; numeric: boolean; maxLength: number }[] = [
  { field: "testName", label: "ٹیسٹ کا نام", numeric: false, maxLength: 100 },
  { field: "value", label: "نتیجہ", numeric: true, maxLength: 20 },
  { field: "unit", label: "یونٹ", numeric: false, maxLength: 40 },
  { field: "refLow", label: "کم از کم حد", numeric: true, maxLength: 20 },
  { field: "refHigh", label: "زیادہ سے زیادہ حد", numeric: true, maxLength: 20 },
];

type Props = {
  extraction: Extraction;
  onConfirm: (rows: ConfirmedRow[], hasCriticalNotice: boolean) => void;
  onCancel: () => void;
};

export function ReviewStep({ extraction, onConfirm, onCancel }: Props) {
  const [rows, setRows] = useState<DraftRow[]>(() => extraction.tests.map(toDraft));
  const [nextKey, setNextKey] = useState(extraction.tests.length);
  const [hasCriticalNotice, setHasCriticalNotice] = useState(extraction.hasCriticalNotice);
  const [checked, setChecked] = useState(false);

  const confirmed = rows.map(toConfirmed);
  const ready = rows.length > 0 && confirmed.every((row) => row !== null);

  // Any change after ticking the box means the values must be checked again.
  function changeRows(next: DraftRow[]) {
    setRows(next);
    setChecked(false);
  }

  function editRow(key: number, change: Partial<DraftRow>) {
    changeRows(rows.map((row) => (row.key === key ? { ...row, ...change } : row)));
  }

  function addRow() {
    changeRows([
      ...rows,
      { key: nextKey, testName: "", value: "", unit: "", refLow: "", refHigh: "", markedCritical: false },
    ]);
    setNextKey(nextKey + 1);
  }

  function submit() {
    const valid = confirmed.filter((row) => row !== null);
    if (checked && ready && valid.length === rows.length) onConfirm(valid, hasCriticalNotice);
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 tabIndex={-1} className="text-2xl font-bold outline-none">اعداد اپنی رپورٹ سے ملائیں</h1>
        <p className="text-stone-700">
          پڑھنے میں غلطی ہو سکتی ہے۔ ہر عدد اور حد کو اصل رپورٹ سے ملائیں اور غلطی ہو تو درست کریں۔ پیلے خانے
          پڑھے نہیں جا سکے؛ رپورٹ پر بھی نہ ہوں تو خالی چھوڑ دیں، اندازے سے نہ بھریں۔
        </p>
      </div>

      {(hasCriticalNotice || rows.some((row) => row.markedCritical)) && <CriticalNotice />}

      <table className="block w-full md:table md:bg-white">
        <thead className="hidden md:table-header-group">
          <tr className="border-b border-stone-300 text-sm">
            {COLUMNS.map(({ field, label }) => (
              <th key={field} scope="col" className="px-1 text-start">{label}</th>
            ))}
            <th scope="col" className="px-1 text-start">Critical</th>
            <th scope="col"><span className="sr-only">حذف</span></th>
          </tr>
        </thead>
        <tbody className="block space-y-4 md:table-row-group">
          {rows.map((row, index) => (
            <tr
              key={row.key}
              className="grid grid-cols-2 gap-x-3 gap-y-1 rounded-xl border border-stone-300 bg-white p-3 md:table-row md:border-0 md:border-b"
            >
              {COLUMNS.map((column) => (
                <td key={column.field} className={`md:p-1 ${column.field === "testName" ? "col-span-2 md:w-1/4" : ""}`}>
                  <CellInput
                    column={column}
                    rowNumber={index + 1}
                    text={row[column.field]}
                    onChange={(text) => editRow(row.key, { [column.field]: text })}
                  />
                </td>
              ))}
              <td className="flex items-center md:table-cell md:p-1">
                <label className="flex min-h-11 items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="size-5"
                    checked={row.markedCritical}
                    onChange={(event) => editRow(row.key, { markedCritical: event.target.checked })}
                    aria-label={`قطار ${index + 1}: رپورٹ پر Critical لکھا ہے`}
                  />
                  <span className="md:hidden">رپورٹ پر Critical</span>
                </label>
              </td>
              <td className="text-end md:p-1">
                <button
                  type="button"
                  className="min-h-11 cursor-pointer px-2 text-sm text-red-800 underline"
                  onClick={() => changeRows(rows.filter((other) => other.key !== row.key))}
                  aria-label={`قطار ${index + 1} حذف کریں`}
                >
                  حذف کریں
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <Button variant="secondary" onClick={addRow} disabled={rows.length >= MAX_ROWS}>
        نئی قطار شامل کریں
      </Button>

      <label className="flex items-start gap-3">
        <input
          type="checkbox"
          className="mt-3 size-5 shrink-0"
          checked={hasCriticalNotice}
          onChange={(event) => {
            setHasCriticalNotice(event.target.checked);
            setChecked(false);
          }}
        />
        <span>رپورٹ پر کسی اور جگہ Critical یا Panic لکھا ہے</span>
      </label>

      {!ready && (
        <ErrorBox>
          {rows.length === 0
            ? "کم از کم ایک ٹیسٹ درج کریں۔"
            : "سرخ خانے درست کریں: ہر قطار میں ٹیسٹ کا نام ضروری ہے، اور نتیجہ اور حدیں صرف عدد ہوں۔"}
        </ErrorBox>
      )}

      <label className="flex items-start gap-3 rounded-xl border border-teal-700 bg-teal-50 px-4 py-2 font-bold">
        <input
          type="checkbox"
          className="mt-3 size-5 shrink-0"
          checked={checked}
          disabled={!ready}
          onChange={(event) => setChecked(event.target.checked)}
        />
        <span>میں نے تمام اعداد اپنی اصل رپورٹ سے ملا لیے ہیں</span>
      </label>

      <div className="grid gap-3 sm:grid-cols-2">
        <Button onClick={submit} disabled={!checked || !ready}>تصدیق کریں اور وضاحت دیکھیں</Button>
        <Button variant="secondary" onClick={onCancel}>دوسری رپورٹ منتخب کریں</Button>
      </div>
    </div>
  );
}

function CellInput({
  column: { field, label, numeric, maxLength },
  rowNumber,
  text,
  onChange,
}: {
  column: (typeof COLUMNS)[number];
  rowNumber: number;
  text: string;
  onChange: (text: string) => void;
}) {
  const invalid = numeric ? !parseNumberInput(text).ok : field === "testName" && text.trim() === "";
  const colour = invalid
    ? "border-red-700 bg-red-50"
    : text.trim() === ""
      ? "border-amber-500 bg-amber-50"
      : "border-stone-300 bg-white";

  return (
    <label className="block">
      <span className="text-sm text-stone-600 md:hidden">{label}</span>
      <input
        dir="ltr"
        type="text"
        inputMode={numeric ? "decimal" : "text"}
        autoComplete="off"
        maxLength={maxLength}
        value={text}
        placeholder="—"
        aria-label={`قطار ${rowNumber}: ${label}`}
        aria-invalid={invalid}
        onChange={(event) => onChange(event.target.value)}
        className={`min-h-11 w-full min-w-0 rounded-lg border px-2 font-latin text-base ${colour}`}
      />
    </label>
  );
}

function toDraft(row: LabRow, key: number): DraftRow {
  return {
    key,
    testName: row.testName ?? "",
    value: row.value?.toString() ?? "",
    unit: row.unit ?? "",
    refLow: row.refLow?.toString() ?? "",
    refHigh: row.refHigh?.toString() ?? "",
    markedCritical: row.markedCritical,
  };
}

function toConfirmed(row: DraftRow): ConfirmedRow | null {
  const value = parseNumberInput(row.value);
  const refLow = parseNumberInput(row.refLow);
  const refHigh = parseNumberInput(row.refHigh);
  if (!value.ok || !refLow.ok || !refHigh.ok) return null;
  const result = confirmedRowSchema.safeParse({
    testName: row.testName,
    value: value.value,
    unit: row.unit.trim() || null,
    refLow: refLow.value,
    refHigh: refHigh.value,
    markedCritical: row.markedCritical,
  });
  return result.success ? result.data : null;
}
