export type ParsedNumber = { ok: true; value: number | null } | { ok: false };

const PLAIN = /^(\d+(\.\d+)?|\.\d+)$/;
// 4,500 and 150,000 as well as South Asian grouping such as 1,50,000.
const GROUPED = /^\d{1,3}(,\d{2,3})*,\d{3}(\.\d+)?$/;

/** Parses what a person types. Blank means "unknown"; anything ambiguous is rejected. */
export function parseNumberInput(text: string): ParsedNumber {
  const ascii = text
    .trim()
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/٫/g, ".")
    .replace(/[٬،]/g, ",");

  if (ascii === "") return { ok: true, value: null };
  if (PLAIN.test(ascii)) return { ok: true, value: Number(ascii) };
  if (GROUPED.test(ascii)) return { ok: true, value: Number(ascii.replaceAll(",", "")) };
  return { ok: false };
}
