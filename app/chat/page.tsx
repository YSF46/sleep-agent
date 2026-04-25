"use client";

import { useEffect, useRef, useState } from "react";

type Answer = {
  direct_answer: string;
  explanation: string;
  personalized_insight: string;
  action_steps: string[];
  confidence: "high" | "medium" | "low";
  caveats?: string[];
};

type Turn = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "Why am I tired even after 8 hours of sleep?",
  "Should I nap 20 min or 90 min before my exam?",
  "I drink coffee at 17:00 — is that too late?",
  "How do I fix the Sunday-night problem?",
];

export default function Chat() {
  const [history, setHistory] = useState<Turn[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/chat").then(async (r) => {
      const j = await r.json();
      setHistory(j.history ?? []);
    });
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history, loading]);

  async function ask(question: string) {
    if (!question.trim()) return;
    setLoading(true);
    setErr(null);
    setHistory((h) => [...h, { role: "user", content: question, ts: "" } as any]);
    setQ("");
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ question }),
    });
    setLoading(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setErr(j.error ?? "Something went wrong.");
      return;
    }
    const { answer } = await res.json();
    setHistory((h) => [...h, { role: "assistant", content: JSON.stringify(answer), ts: "" } as any]);
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold tracking-tight">Ask the agent</h1>

      <div className="card min-h-[300px] space-y-4">
        {history.length === 0 && (
          <div className="text-sm text-white/60">
            Ask anything about your sleep, naps, caffeine, or focus. Try one:
            <div className="mt-3 flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button key={s} className="btn-ghost text-xs" onClick={() => ask(s)}>{s}</button>
              ))}
            </div>
          </div>
        )}
        {history.map((t, i) => (
          <Bubble key={i} turn={t} />
        ))}
        {loading && <div className="text-sm text-white/50">Reasoning…</div>}
        <div ref={endRef} />
      </div>

      {err && <p className="text-sm text-red-400">{err}</p>}

      <form
        className="flex gap-2"
        onSubmit={(e) => { e.preventDefault(); ask(q); }}
      >
        <input
          className="input"
          placeholder="Ask a sleep question…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button className="btn-primary" disabled={loading}>{loading ? "…" : "Send"}</button>
      </form>
    </div>
  );
}

function Bubble({ turn }: { turn: Turn }) {
  if (turn.role === "user") {
    return (
      <div className="border border-white/10 rounded-lg p-3 bg-white/5 text-sm">
        <div className="text-[10px] uppercase tracking-wide text-white/40 mb-1">You</div>
        {turn.content}
      </div>
    );
  }
  let answer: Answer | null = null;
  try { answer = JSON.parse(turn.content); } catch { /* legacy/plain */ }
  if (!answer) {
    return <div className="text-sm">{turn.content}</div>;
  }
  return (
    <div className="border border-accent/30 rounded-lg p-4 bg-accent/5 text-sm space-y-3">
      <div className="text-[10px] uppercase tracking-wide text-accent">Sleep agent · {answer.confidence} confidence</div>
      <p className="font-medium text-white">{answer.direct_answer}</p>
      <p className="text-white/70">{answer.explanation}</p>
      <div className="text-white/80 border-l-2 border-accent/50 pl-3 italic">
        {answer.personalized_insight}
      </div>
      <div>
        <div className="label">Do this</div>
        <ul className="list-disc list-inside space-y-1 text-white/85">
          {answer.action_steps.map((a, i) => <li key={i}>{a}</li>)}
        </ul>
      </div>
      {answer.caveats?.length ? (
        <div className="text-xs text-white/50">
          <div className="label">Caveats</div>
          <ul className="list-disc list-inside">
            {answer.caveats.map((c, i) => <li key={i}>{c}</li>)}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
