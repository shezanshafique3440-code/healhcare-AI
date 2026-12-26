import base from "./vitest.config.mts";

const config = { ...base, test: { ...base.test, include: ["scripts/check-ai.ts"], reporters: ["dot"] } };

export default config;
