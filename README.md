# Sleep Agent

A structured AI sleep coach for students (ages 14-18). Diagnoses sleep
patterns from a profile + daily logs, explains the physiological mechanism,
and outputs school-compatible actions.

## Architecture

```
┌──────────────┐    ┌────────────────────┐    ┌────────────────────┐
│  Onboarding  │───▶│ Deterministic core │    │ Anthropic Claude   │
│  + Daily log │    │  - issue detector  │───▶│  (tool-forced JSON)│
└──────────────┘    │  - 3 scores        │    │                    │
                    └────────────────────┘    └────────┬───────────┘
                              │                        │
                              ▼                        ▼
                    ┌────────────────────────────────────────┐
                    │  Dashboard: scores, ranked issues,     │
                    │  generated plan, evidence trail        │
                    └────────────────────────────────────────┘
```

The deterministic layer runs first (no LLM). It rules out sleep deprivation,
social jet lag, late caffeine, long-nap inertia, evening screens, slow sleep
onset, and self-reported low quality. Each detection carries the physiological
mechanism and a citation.

The LLM layer is given that pre-computed analysis as context. It is not
allowed to invent claims — its system prompt restricts it to a packed science
reference and forces the output via a tool definition.

## Stack

- Next.js 15 (App Router) + React 19 + TypeScript
- Tailwind for styling
- `@anthropic-ai/sdk` with prompt caching on the system block
- File-based JSON store at `data/store.json` (no DB needed for MVP)
- Claude `claude-sonnet-4-6` by default, configurable via `ANTHROPIC_MODEL`

## Run it

```bash
cd sleep-agent
cp .env.local.example .env.local         # then put your real key in
npm install
npm run dev                              # http://localhost:3000
```

Smoke-test the agent without the UI:

```bash
npm run test:agent
```

Run the Telegram bot locally (polling mode, requires laptop on):

```bash
npm run bot
```

## Deploy to Vercel (24/7, free tier)

The bot can run as a webhook on Vercel so it works without your laptop.

1. Push the repo to GitHub.
2. On [vercel.com](https://vercel.com) → Add New → Project → import the repo.
3. Storage tab → Create Database → **Upstash Redis** (or "Marketplace KV"). Connect it. Vercel injects `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
4. Settings → Environment Variables → add:
   - `ANTHROPIC_API_KEY`
   - `ANTHROPIC_MODEL=claude-sonnet-4-6`
   - `TELEGRAM_BOT_TOKEN`
   - `TELEGRAM_WEBHOOK_SECRET` (generate a random string, used to filter spam callers)
5. Deploy. Note your URL, e.g. `https://sleep-agent.vercel.app`.
6. Tell Telegram to use this URL (one curl):
   ```bash
   curl -X POST "https://api.telegram.org/bot<TOKEN>/setWebhook" \
        -d "url=https://<your-vercel-url>/api/telegram-webhook?secret=<SECRET>"
   ```
7. Send a message to the bot from your phone. The bot now answers 24/7 even with your laptop closed.

To switch back to local polling for development: `curl https://api.telegram.org/bot<TOKEN>/deleteWebhook` then `npm run bot`.

## File map

- `lib/types.ts` — zod schemas for Profile, DailyLog, structured answers.
- `lib/analysis.ts` — deterministic issue detector. No LLM.
- `lib/scoring.ts` — Sleep Quality, Recovery, Consistency (0-100 each).
- `lib/science.ts` — packed evidence base, the only source of claims.
- `lib/prompts.ts` — system prompt + per-request context builder + tool defs.
- `lib/anthropic.ts` — the two LLM calls: `structuredAnswer`, `recommendPlan`.
- `app/api/*` — chat, analyze, log, profile routes.
- `app/onboarding`, `app/dashboard`, `app/chat`, `app/log` — UI.
- `scripts/test-agent.ts` — CLI sanity check.

## What it deliberately does NOT do

- It does not invent precise individual numbers ("nap 28 min"). Cycle length
  varies 70-120 min and DLMO shifts with development.
- It does not pretend to be a medical device. Persistent insomnia, snoring
  with apnea, or daytime sleep attacks are flagged for a clinician.
- It does not use generic adult advice ("just go to bed earlier"). School
  start is fixed; weekend social life is non-negotiable.
- It does not allow the LLM to cite studies that aren't in `lib/science.ts`.

## Output contract (chat)

Every chat response is a tool-call result, validated against this schema:

```json
{
  "direct_answer":         "1-2 sentences",
  "explanation":           "2-5 sentences with mechanism",
  "personalized_insight":  "must reference user's actual numbers",
  "action_steps":          ["1-6 concrete student-doable steps"],
  "confidence":            "high | medium | low",
  "caveats":               ["honest limitations, optional"]
}
```

## Example output

For a profile with weekday sleep 6h15, late coffee at 17:30, 60-min naps,
and 75 min of screens in bed before an exam:

```json
{
  "direct_answer": "Take a single 20-minute nap before 16:00. Skip the 60-minute nap today.",
  "explanation": "A short nap (10-20 min) keeps you in N1/N2 sleep, so you wake without sleep inertia and gain 1-3 hours of alertness. A 60-min nap drops you into N3 (slow-wave); waking from N3 produces 10-30 min of grogginess (Tassi & Muzet, 2000). For an exam at 10:00 tomorrow, total sleep tonight matters more than nap length.",
  "personalized_insight": "Your weekday sleep averages 6h15, well below the 8-10h teen range, and your typical 60-min nap matches the high-inertia window. Tonight's bedtime is the lever, not nap duration.",
  "action_steps": [
    "Nap 15:30-15:50, lying flat, alarm at 20 min.",
    "Last caffeine: 12:00. Nothing after that.",
    "Phone out of the bedroom from 22:30. Read, don't scroll.",
    "Lights off 23:00 to give yourself ~7h30 before the 06:45 alarm.",
    "10 minutes of bright window/outside light right after waking to advance your circadian phase."
  ],
  "confidence": "high",
  "caveats": [
    "Cycle length varies 70-120 min; the 90-min figure is an average, not your number."
  ]
}
```

## Roadmap (post-MVP)

- Chronotype detection from log mid-sleep variance.
- Wearable integrations (Apple Health, Whoop, Oura).
- Multi-user accounts + auth.
- Pre-exam checklist that turns the plan into push notifications.
