export const MAX_FILE_BYTES = 10 * 1024 * 1024;

export type ReportMediaType = "image/jpeg" | "image/png" | "application/pdf";

/** Decides by content, because names and browser-supplied types can be wrong. */
export function detectMediaType(bytes: Uint8Array): ReportMediaType | null {
  const startsWith = (...signature: number[]) => signature.every((b, i) => bytes[i] === b);
  if (startsWith(0xff, 0xd8, 0xff)) return "image/jpeg";
  if (startsWith(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (startsWith(0x25, 0x50, 0x44, 0x46, 0x2d)) return "application/pdf";
  return null;
}
