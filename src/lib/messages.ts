import type { Status } from "./status";

export const DISCLAIMER = "یہ تشخیص نہیں ہے، اپنے ڈاکٹر سے ضرور مشورہ کریں";

export const STATUS_LABEL: Record<Status, string> = {
  LOW: "کم",
  NORMAL: "نارمل حد میں",
  HIGH: "زیادہ",
  UNKNOWN: "معلوم نہیں",
};

export const ERROR_MESSAGES = {
  NO_FILE: "کوئی فائل نہیں ملی۔ براہِ کرم رپورٹ کی تصویر یا PDF منتخب کریں۔",
  TOO_LARGE: "فائل بہت بڑی ہے۔ زیادہ سے زیادہ حد 10 MB ہے۔",
  BAD_TYPE: "صرف JPG، PNG یا PDF فائل قبول کی جاتی ہے۔",
  NOT_CONFIGURED: "رپورٹ پڑھنے کی سروس ابھی فعال نہیں ہے۔ آپ ڈیمو دیکھ سکتے ہیں۔",
  NOT_CBC: "یہ CBC رپورٹ معلوم نہیں ہوتی۔ فی الحال صرف CBC رپورٹ سمجھائی جا سکتی ہے۔",
  UNREADABLE: "رپورٹ پڑھی نہیں جا سکی۔ اچھی روشنی میں سیدھی اور صاف تصویر لے کر دوبارہ کوشش کریں۔",
  BAD_REQUEST: "معلومات درست نہیں ہیں۔ براہِ کرم جدول دوبارہ دیکھیں۔",
  BUSY: "سروس اس وقت مصروف ہے۔ تھوڑی دیر بعد دوبارہ کوشش کریں۔",
  BAD_EXPLANATION: "وضاحت تیار نہیں ہو سکی۔ براہِ کرم دوبارہ کوشش کریں۔",
  AI_FAILED: "سروس سے جواب نہیں ملا۔ براہِ کرم دوبارہ کوشش کریں۔",
  NETWORK: "رابطہ نہیں ہو سکا۔ اپنا انٹرنیٹ دیکھ کر دوبارہ کوشش کریں۔",
} as const;

export type ErrorCode = keyof typeof ERROR_MESSAGES;

export function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === "string" && Object.hasOwn(ERROR_MESSAGES, value);
}
