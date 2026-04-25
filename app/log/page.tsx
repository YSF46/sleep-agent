"use client";

import { useEffect, useState } from "react";
import { Reveal } from "@/components/Reveal";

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
    <div className="space-y-8">
      <Reveal>
        <div>
          <div className="text-[10px] uppercase tracking-[0.25em] text-champagne mb-2">Journal</div>
          <h1 className="serif-display text-4xl text-cream">Logger ta nuit</h1>
          <p className="text-sm text-cream-muted mt-3">Les logs nourrissent tes scores et le contexte de l'agent. Re-sauvegarder la même date écrase l'ancienne.</p>
        </div>
      </Reveal>

      <Reveal delay={0.05}>
        <div className="card grid md:grid-cols-3 gap-4">
          <Field label="Date"><input type="date" className="input" value={form.date} onChange={(e) => set("date", e.target.value)} /></Field>
          <Field label="Coucher"><input type="time" className="input" value={form.bedtime} onChange={(e) => set("bedtime", e.target.value)} /></Field>
          <Field label="Réveil"><input type="time" className="input" value={form.wakeTime} onChange={(e) => set("wakeTime", e.target.value)} /></Field>
          <Field label="Endormissement (min)"><input type="number" className="input" value={form.fellAsleepMin} onChange={(e) => set("fellAsleepMin", +e.target.value)} /></Field>
          <Field label="Réveils nuit"><input type="number" className="input" value={form.awakenings} onChange={(e) => set("awakenings", +e.target.value)} /></Field>
          <Field label="Sieste (min)"><input type="number" className="input" value={form.napMinutes} onChange={(e) => set("napMinutes", +e.target.value)} /></Field>
          <Field label="Caféine (mg)"><input type="number" className="input" value={form.caffeineMg} onChange={(e) => set("caffeineMg", +e.target.value)} /></Field>
          <Field label="Dernière caféine"><input type="time" className="input" value={form.lastCaffeineTime} onChange={(e) => set("lastCaffeineTime", e.target.value)} /></Field>
          <Field label="Écrans au lit (min)"><input type="number" className="input" value={form.screensInBedMin} onChange={(e) => set("screensInBedMin", +e.target.value)} /></Field>
          <Field label="Énergie matin 1-5"><input type="number" min={1} max={5} className="input" value={form.morningEnergy} onChange={(e) => set("morningEnergy", +e.target.value)} /></Field>
          <Field label="Énergie aprem 1-5"><input type="number" min={1} max={5} className="input" value={form.afternoonEnergy} onChange={(e) => set("afternoonEnergy", +e.target.value)} /></Field>
          <Field label="Qualité ressentie 1-5"><input type="number" min={1} max={5} className="input" value={form.perceivedQuality} onChange={(e) => set("perceivedQuality", +e.target.value)} /></Field>
        </div>
      </Reveal>

      <div className="flex items-center gap-3">
        <button className="btn-primary" onClick={save} disabled={saving}>{saving ? "Enregistrement…" : "Sauvegarder"}</button>
        {err && <span className="text-sm text-rose-300">{err}</span>}
      </div>

      <Reveal delay={0.1}>
        <div className="card">
          <h2 className="serif-display text-xl text-champagne mb-4">Logs récents</h2>
          {logs.length === 0 && <p className="text-sm text-cream-muted">Aucun log pour le moment.</p>}
          <ul className="divide-y divide-cream/5">
            {logs.slice().reverse().slice(0, 14).map((l) => (
              <li key={l.date} className="py-2.5 text-sm flex items-center gap-3 flex-wrap">
                <span className="font-mono text-champagne w-24">{l.date}</span>
                <span className="text-cream/90">{l.bedtime} → {l.wakeTime}</span>
                <span className="text-cream-dim">· qualité {l.perceivedQuality}/5</span>
                <span className="text-cream-dim">· énergie {l.morningEnergy}/{l.afternoonEnergy}</span>
              </li>
            ))}
          </ul>
        </div>
      </Reveal>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><div className="label">{label}</div>{children}</label>;
}
