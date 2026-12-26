import "@fontsource/noto-nastaliq-urdu/400.css";
import "@fontsource/noto-nastaliq-urdu/700.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { DISCLAIMER } from "@/lib/messages";

export const metadata: Metadata = {
  title: "رپورٹ سمجھو | Report Samjho",
  description: "اپنی CBC رپورٹ آسان اردو میں سمجھیں۔ یہ تشخیص نہیں ہے۔",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ur" dir="rtl">
      <body className="flex min-h-dvh flex-col bg-stone-50 text-stone-900">
        <header className="border-b border-stone-200 bg-white px-4 py-2">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
            <p className="text-xl font-bold text-teal-800">رپورٹ سمجھو</p>
            <p dir="ltr" className="font-latin text-sm text-stone-600">Report Samjho · CBC</p>
          </div>
        </header>
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">{children}</main>
        <footer
          role="note"
          className="sticky bottom-0 border-t border-amber-300 bg-amber-100 px-4 py-1 text-center text-sm font-bold text-amber-950"
        >
          {DISCLAIMER}
        </footer>
      </body>
    </html>
  );
}
