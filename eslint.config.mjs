import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const config = [
  ...nextVitals,
  ...nextTs,
  { ignores: [".next/**", "next-env.d.ts"] },
  // Report data must never reach a log.
  { files: ["src/**"], rules: { "no-console": "error" } },
];

export default config;
