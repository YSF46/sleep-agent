"use client";

import { useState } from "react";

const defaultExam = (() => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(10, 0, 0, 0);
  return d.toISOString().slice(0, 16);
})();

export default function ExamPage() {
  const [examLocal, setExamLocal] = useState(defaultExam);
  const [protocol, setProtocol] = useState<any>(null);
  const [plan, setPlan] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function generate() {
    setLoading(true);
    setErr(null);
    setPlan(null);
    setProtocol(null);
    const examIso = new Date(examLocal).toISOString();
    const r = await fetch("/api/exam", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ examIso }),
    });
    setLoading(false);
    const j = await r.json().catch(() => ({}));
    if (!r.ok && !j.protocol) {
      setErr(j.error ?? "Failed.");
      return;
    }
    setProtocol(j.protocol);
    setPlan(j.plan);
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Exam mode</h1>
      <p className="text-sm text-white/60">
        Enter your exam date and time. The agent computes a deterministic protocol
        (bedtime, caffeine cutoff, wake, light, optional nap), then personalizes it
        to your profile.
      </p>

      <div className="card flex flex-wrap items-end gap-3">
        <label className="block">
          <div className="label">Exam start</div>
          <input
            type="datetime-local"
            className="input"
            value={examLocal}
            onChange={(e) => setExamLocal(e.target.value)}
          />
        </label>
        <button className="btn-primary" onClick={generate} disabled={loading}>
          {loading ? "Computing…" : "Generate plan"}
        </button>
      </div>

      {err && <p className="text-sm text-red-400">{err}</p>}

      {protocol && (
        <div className="card space-y-4">
          <div className="flex items-baseline gap-3">
            <h2 className="text-lg font-medium">Protocol</h2>
            <span className="text-xs text-white/50">
              {protocol.hours_until_exam}h until exam · deterministic
            </span>
          </div>

          <div className="grid md:grid-cols-2 gap-4 text-sm">
            <Block title="Tonight">
              <Row label="Caffeine cutoff" value={protocol.caffeine_cutoff} />
              <Row label="Screens off" value={protocol.screens_cutoff} />
              <Row label="Bedtime" value={protocol.recommended_bedtime} />
              <Row label="Lights out" value={protocol.recommended_lights_out} />
            </Block>
            <Block title="Tomorrow">
              <Row label="Wake" value={protocol.recommended_wake} />
              <Row label="Light exposure" value={protocol.light_exposure_window} />
              <Row label="First caffeine after" value={protocol.morning_caffeine_ok_after} />
              {protocol.midday_nap_window && (
                <Row label="Pre-exam nap" value={protocol.midday_nap_window} />
              )}
            </Block>
          </div>

          <div>
            <div className="label">Reasoning</div>
            <ul className="list-disc list-inside text-sm text-white/75 space-y-1">
              {protocol.reasoning.map((r: string, i: number) => <li key={i}>{r}</li>)}
            </ul>
          </div>

          <div>
            <div className="label">Why these times for you</div>
            <ul className="text-sm text-white/75 space-y-2">
              {protocol.trace.map((t: any, i: number) => (
                <li key={i} className="border-l-2 border-accent/50 pl-3">
                  <span className="font-mono text-accent">{t.value}</span>{" "}
                  <span className="text-white/50">— {t.field}.</span>{" "}
                  {t.why}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="label">Do not</div>
            <ul className="list-disc list-inside text-sm text-red-300/90 space-y-1">
              {protocol.do_not.map((d: string, i: number) => <li key={i}>{d}</li>)}
            </ul>
          </div>
        </div>
      )}

      {plan && (
        <div className="card space-y-4 border-accent/30">
          <h2 className="text-lg font-medium">Personalized plan</h2>
          <p className="font-medium">{plan.headline}</p>

          <Routine title="Tonight" items={plan.tonight} />
          <Routine title="Tomorrow" items={plan.tomorrow} />

          <div>
            <div className="label">For you specifically</div>
            <ul className="list-disc list-inside text-sm text-white/80 space-y-1">
              {plan.personalized_notes.map((n: string, i: number) => <li key={i}>{n}</li>)}
            </ul>
          </div>

          {plan.red_flags?.length > 0 && (
            <div>
              <div className="label">Red flags for your profile</div>
              <ul className="list-disc list-inside text-sm text-red-300/90 space-y-1">
                {plan.red_flags.map((r: string, i: number) => <li key={i}>{r}</li>)}
              </ul>
            </div>
          )}

          <div className="text-xs text-white/40">Confidence: {plan.confidence}</div>
        </div>
      )}

      {protocol && !plan && (
        <p className="text-xs text-white/50">
          (No LLM plan — set <span className="kbd">ANTHROPIC_API_KEY</span> in
          .env.local to get the personalized version.)
        </p>
      )}
    </div>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border border-white/5 rounded-lg p-3">
      <div className="label">{title}</div>
      <div className="space-y-1">{children}</div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-white/60">{label}</span>
      <span className="font-mono text-accent">{value}</span>
    </div>
  );
}

function Routine({ title, items }: { title: string; items: { time: string; action: string }[] }) {
  return (
    <div>
      <div className="label">{title}</div>
      <ul className="space-y-1 text-sm">
        {items?.map((it, i) => (
          <li key={i} className="flex gap-3">
            <span className="font-mono text-accent w-20">{it.time}</span>
            <span className="text-white/85">{it.action}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
