import { NextResponse } from "next/server";
import { readStore } from "@/lib/store";
import { detectIssues } from "@/lib/analysis";
import { computeScores } from "@/lib/scoring";
import { recommendPlan } from "@/lib/anthropic";

export async function GET() {
  const s = await readStore();
  if (!s.profile) {
    return NextResponse.json({ error: "no_profile" }, { status: 400 });
  }
  const issues = detectIssues(s.profile, s.logs);
  const scores = computeScores(s.profile, s.logs);
  return NextResponse.json({ issues, scores });
}

export async function POST() {
  const s = await readStore();
  if (!s.profile) {
    return NextResponse.json({ error: "no_profile" }, { status: 400 });
  }
  const issues = detectIssues(s.profile, s.logs);
  const scores = computeScores(s.profile, s.logs);
  try {
    const plan = await recommendPlan({ profile: s.profile, logs: s.logs, issues, scores });
    return NextResponse.json({ issues, scores, plan });
  } catch (err: any) {
    return NextResponse.json(
      { issues, scores, plan: null, error: err?.message ?? "llm_failed" },
      { status: 502 },
    );
  }
}
