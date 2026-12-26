# Report Samjho (رپورٹ سمجھو)

Explains a CBC lab report in simple Urdu. MVP: CBC reports only, no database, no login.

> یہ تشخیص نہیں ہے، اپنے ڈاکٹر سے ضرور مشورہ کریں

## Run it

Needs Node.js 20.9 or newer.

```bash
npm install
cp .env.example .env.local   # then set GEMINI_API_KEY (free) or ANTHROPIC_API_KEY
npm run dev                  # http://localhost:3000
```

Without a key, the demo button still works, using invented numbers. A real upload without a key shows an error; it never falls back to demo data.

| Command | Does |
| --- | --- |
| `npm test` | Unit and API tests (no key or network needed) |
| `npm run check-ai` | Sends the invented report in `samples/` to the real AI service and prints any error in full (uses `.env.local`) |
| `npm run build` | Production build |
| `npm run lint`, `npm run typecheck` | Static checks |

## How it works

1. **Upload**: JPG, PNG or PDF up to 10 MB. Type is checked by content, in the browser and on the server. The browser shrinks photos first, which also drops metadata such as location.
2. **Read** (`/api/extract`): the AI transcribes the rows. Anything unreadable is `null`. The answer is validated with Zod.
3. **Confirm**: the user corrects the table and must tick a box. Any later edit clears the tick.
4. **Status** (`src/lib/status.ts`): plain TypeScript, using only the range printed on the report.
5. **Explain** (`/api/explain`): the server recomputes the statuses and asks the AI for the Urdu text and 3 questions.

Status rules: both limits count as inside. No range, no value or a reversed range gives `UNKNOWN`. If only one limit is known, a value beyond it is `LOW` or `HIGH`; any other value is `UNKNOWN`, never `NORMAL`.

Besides the requested fields, extraction returns `markedCritical` (per row), `hasCriticalNotice` and `isCbcReport`. The first two drive the "contact your doctor or lab" message. They reflect only what the report prints; the app does not judge severity itself.

## Safety and its limits

- The disclaimer is on every screen, and emergency advice is on every result. Neither depends on the AI.
- The prompt forbids diagnosis, medicine advice and reassurance. `src/lib/safety.ts` also blocks obvious violations, but a pattern list cannot catch everything. **Have a doctor and a fluent Urdu reader review real outputs before public use.**
- The AI can misread a report, including a critical mark. The confirm step exists for that reason.

## AI services

| `AI_PROVIDER` | Key | Cost | Use for |
| --- | --- | --- | --- |
| `gemini` | [Google AI Studio](https://aistudio.google.com/apikey) | Free tier, with rate limits | Testing with invented or fully anonymous reports |
| `anthropic` (default if unset) | [Claude Console](https://platform.claude.com) | Paid | Real reports, after the checks below |

If Gemini is overloaded, over its limit or takes more than 60 seconds, the app tries `gemini-flash-lite-latest` once. It is lighter and may misread more, so check the values carefully.

**Do not use the free Gemini tier for real patients.** Google's [terms](https://ai.google.dev/gemini-api/terms) for unpaid use have said that people may read what you send and that you must not send sensitive or personal information. They have also barred using the service in clinical practice or to give medical advice, and required users to be 18 or older. Read the current terms before any public launch, on a paid plan too.

## Privacy

- The app does not store or log files, values or AI answers. Responses are `no-store`, SDK logging is off, and lint forbids `console` in `src/`.
- **The file does go to the AI provider**, which has its own retention rules. The default model, `claude-opus-5-6`, requires 30-day retention by Anthropic. For Gemini, see the warning above. The upload screen tells users this in general terms. With a zero-retention agreement, set `ANTHROPIC_MODEL=claude-opus-5-5`.
- The API key is read only on the server, from `.env.local`, which git ignores.

## Swap the AI service

1. Implement `AiProvider` (`src/lib/ai/types.ts`) in a new file. It has two methods, and both return raw JSON that the routes validate.
2. Add a case in `src/lib/ai/index.ts`.
3. Set `AI_PROVIDER` in `.env.local`.

`src/lib/ai/prompts.ts` can be reused.

## Before deploying

- There is no login and no rate limit, so anyone with the URL can spend your API credit. Add a limit at your host and a spending cap on the key.
- Some hosts cap uploads below 10 MB (Vercel Functions: 4.5 MB). Photos are shrunk and normally fit, but a large PDF may not.
- Reading a report can take over a minute. The routes allow 180 seconds; check that your host does too.
