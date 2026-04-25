import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { readStore } from "@/lib/store";
import { computeExamProtocol } from "@/lib/exam";
import { detectIssues } from "@/lib/analysis";
import { computeScores } from "@/lib/scoring";
import { buildContextBlock, buildSystemPrompt } from "@/lib/prompts";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const MODEL = process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-6";

const EXAM_TOOL = {
  name: "exam_plan",
  description: "Return a personalized exam-eve and exam-day protocol.",
  input_schema: {
    type: "object" as const,
    properties: {
      headline: { type: "string", description: "1 sentence: the bottom line for tonight." },
      tonight: {
        type: "array",
        items: {
          type: "object",
          properties: { time: { type: "string" }, action: { type: "string" } },
          required: ["time", "action"],
        },
      },
      tomorrow: {
        type: "array",
        items: {
          type: "object",
          properties: { time: { type: "string" }, action: { type: "string" } },
          required: ["time", "action"],
        },
      },
      personalized_notes: {
        type: "array",
        items: { type: "string" },
        description: "Notes that reference the user's actual data (sleep duration, caffeine timing, etc.).",
      },
      red_flags: {
        type: "array",
        items: { type: "string" },
        description: "Things this user specifically should NOT do, given their profile.",
      },
      confidence: { type: "string", enum: ["high", "medium", "low"] },
    },
    required: ["headline", "tonight", "tomorrow", "personalized_notes", "red_flags", "confidence"],
  },
};

export async function POST(req: NextRequest) {
  const { examIso } = await req.json();
  if (typeof examIso !== "string" || isNaN(Date.parse(examIso))) {
    return NextResponse.json({ error: "invalid_examIso" }, { status: 400 });
  }
  const s = await readStore();
  if (!s.profile) {
    return NextResponse.json({ error: "no_profile" }, { status: 400 });
  }
  const protocol = computeExamProtocol(s.profile, examIso);
  const issues = detectIssues(s.profile, s.logs);
  const scores = computeScores(s.profile, s.logs);

  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ protocol, plan: null });
  }

  try {
    const res = await client.messages.create({
      model: MODEL,
      max_tokens: 1200,
      system: [
        { type: "text", text: buildSystemPrompt(), cache_control: { type: "ephemeral" } },
        { type: "text", text: buildContextBlock(s.profile, s.logs, issues, scores) },
        {
          type: "text",
          text: `EXAM PROTOCOL (deterministic, computed from user data):\n${JSON.stringify(protocol, null, 2)}\n\nUse these exact times. Do not invent new ones. Your job is to translate them into a personalized plan that references this user's specific numbers.`,
        },
      ],
      tools: [EXAM_TOOL],
      tool_choice: { type: "tool", name: "exam_plan" },
      messages: [
        {
          role: "user",
          content:
            "Generate the personalized exam plan for tonight and tomorrow using the deterministic protocol above. Reference my actual sleep numbers and caffeine habits.",
        },
      ],
    });
    const tu = res.content.find((b) => b.type === "tool_use");
    const plan = tu && tu.type === "tool_use" ? tu.input : null;
    return NextResponse.json({ protocol, plan });
  } catch (err: any) {
    return NextResponse.json({ protocol, plan: null, error: err?.message ?? "llm_failed" }, { status: 502 });
  }
}
