"use client";

import { useEffect, useState } from "react";

const today = () => new Date().toISOString().slice(0, 10);

const empty = {
  date: today(),
  bedtime: "23:30",
  wakeTime: "06:45",
  fellAsleepMin: 20,
  awakenings: 1,
  napMinutes: 0,
  caffeineMg: 80,
  lastCaffeineTime: "",
  screensInBedMin: 30,
  morningEnergy: 3,
  afternoonEnergy: 3,
  perceivedQuality: 3,
  notes: "",
};

export default function LogPage() {
  const [form, setForm] = useState<any>(empty);
  const [logs, setLogs] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/log").then(async (r) => {
      const j = await r.json();
      setLogs(j.logs ?? []);
    });
  }, []);

  async function save() {
    setSaving(true);
    setErr(null);
    const payload = { ...form };
    if (!payload.lastCaffeineTime) delete payload.lastCaffeineTime;
    const r = await fetch("/api/log", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSaving(false);
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      setErr(typeof j.error === "string" ? j.error : "Validation failed.");
      return;
    }
    const j = await r.json();
    setLogs(j.logs);
    setForm({ ...empty, date: today() });
  }

  function set(k: string, v: any) { setForm((f: any) => ({ ...f, [k]: v })); }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Daily log</h1>
      <p className="text-sm text-white/60">Logs feed back into your scores and the agent's context. Re-saving the same date overwrites it.</p>

      <div className="card grid md:grid-cols-3 gap-4">
        <Field label="Date"><input type="date" className="input" value={form.date} onChange={(e) => set("date", e.target.value)} /></Field>
        <Field label="Bedtime"><input type="time" className="input" value={form.bedtime} onChange={(e) => set("bedtime", e.target.value)} /></Field>
        <Field label="Wake time"><input type="time" className="input" value={form.wakeTime} onChange={(e) => set("wakeTime", e.target.value)} /></Field>
        <Field label="Fell asleep (min)"><input type="number" className="input" value={form.fellAsleepMin} onChange={(e) => set("fellAsleepMin", +e.target.value)} /></Field>
        <Field label="Awakenings"><input type="number" className="input" value={form.awakenings} onChange={(e) => set("awakenings", +e.target.value)} /></Field>
        <Field label="Nap (min)"><input type="number" className="input" value={form.napMinutes} onChange={(e) => set("napMinutes", +e.target.value)} /></Field>
        <Field label="Caffeine (mg)"><input type="number" className="input" value={form.caffeineMg} onChange={(e) => set("caffeineMg", +e.target.value)} /></Field>
        <Field label="Last caffeine"><input type="time" className="input" value={form.lastCaffeineTime} onChange={(e) => set("lastCaffeineTime", e.target.value)} /></Field>
        <Field label="Screens in bed (min)"><input type="number" className="input" value={form.screensInBedMin} onChange={(e) => set("screensInBedMin", +e.target.value)} /></Field>
        <Field label="Morning energy 1-5"><input type="number" min={1} max={5} className="input" value={form.morningEnergy} onChange={(e) => set("morningEnergy", +e.target.value)} /></Field>
        <Field label="Afternoon energy 1-5"><input type="number" min={1} max={5} className="input" value={form.afternoonEnergy} onChange={(e) => set("afternoonEnergy", +e.target.value)} /></Field>
        <Field label="Perceived quality 1-5"><input type="number" min={1} max={5} className="input" value={form.perceivedQuality} onChange={(e) => set("perceivedQuality", +e.target.value)} /></Field>
      </div>

      <div className="flex items-center gap-3">
        <button className="btn-primary" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save log"}</button>
        {err && <span className="text-sm text-red-400">{err}</span>}
      </div>

      <div className="card">
        <h2 className="text-sm uppercase tracking-wide text-white/50 mb-3">Recent logs</h2>
        {logs.length === 0 && <p className="text-sm text-white/60">No logs yet.</p>}
        <ul className="divide-y divide-white/5">
          {logs.slice().reverse().slice(0, 14).map((l) => (
            <li key={l.date} className="py-2 text-sm flex items-center gap-3">
              <span className="font-mono text-white/60 w-24">{l.date}</span>
              <span>bed {l.bedtime} → wake {l.wakeTime}</span>
              <span className="text-white/50">· quality {l.perceivedQuality}/5</span>
              <span className="text-white/50">· energy {l.morningEnergy}/{l.afternoonEnergy}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><div className="label">{label}</div>{children}</label>;
}
