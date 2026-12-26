import { describe, expect, it } from "vitest";
import { detectMediaType } from "@/lib/file-type";
import { parseNumberInput } from "@/lib/number-input";
import { isUnsafeText } from "@/lib/safety";

describe("parseNumberInput", () => {
  it.each([
    ["", null], ["  ", null], ["0", 0], [" 12.5 ", 12.5], [".5", 0.5],
    ["4,500", 4500], ["150,000", 150000], ["1,50,000", 150000],
    ["۱۲٫۵", 12.5], ["١٢", 12], ["۴٬۵۰۰", 4500],
  ])("reads %j as %s", (text, value) => {
    expect(parseNumberInput(text)).toEqual({ ok: true, value });
  });

  it.each(["abc", "4,5", "-3", "<0.1", "1.2.3", "1e5", "12 g", "12-15", "Infinity"])("rejects %j", (text) => {
    expect(parseNumberInput(text)).toEqual({ ok: false });
  });
});

describe("detectMediaType", () => {
  it("goes by content", () => {
    expect(detectMediaType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(detectMediaType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
    expect(detectMediaType(new TextEncoder().encode("%PDF-1.7"))).toBe("application/pdf");
    expect(detectMediaType(new TextEncoder().encode("<html>"))).toBeNull();
    expect(detectMediaType(new Uint8Array())).toBeNull();
  });
});

describe("isUnsafeText", () => {
  it.each([
    "آپ بالکل ٹھیک ہیں۔",
    "آپ صحت مند ہیں",
    "فکر کی کوئی بات نہیں",
    "آپ کو خون کی کمی ہے",
    "روزانہ 500 mg لیں",
    "دن میں ۲ گولیاں",
    "یہ دوا شروع کریں",
  ])("blocks %j", (text) => expect(isUnsafeText(text)).toBe(true));

  it.each([
    "ہیموگلوبن کی اکائی g/dL ہے، مثلاً 90 mg/dL",
    "کیا میری کوئی دوا اس نتیجے پر اثر ڈال سکتی ہے؟",
    "یہ نتیجہ رپورٹ پر چھپی حد کے اندر ہے۔",
    "اس کی کئی وجوہات ہو سکتی ہیں",
  ])("allows %j", (text) => expect(isUnsafeText(text)).toBe(false));
});
