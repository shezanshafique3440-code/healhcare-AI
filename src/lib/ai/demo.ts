import type { Explanation, Extraction } from "@/lib/schemas";
import type { Status } from "@/lib/status";
import type { AiProvider, RowToExplain } from "./types";

/** Invented numbers. They do not belong to any person. */
const DEMO_REPORT: Extraction = {
  isCbcReport: true,
  hasCriticalNotice: false,
  tests: [
    { testName: "Hemoglobin", value: 10.2, unit: "g/dL", refLow: 12, refHigh: 15.5, markedCritical: false },
    { testName: "RBC Count", value: 4.1, unit: "x10^6/uL", refLow: 3.8, refHigh: 5.1, markedCritical: false },
    { testName: "Hematocrit (PCV)", value: 37, unit: "%", refLow: 36, refHigh: 46, markedCritical: false },
    { testName: "MCV", value: 72, unit: "fL", refLow: 80, refHigh: 100, markedCritical: false },
    { testName: "WBC Count", value: 12.8, unit: "x10^3/uL", refLow: 4, refHigh: 11, markedCritical: false },
    { testName: "Neutrophils", value: null, unit: "%", refLow: 40, refHigh: 75, markedCritical: false },
    { testName: "RDW", value: 15.1, unit: "%", refLow: null, refHigh: null, markedCritical: false },
    { testName: "Platelets", value: 18, unit: "x10^3/uL", refLow: 150, refHigh: 400, markedCritical: true },
  ],
};

const MEASURES: [RegExp, string][] = [
  [/h(a)?emoglobin|^hb$|^hgb$/i, "ہیموگلوبن خون کے سرخ خلیوں میں موجود وہ مادہ ہے جو پھیپھڑوں سے آکسیجن لے کر پورے جسم تک پہنچاتا ہے۔"],
  [/rbc|red blood/i, "یہ ٹیسٹ خون میں سرخ خلیوں کی تعداد بتاتا ہے۔ یہی خلیے جسم میں آکسیجن پہنچاتے ہیں۔"],
  [/h(a)?ematocrit|pcv|^hct$/i, "یہ ٹیسٹ بتاتا ہے کہ خون کا کتنا حصہ سرخ خلیوں پر مشتمل ہے۔"],
  [/mcv/i, "یہ ٹیسٹ خون کے سرخ خلیوں کا اوسط سائز بتاتا ہے۔"],
  [/wbc|tlc|white blood|leu[ck]ocyte/i, "یہ ٹیسٹ خون میں سفید خلیوں کی تعداد بتاتا ہے۔ سفید خلیے جسم کے دفاعی نظام کا حصہ ہیں۔"],
  [/neutrophil/i, "نیوٹروفل سفید خلیوں کی ایک قسم ہے جو جراثیم کے خلاف جسم کے دفاع میں حصہ لیتی ہے۔"],
  [/rdw/i, "یہ ٹیسٹ بتاتا ہے کہ خون کے سرخ خلیوں کے سائز میں آپس میں کتنا فرق ہے۔"],
  [/platelet|plt/i, "پلیٹلیٹس خون کے وہ چھوٹے ذرات ہیں جو چوٹ لگنے پر خون روکنے میں مدد دیتے ہیں۔"],
];

const STATUS_MEANING: Record<Status, string> = {
  LOW: "یہ نتیجہ رپورٹ پر چھپی حد سے کم ہے۔ اس کی کئی وجوہات ہو سکتی ہیں، اور اصل وجہ صرف ڈاکٹر معائنے کے بعد بتا سکتے ہیں۔",
  HIGH: "یہ نتیجہ رپورٹ پر چھپی حد سے زیادہ ہے۔ اس کی کئی وجوہات ہو سکتی ہیں، اور اصل وجہ صرف ڈاکٹر معائنے کے بعد بتا سکتے ہیں۔",
  NORMAL: "یہ نتیجہ رپورٹ پر چھپی حد کے اندر ہے۔ صرف ایک نتیجے سے پوری صحت کا اندازہ نہیں ہوتا، اس لیے ڈاکٹر پوری رپورٹ کو ملا کر دیکھتے ہیں۔",
  UNKNOWN: "نتیجہ یا اس کی مکمل حد دستیاب نہیں، اس لیے اس کے بارے میں کچھ نہیں کہا جا سکتا۔ لیب یا ڈاکٹر سے پوچھ لیں۔",
};

export class DemoProvider implements AiProvider {
  async extractReport(): Promise<Extraction> {
    return structuredClone(DEMO_REPORT);
  }

  async explainResults(rows: RowToExplain[]): Promise<Explanation> {
    return {
      tests: rows.map(({ id, testName, status }) => ({
        id,
        measures:
          MEASURES.find(([pattern]) => pattern.test(testName))?.[1] ??
          "ڈیمو میں اس ٹیسٹ کی وضاحت موجود نہیں ہے۔",
        statusMeaning: STATUS_MEANING[status],
      })),
      questions: [
        "جو نتائج رپورٹ کی حد سے باہر ہیں، میرے معاملے میں ان کی کیا وجہ ہو سکتی ہے؟",
        "کیا مجھے یہ ٹیسٹ دوبارہ یا کوئی اور ٹیسٹ کروانا چاہیے، اور کب؟",
        "مجھے کن علامات پر نظر رکھنی چاہیے اور کس صورت میں فوراً آپ سے رابطہ کرنا چاہیے؟",
      ],
    };
  }
}
