// CLI smoke test for the agent without the UI.
// Usage:
//   ANTHROPIC_API_KEY=... npx tsx scripts/test-agent.ts

import { detectIssues } from "../lib/analysis";
import { computeScores } from "../lib/scoring";
import { recommendPlan, structuredAnswer } from "../lib/anthropic";
import { Profile } from "../lib/types";

const profile: Profile = {
  name: "Sample",
  ageRange: "16-17",
  weekdayBedtime: "00:30",
  weekdayWake: "06:45",
  weekendBedtime: "02:30",
  weekendWake: "11:30",
  fallAsleepMin: 35,
  nightAwakenings: 1,
  caffeine: { drinksPerDay: 2, lastIntakeTime: "17:30", type: "coffee" },
  napsPerWeek: 3,
  typicalNapMinutes: 60,
  screensInBedMinutes: 75,
  schedule: { schoolStart: "08:00", examPeriod: true, extracurricularsAfter18: false },
  goal: "exam_performance",
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

async function main() {
  const issues = detectIssues(profile, []);
  const scores = computeScores(profile, []);
  console.log("\n=== DETECTED ISSUES (deterministic) ===");
  for (const i of issues) {
    console.log(`- [${i.severity}, impact ${Math.round(i.impactScore)}] ${i.title}`);
    console.log(`  why: ${i.mechanism}`);
  }
  console.log("\n=== SCORES ===");
  console.log(scores);

  if (!process.env.ANTHROPIC_API_KEY) {
    console.log("\n(no ANTHROPIC_API_KEY in env, skipping LLM call)");
    return;
  }

  console.log("\n=== STRUCTURED ANSWER ===");
  const ans = await structuredAnswer({
    question: "I have a math exam tomorrow at 10:00. Should I nap today, and if so how long?",
    history: [],
    profile,
    logs: [],
    issues,
    scores,
  });
  console.log(JSON.stringify(ans, null, 2));

  console.log("\n=== RECOMMENDED PLAN ===");
  const plan = await recommendPlan({ profile, logs: [], issues, scores });
  console.log(JSON.stringify(plan, null, 2));
}

main().catch((e) => { console.error(e); process.exit(1); });
