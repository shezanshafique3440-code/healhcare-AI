"use client";

import { type ChangeEvent, useRef, useState } from "react";
import { detectMediaType, MAX_FILE_BYTES } from "@/lib/file-type";
import { ERROR_MESSAGES, type ErrorCode } from "@/lib/messages";
import { Button, ErrorBox } from "./ui";

type Props = {
  error: ErrorCode | null;
  onFile: (file: File) => void;
  onDemo: () => void;
};

export function UploadStep({ error, onFile, onDemo }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [fileError, setFileError] = useState<ErrorCode | null>(null);
  const shownError = fileError ?? error;

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // lets the same file be chosen again
    if (!file) return;
    const problem = await checkFile(file);
    setFileError(problem);
    if (!problem) onFile(file);
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 tabIndex={-1} className="text-2xl font-bold outline-none">اپنی CBC رپورٹ آسان اردو میں سمجھیں</h1>
        <p className="text-stone-700">
          رپورٹ کی تصویر یا PDF دیں، پڑھے گئے اعداد خود چیک کریں، پھر آسان وضاحت اور ڈاکٹر سے پوچھنے کے سوال
          دیکھیں۔
        </p>
      </div>

      {shownError && <ErrorBox>{ERROR_MESSAGES[shownError]}</ErrorBox>}

      <div className="space-y-3 rounded-2xl border-2 border-dashed border-teal-700 bg-white p-5 text-center">
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,application/pdf"
          onChange={handleChange}
          className="hidden"
          aria-label="CBC رپورٹ کی فائل"
        />
        <Button className="w-full text-lg" onClick={() => input.current?.click()}>
          رپورٹ منتخب کریں
        </Button>
        <p className="text-sm text-stone-600">JPG، PNG یا PDF، زیادہ سے زیادہ 10 MB، صرف CBC رپورٹ</p>
      </div>

      <Button variant="secondary" className="w-full" onClick={onDemo}>
        فرضی رپورٹ کے ساتھ ڈیمو دیکھیں
      </Button>

      <div className="rounded-xl bg-stone-100 px-4 py-2 text-sm text-stone-700">
        <strong>آپ کی رازداری:</strong> یہ ایپ آپ کی فائل یا نتائج محفوظ نہیں کرتی۔ البتہ رپورٹ پڑھنے کے لیے
        فائل ایک بیرونی AI سروس کو بھیجی جاتی ہے، جو اپنے اصولوں کے مطابق اسے کچھ عرصہ رکھ سکتی ہے، اور مفت
        AI سروس کی صورت میں لوگ بھی اسے پڑھ سکتے ہیں۔ فائل دینے سے پہلے نام، فون اور شناختی نمبر ضرور چھپا دیں۔
      </div>
    </div>
  );
}

async function checkFile(file: File): Promise<ErrorCode | null> {
  if (file.size === 0) return "NO_FILE";
  if (file.size > MAX_FILE_BYTES) return "TOO_LARGE";
  try {
    const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    return detectMediaType(head) ? null : "BAD_TYPE";
  } catch {
    return "NO_FILE";
  }
}
