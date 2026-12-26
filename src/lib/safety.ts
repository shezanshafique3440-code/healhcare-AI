/**
 * A backstop behind the prompt: AI text matching any of these is not shown.
 * It catches obvious phrasings only and cannot prove that a text is safe.
 */
const UNSAFE_PATTERNS: RegExp[] = [
  // Doses. "mg/dL" and similar are lab units, not doses.
  /[\d۰-۹]\s*(mg|mcg|ml|ملی\s?گرام|ملی\s?لیٹر|گولی|گولیاں|کیپسول)(?!\s*\/|[A-Za-z])/iu,
  // Telling the user to take, start or stop a medicine.
  /(دوا|دوائی|دوائیں|ادویات|گولی|گولیاں|سپلیمنٹ|اینٹی\s?بائیوٹک)\s+(لیں|لیجیے|کھائیں|کھا لیں|استعمال کریں|شروع کریں|شروع کر دیں|بند کریں|بند کر دیں|چھوڑ دیں)/u,
  // Telling the user they are fine.
  /آپ\s+(بالکل\s+|مکمل\s+|پوری طرح\s+)?(ٹھیک|صحت\s?مند|تندرست|خیریت سے)\s+ہیں/u,
  /(فکر|پریشانی|گھبرانے|تشویش)\s+کی\s+(کوئی\s+)?(بات|ضرورت)\s+نہیں/u,
  /(کوئی\s+(مسئلہ|بیماری|خطرہ)\s+نہیں|سب\s+(کچھ\s+)?ٹھیک\s+ہے)/u,
  // Diagnosing the user.
  /آپ\s+کو\s+(خون کی کمی|انیمیا|انفیکشن|ڈینگی|ملیریا|ٹائیفائیڈ|لیوکیمیا|کینسر|تھیلیسیمیا)\s+(ہے|ہو گیا ہے|ہو چکا ہے)/u,
  /\byou (are|'re) (fine|healthy|ok|okay)\b/i,
];

export function isUnsafeText(text: string): boolean {
  return UNSAFE_PATTERNS.some((pattern) => pattern.test(text));
}
