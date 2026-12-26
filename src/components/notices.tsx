export function CriticalNotice() {
  return (
    <div role="alert" className="rounded-xl bg-red-800 px-4 py-3 text-white">
      <p className="text-lg font-bold">فوری توجہ: رپورٹ میں ایک یا زیادہ نتائج Critical نشان زد ہیں</p>
      <p>
        براہِ کرم انتظار نہ کریں، جلد از جلد اپنے ڈاکٹر یا لیب سے رابطہ کریں اور انہیں یہ رپورٹ دکھائیں۔
      </p>
    </div>
  );
}

export function EmergencyNotice() {
  return (
    <div role="note" className="rounded-xl border-2 border-red-700 bg-red-50 px-4 py-3 text-red-950">
      <p className="font-bold">شدید علامات ہوں تو فوراً ایمرجنسی جائیں</p>
      <p>
        مثلاً سانس لینے میں دشواری، سینے میں درد، بے ہوشی، شدید کمزوری یا ایسا خون بہنا جو رک نہ رہا ہو۔ اس
        صورت میں اس ایپ یا رپورٹ کی وضاحت کا انتظار نہ کریں۔
      </p>
    </div>
  );
}

export function DemoNotice() {
  return (
    <div role="note" className="rounded-xl border border-sky-300 bg-sky-50 px-4 py-2 text-sky-950">
      <strong>ڈیمو:</strong> یہ فرضی اعداد ہیں، کسی مریض کی اصل رپورٹ نہیں۔
    </div>
  );
}
