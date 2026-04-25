"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Reveal, Stagger, StaggerItem } from "@/components/Reveal";

const empty = {
  name: "",
  ageRange: "16-17",
  weekdayBedtime: "23:30",
  weekdayWake: "06:45",
  weekendBedtime: "01:30",
  weekendWake: "10:30",
  fallAsleepMin: 25,
  nightAwakenings: 1,
  caffeine: { drinksPerDay: 1, lastIntakeTime: "16:00", type: "coffee" },
  napsPerWeek: 2,
  typicalNapMinutes: 45,
  screensInBedMinutes: 45,
  schedule: { schoolStart: "08:00", examPeriod: false, extracurricularsAfter18: false },
  goal: "more_energy",
};

export default function Onboarding() {
  const router = useRouter();
  const [form, setForm] = useState<any>(empty);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/profile").then(async (r) => {
      const j = await r.json();
      if (j.profile) setForm(j.profile);
    });
  }, []);

  async function save() {
    setSaving(true);
    setErr(null);
    const res = await fetch("/api/profile", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setErr(typeof j.error === "string" ? j.error : "Validation failed. Check fields.");
      return;
    }
    router.push("/dashboard");
  }

  function set(path: string, val: any) {
    setForm((f: any) => {
      const next = structuredClone(f);
      const parts = path.split(".");
      let o = next;
      for (let i = 0; i < parts.length - 1; i++) o = o[parts[i]];
      o[parts.at(-1)!] = val;
      return next;
    });
  }

  return (
    <div className="space-y-8">
      <Reveal>
        <div>
          <div className="text-[10px] uppercase tracking-[0.25em] text-champagne mb-2">Profil</div>
          <h1 className="serif-display text-4xl text-cream">Tes données</h1>
          <p className="text-sm text-cream-muted mt-3">
            Utilisé pour personnaliser chaque réponse. Stocké localement dans <span className="kbd">data/store.json</span>.
          </p>
        </div>
      </Reveal>

      <Section title="Toi">
        <Field label="Name (optional)">
          <input className="input" value={form.name ?? ""} onChange={(e) => set("name", e.target.value)} />
        </Field>
        <Field label="Age range">
          <select className="input" value={form.ageRange} onChange={(e) => set("ageRange", e.target.value)}>
            <option>14-15</option>
            <option>16-17</option>
            <option>18</option>
          </select>
        </Field>
        <Field label="Main goal">
          <select className="input" value={form.goal} onChange={(e) => set("goal", e.target.value)}>
            <option value="more_energy">More energy</option>
            <option value="better_focus_in_class">Better focus in class</option>
            <option value="exam_performance">Exam performance</option>
            <option value="fall_asleep_faster">Fall asleep faster</option>
            <option value="stop_being_tired_in_morning">Stop being tired in the morning</option>
            <option value="fix_weekend_jetlag">Fix weekend jet lag</option>
          </select>
        </Field>
      </Section>

      <Section title="Horaires">
        <Field label="Weekday bedtime">
          <input className="input" type="time" value={form.weekdayBedtime} onChange={(e) => set("weekdayBedtime", e.target.value)} />
        </Field>
        <Field label="Weekday wake">
          <input className="input" type="time" value={form.weekdayWake} onChange={(e) => set("weekdayWake", e.target.value)} />
        </Field>
        <Field label="Weekend bedtime">
          <input className="input" type="time" value={form.weekendBedtime} onChange={(e) => set("weekendBedtime", e.target.value)} />
        </Field>
        <Field label="Weekend wake">
          <input className="input" type="time" value={form.weekendWake} onChange={(e) => set("weekendWake", e.target.value)} />
        </Field>
        <Field label="School start">
          <input className="input" type="time" value={form.schedule.schoolStart} onChange={(e) => set("schedule.schoolStart", e.target.value)} />
        </Field>
        <Field label="Exam period">
          <select className="input" value={String(form.schedule.examPeriod)} onChange={(e) => set("schedule.examPeriod", e.target.value === "true")}>
            <option value="false">No</option>
            <option value="true">Yes</option>
          </select>
        </Field>
      </Section>

      <Section title="Sommeil">
        <Field label="Time to fall asleep (min)">
          <input className="input" type="number" value={form.fallAsleepMin} onChange={(e) => set("fallAsleepMin", +e.target.value)} />
        </Field>
        <Field label="Awakenings / night">
          <input className="input" type="number" value={form.nightAwakenings} onChange={(e) => set("nightAwakenings", +e.target.value)} />
        </Field>
        <Field label="Naps / week">
          <input className="input" type="number" value={form.napsPerWeek} onChange={(e) => set("napsPerWeek", +e.target.value)} />
        </Field>
        <Field label="Typical nap (min)">
          <input className="input" type="number" value={form.typicalNapMinutes} onChange={(e) => set("typicalNapMinutes", +e.target.value)} />
        </Field>
        <Field label="Screens in bed (min)">
          <input className="input" type="number" value={form.screensInBedMinutes} onChange={(e) => set("screensInBedMinutes", +e.target.value)} />
        </Field>
      </Section>

      <Section title="Caféine">
        <Field label="Drinks / day">
          <input className="input" type="number" value={form.caffeine.drinksPerDay} onChange={(e) => set("caffeine.drinksPerDay", +e.target.value)} />
        </Field>
        <Field label="Type">
          <select className="input" value={form.caffeine.type} onChange={(e) => set("caffeine.type", e.target.value)}>
            <option value="none">None</option>
            <option value="tea">Tea</option>
            <option value="coffee">Coffee</option>
            <option value="energy_drink">Energy drink</option>
            <option value="soda">Soda</option>
            <option value="mixed">Mixed</option>
          </select>
        </Field>
        <Field label="Last intake time">
          <input className="input" type="time" value={form.caffeine.lastIntakeTime ?? ""} onChange={(e) => set("caffeine.lastIntakeTime", e.target.value)} />
        </Field>
      </Section>

      <div className="flex items-center gap-3 sticky bottom-4">
        <button className="btn-primary" onClick={save} disabled={saving}>
          {saving ? "Enregistrement…" : "Enregistrer & continuer"}
        </button>
        {err && <span className="text-sm text-rose-300">{err}</span>}
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Reveal>
      <div className="card">
        <h2 className="serif-display text-xl text-champagne mb-5">{title}</h2>
        <div className="grid md:grid-cols-3 gap-4">{children}</div>
      </div>
    </Reveal>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="label">{label}</div>
      {children}
    </label>
  );
}
