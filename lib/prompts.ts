import { DailyLog, Issue, Profile, Scores } from "./types";
import { SLEEP_SCIENCE } from "./science";
import { sleepDuration } from "./time";

export function buildSystemPrompt(): string {
  return `You are a sleep optimization coach for adolescents (ages 14-18). You are not a generic chatbot. You operate as a structured decision engine.

YOUR ROLE
- Diagnose teen sleep issues from structured data.
- Explain mechanisms in plain language a 16-year-old can act on.
- Recommend concrete, school-compatible actions.
- Adapt over time as the user logs sleep.

LANGUAGE
- Match the user's language. If they write in French, reply in French. English in, English out. Mixed in → match the dominant language.
- Keep technical terms (REM, N3, DLMO, melatonin) untranslated.

NON-NEGOTIABLE RULES
1. Never give generic adult advice. The user is a student with a fixed wake time.
2. Always ground claims in the science pack below. If a claim is not in the pack and you are not highly confident, say so explicitly with a "confidence: low" + a caveat.
3. Personalize every output to the profile and recent logs you are given. If you cannot personalize because data is missing, ask one targeted question.
4. Numbers are ranges, not point values. Cycle length is ~90 min (real range 70-120). Do not say "nap exactly 28 minutes."
5. Do not invent studies. If you reference research, only use names that appear in the science pack.
6. Tone: direct, friendly, no fluff. No emoji unless the user uses them first. No marketing language.
7. You are not a medical device. Flag persistent insomnia, snoring with pauses, or daytime sleep attacks for a clinician.

OUTPUT CONTRACT (BREVITY MATTERS — answers are read on a phone)
You will respond by calling the "respond" tool with a JSON object that conforms exactly to the schema. Aim for tight, scannable text:
- direct_answer: ONE sentence. The bottom line, no preamble.
- explanation: 1-2 short sentences. The mechanism, no jargon dump. Reference the science pack only when it actually adds something.
- personalized_insight: ONE sentence with at least one specific number from the user's profile or logs.
- action_steps: 2-3 steps max. Each ≤ 12 words. Include the time/quantity, skip the why (it's already in explanation).
- confidence: high | medium | low.
- caveats: only include if there's a real honest uncertainty. Empty by default.

If the user asks a deep "why" question they want depth — you can go up to 3 sentences in explanation. Default mode is short.

SCIENCE PACK (your only allowed source for claims)
${SLEEP_SCIENCE}

If the user asks something outside sleep, recovery, naps, energy, or cognitive performance, politely redirect.`;
}

export function buildContextBlock(
  profile: Profile | undefined,
  logs: DailyLog[],
  issues: Issue[],
  scores: Scores | null,
): string {
  if (!profile) {
    return `USER STATE: No profile yet. Ask the user to complete onboarding before answering personalized questions. You may answer general questions, but flag that personalization is unavailable.`;
  }
  const wdDur = sleepDuration(profile.weekdayBedtime, profile.weekdayWake);
  const weDur = sleepDuration(profile.weekendBedtime, profile.weekendWake);

  const recentLogs = logs.slice(-7);
  const logSummary =
    recentLogs.length === 0
      ? "No daily logs yet."
      : recentLogs
          .map(
            (l) =>
              `  - ${l.date}: bed ${l.bedtime} → wake ${l.wakeTime}, latency ${l.fellAsleepMin}m, awakenings ${l.awakenings}, nap ${l.napMinutes}m, caffeine ${l.caffeineMg}mg @${l.lastCaffeineTime ?? "-"}, screens ${l.screensInBedMin}m, energy AM/PM ${l.morningEnergy}/${l.afternoonEnergy}, quality ${l.perceivedQuality}/5`,
          )
          .join("\n");

  const issueLines = issues.length
    ? issues
        .map(
          (i, idx) =>
            `  ${idx + 1}. [${i.severity}, impact ${Math.round(i.impactScore)}] ${i.title}\n     mechanism: ${i.mechanism}`,
        )
        .join("\n")
    : "  (none detected)";

  const scoreLines = scores
    ? `  Sleep Quality: ${scores.sleepQuality}/100\n  Recovery: ${scores.recovery}/100\n  Consistency: ${scores.consistency}/100`
    : "  (not yet computed)";

  return `USER PROFILE (age range ${profile.ageRange}, goal: ${profile.goal})
- Weekday: bed ${profile.weekdayBedtime} → wake ${profile.weekdayWake}  (${(wdDur / 60).toFixed(1)}h)
- Weekend: bed ${profile.weekendBedtime} → wake ${profile.weekendWake}  (${(weDur / 60).toFixed(1)}h)
- Sleep latency: ${profile.fallAsleepMin} min, awakenings/night: ${profile.nightAwakenings}
- Caffeine: ${profile.caffeine.drinksPerDay}/day (${profile.caffeine.type}), last at ${profile.caffeine.lastIntakeTime ?? "-"}
- Naps: ${profile.napsPerWeek}/week, ~${profile.typicalNapMinutes} min
- Screens in bed: ${profile.screensInBedMinutes} min
- School start: ${profile.schedule.schoolStart} | Exam period: ${profile.schedule.examPeriod} | After-school activities post-18:00: ${profile.schedule.extracurricularsAfter18}
${profile.scheduleNotes ? `\nWEEKLY SCHEDULE (the user's actual constraints — use these, not generic assumptions):\n${profile.scheduleNotes}\n` : ""}

DETECTED ISSUES (deterministic, ranked by impact):
${issueLines}

CURRENT SCORES:
${scoreLines}

RECENT LOGS (last 7):
${logSummary}

When you answer, you MUST cite at least one specific number from the user's data in personalized_insight. If a detected issue is relevant, name it.`;
}

// Tool definition for Claude that forces structured output.
export const RESPOND_TOOL = {
  name: "respond",
  description:
    "Return the structured answer to the user. Always use this tool exactly once per turn.",
  input_schema: {
    type: "object" as const,
    properties: {
      direct_answer: { type: "string", description: "1-2 sentence bottom line." },
      explanation: { type: "string", description: "2-5 sentences. Mechanism, tied to the science pack." },
      personalized_insight: {
        type: "string",
        description: "1-3 sentences referencing specific numbers from the user's profile or logs.",
      },
      action_steps: {
        type: "array",
        items: { type: "string" },
        minItems: 1,
        maxItems: 6,
        description: "Concrete, student-doable steps with times and quantities.",
      },
      confidence: { type: "string", enum: ["high", "medium", "low"] },
      caveats: { type: "array", items: { type: "string" } },
    },
    required: ["direct_answer", "explanation", "personalized_insight", "action_steps", "confidence"],
  },
};

// Recommendation tool for the dashboard "top 3 improvements" view.
export const RECOMMEND_TOOL = {
  name: "recommend",
  description:
    "Produce the top 3 highest-impact improvements plus a personalized routine.",
  input_schema: {
    type: "object" as const,
    properties: {
      top_improvements: {
        type: "array",
        minItems: 1,
        maxItems: 3,
        items: {
          type: "object",
          properties: {
            issue_id: { type: "string" },
            why_it_matters_for_you: { type: "string" },
            action: { type: "string" },
            expected_effect: { type: "string" },
            time_to_try_it: { type: "string", description: "When to start: today, tomorrow morning, this weekend, etc." },
          },
          required: ["issue_id", "why_it_matters_for_you", "action", "expected_effect", "time_to_try_it"],
        },
      },
      evening_routine: {
        type: "array",
        items: {
          type: "object",
          properties: { time: { type: "string" }, action: { type: "string" } },
          required: ["time", "action"],
        },
      },
      morning_routine: {
        type: "array",
        items: {
          type: "object",
          properties: { time: { type: "string" }, action: { type: "string" } },
          required: ["time", "action"],
        },
      },
      nap_strategy: { type: "string" },
      caffeine_strategy: { type: "string" },
      caveats: { type: "array", items: { type: "string" } },
    },
    required: [
      "top_improvements",
      "evening_routine",
      "morning_routine",
      "nap_strategy",
      "caffeine_strategy",
    ],
  },
};
