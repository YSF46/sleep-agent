"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Issue = {
  id: string;
  title: string;
  severity: "low" | "medium" | "high";
  impactScore: number;
  evidence: string[];
  mechanism: string;
};

export default function Dashboard() {
  const [scores, setScores] = useState<any>(null);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [plan, setPlan] = useState<any>(null);
  const [hasProfile, setHasProfile] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const r = await fetch("/api/analyze");
      if (r.status === 400) {
        setHasProfile(false);
        return;
      }
      setHasProfile(true);
      const j = await r.json();
      setScores(j.scores);
      setIssues(j.issues);
    })();
  }, []);

  async function generatePlan() {
    setLoading(true);
    setErr(null);
    const r = await fetch("/api/analyze", { method: "POST" });
    const j = await r.json();
    setLoading(false);
    if (!r.ok && !j.plan) {
      setErr(j.error ?? "Failed to generate plan.");
      return;
    }
    setScores(j.scores);
    setIssues(j.issues);
    setPlan(j.plan);
  }

  if (hasProfile === false) {
    return (
      <div className="card">
        <h1 className="text-xl font-semibold">No profile yet</h1>
        <p className="mt-2 text-white/70">Complete onboarding to see your scores and recommendations.</p>
        <Link href="/onboarding" className="btn-primary mt-4">Start onboarding</Link>
      </div>
    );
  }
  if (hasProfile === null) return <div className="text-white/60">Loading…</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>

      <div className="grid md:grid-cols-3 gap-4">
        <ScoreCard label="Sleep Quality" value={scores?.sleepQuality} />
        <ScoreCard label="Recovery" value={scores?.recovery} />
        <ScoreCard label="Consistency" value={scores?.consistency} />
      </div>

      {scores?.breakdown && (
        <div className="card text-sm text-white/60">
          <div className="label mb-2">Score breakdown</div>
          <pre className="font-mono text-xs whitespace-pre-wrap">
{JSON.stringify(scores.breakdown, null, 2)}
          </pre>
        </div>
      )}

      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-medium">Detected issues</h2>
          <span className="text-xs text-white/40">deterministic, no LLM</span>
        </div>
        {issues.length === 0 && <p className="text-sm text-white/60">Nothing flagged. Add a few logs to refine.</p>}
        <ul className="space-y-3">
          {issues.map((i) => (
            <li key={i.id} className="border border-white/5 rounded-lg p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="font-medium">{i.title}</div>
                <span className={
                  "text-xs px-2 py-0.5 rounded " +
                  (i.severity === "high"
                    ? "bg-red-500/20 text-red-300"
                    : i.severity === "medium"
                    ? "bg-amber-500/20 text-amber-300"
                    : "bg-white/10 text-white/60")
                }>
                  {i.severity} · impact {Math.round(i.impactScore)}
                </span>
              </div>
              <p className="mt-2 text-sm text-white/70">{i.mechanism}</p>
              <ul className="mt-2 text-xs text-white/50 list-disc list-inside">
                {i.evidence.map((e, idx) => <li key={idx}>{e}</li>)}
              </ul>
            </li>
          ))}
        </ul>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-medium">Personalized plan</h2>
          <button className="btn-primary" onClick={generatePlan} disabled={loading}>
            {loading ? "Thinking…" : plan ? "Regenerate" : "Generate plan"}
          </button>
        </div>
        {err && <p className="text-sm text-red-400 mb-3">{err}</p>}
        {!plan && <p className="text-sm text-white/60">Click "Generate plan" to ask the agent for the top 3 fixes and a routine.</p>}
        {plan && <PlanView plan={plan} />}
      </div>
    </div>
  );
}

function ScoreCard({ label, value }: { label: string; value: number | undefined }) {
  const v = typeof value === "number" ? value : 0;
  const color = v >= 75 ? "text-emerald-400" : v >= 55 ? "text-amber-300" : "text-red-400";
  return (
    <div className="card">
      <div className="label">{label}</div>
      <div className={`text-4xl font-semibold ${color}`}>{value ?? "—"}<span className="text-base text-white/40">/100</span></div>
    </div>
  );
}

function PlanView({ plan }: { plan: any }) {
  return (
    <div className="space-y-5 text-sm">
      <div>
        <div className="label">Top improvements</div>
        <ol className="space-y-3">
          {plan.top_improvements.map((t: any, i: number) => (
            <li key={i} className="border border-white/5 rounded-lg p-3">
              <div className="font-medium">{i + 1}. {t.action}</div>
              <p className="mt-1 text-white/70">{t.why_it_matters_for_you}</p>
              <p className="mt-1 text-white/50 text-xs">Expected: {t.expected_effect} · Start: {t.time_to_try_it}</p>
            </li>
          ))}
        </ol>
      </div>

      <Routine title="Evening routine" items={plan.evening_routine} />
      <Routine title="Morning routine" items={plan.morning_routine} />

      <div className="grid md:grid-cols-2 gap-4">
        <div className="border border-white/5 rounded-lg p-3">
          <div className="label">Nap strategy</div>
          <p className="text-white/80">{plan.nap_strategy}</p>
        </div>
        <div className="border border-white/5 rounded-lg p-3">
          <div className="label">Caffeine strategy</div>
          <p className="text-white/80">{plan.caffeine_strategy}</p>
        </div>
      </div>

      {plan.caveats?.length > 0 && (
        <div className="border border-white/5 rounded-lg p-3 text-white/60">
          <div className="label">Caveats</div>
          <ul className="list-disc list-inside">
            {plan.caveats.map((c: string, i: number) => <li key={i}>{c}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}

function Routine({ title, items }: { title: string; items: { time: string; action: string }[] }) {
  return (
    <div>
      <div className="label">{title}</div>
      <ul className="space-y-1">
        {items?.map((it, i) => (
          <li key={i} className="flex gap-3">
            <span className="font-mono text-accent w-16">{it.time}</span>
            <span className="text-white/80">{it.action}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
