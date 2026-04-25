import Anthropic from "@anthropic-ai/sdk";
import { buildContextBlock, buildSystemPrompt, RECOMMEND_TOOL, RESPOND_TOOL } from "./prompts";
import { DailyLog, Issue, Profile, Scores } from "./types";

// Lazy init: in CLI scripts, dotenv runs after the top-level import graph,
// so we can't read process.env at module load. Build the client on first use.
let _client: Anthropic | null = null;
function client(): Anthropic {
  if (!_client) {
    if (!process.env.ANTHROPIC_API_KEY) {
      throw new Error("ANTHROPIC_API_KEY missing in env");
    }
    _client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return _client;
}
const MODEL = () => process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-6";

type Turn = { role: "user" | "assistant"; content: string };

export async function structuredAnswer(opts: {
  question: string;
  history: Turn[];
  profile: Profile | undefined;
  logs: DailyLog[];
  issues: Issue[];
  scores: Scores | null;
}) {
  const system = [
    {
      type: "text" as const,
      text: buildSystemPrompt(),
      cache_control: { type: "ephemeral" as const },
    },
    {
      type: "text" as const,
      text: buildContextBlock(opts.profile, opts.logs, opts.issues, opts.scores),
    },
  ];

  const messages = [
    ...opts.history.map((t) => ({ role: t.role, content: t.content })),
    { role: "user" as const, content: opts.question },
  ];

  const res = await client().messages.create({
    model: MODEL(),
    max_tokens: 1200,
    system,
    tools: [RESPOND_TOOL],
    tool_choice: { type: "tool", name: "respond" },
    messages,
  });

  const toolUse = res.content.find((b) => b.type === "tool_use");
  if (!toolUse || toolUse.type !== "tool_use") {
    throw new Error("Model did not call respond tool");
  }
  return toolUse.input as {
    direct_answer: string;
    explanation: string;
    personalized_insight: string;
    action_steps: string[];
    confidence: "high" | "medium" | "low";
    caveats?: string[];
  };
}

export async function recommendPlan(opts: {
  profile: Profile;
  logs: DailyLog[];
  issues: Issue[];
  scores: Scores;
}) {
  const system = [
    {
      type: "text" as const,
      text: buildSystemPrompt(),
      cache_control: { type: "ephemeral" as const },
    },
    {
      type: "text" as const,
      text: buildContextBlock(opts.profile, opts.logs, opts.issues, opts.scores),
    },
  ];

  const res = await client().messages.create({
    model: MODEL(),
    max_tokens: 1500,
    system,
    tools: [RECOMMEND_TOOL],
    tool_choice: { type: "tool", name: "recommend" },
    messages: [
      {
        role: "user",
        content:
          "Generate the top 3 highest-impact improvements for this user, plus a personalized evening routine, morning routine, nap strategy, and caffeine strategy. Use only detected issues from the context. Be specific with times.",
      },
    ],
  });

  const toolUse = res.content.find((b) => b.type === "tool_use");
  if (!toolUse || toolUse.type !== "tool_use") {
    throw new Error("Model did not call recommend tool");
  }
  return toolUse.input;
}
