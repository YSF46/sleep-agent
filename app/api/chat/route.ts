import { NextRequest, NextResponse } from "next/server";
import { patchStore, readStore } from "@/lib/store";
import { detectIssues } from "@/lib/analysis";
import { computeScores } from "@/lib/scoring";
import { structuredAnswer } from "@/lib/anthropic";

export async function POST(req: NextRequest) {
  const { question } = await req.json();
  if (typeof question !== "string" || !question.trim()) {
    return NextResponse.json({ error: "empty_question" }, { status: 400 });
  }
  const s = await readStore();
  const issues = s.profile ? detectIssues(s.profile, s.logs) : [];
  const scores = s.profile ? computeScores(s.profile, s.logs) : null;

  try {
    const answer = await structuredAnswer({
      question,
      history: s.chatHistory.slice(-12),
      profile: s.profile,
      logs: s.logs,
      issues,
      scores,
    });

    const now = new Date().toISOString();
    await patchStore((cur) => ({
      ...cur,
      chatHistory: [
        ...cur.chatHistory,
        { role: "user" as const, content: question, ts: now },
        { role: "assistant" as const, content: JSON.stringify(answer), ts: now },
      ].slice(-40),
    }));

    return NextResponse.json({ answer });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? "llm_failed" }, { status: 502 });
  }
}

export async function GET() {
  const s = await readStore();
  return NextResponse.json({ history: s.chatHistory });
}
