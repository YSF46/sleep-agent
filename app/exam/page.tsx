"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Reveal } from "@/components/Reveal";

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
    <div className="space-y-8">
      <Reveal>
        <div>
          <div className="text-[10px] uppercase tracking-[0.25em] text-champagne mb-2">Exam mode</div>
          <h1 className="serif-display text-4xl text-cream">Avant l'épreuve</h1>
          <p className="text-sm text-cream-muted mt-3 max-w-2xl">
            Donne la date/heure de ton exam. L'agent calcule un protocole déterministe
            (coucher, cutoff café, réveil, lumière, sieste optionnelle), puis le personnalise.
          </p>
        </div>
      </Reveal>

      <Reveal delay={0.05}>
        <div className="card flex flex-wrap items-end gap-3">
          <label className="block flex-1 min-w-[200px]">
            <div className="label">Début de l'exam</div>
            <input
              type="datetime-local"
              className="input"
              value={examLocal}
              onChange={(e) => setExamLocal(e.target.value)}
            />
          </label>
          <button className="btn-primary" onClick={generate} disabled={loading}>
            {loading ? "Calcul…" : "Générer le protocole"}
          </button>
        </div>
      </Reveal>

      {err && <p className="text-sm text-red-400">{err}</p>}

      <AnimatePresence>
      {protocol && (
        <motion.div
          key="protocol"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="card space-y-5"
        >
          <div className="flex items-baseline gap-3">
            <h2 className="serif-display text-2xl text-cream">Protocole</h2>
            <span className="text-[10px] uppercase tracking-[0.2em] text-cream-dim">
              {protocol.hours_until_exam}h restant · déterministe
            </span>
          </div>

          <div className="grid md:grid-cols-2 gap-4 text-sm">
            <Block title="Ce soir">
              <Row label="Stop caféine" value={protocol.caffeine_cutoff} />
              <Row label="Écrans off" value={protocol.screens_cutoff} />
              <Row label="Coucher" value={protocol.recommended_bedtime} />
              <Row label="Lumière éteinte" value={protocol.recommended_lights_out} />
            </Block>
            <Block title="Demain">
              <Row label="Réveil" value={protocol.recommended_wake} />
              <Row label="Lumière forte" value={protocol.light_exposure_window} />
              <Row label="1er café après" value={protocol.morning_caffeine_ok_after} />
              {protocol.midday_nap_window && (
                <Row label="Sieste pré-exam" value={protocol.midday_nap_window} />
              )}
            </Block>
          </div>

          <div>
            <div className="label">Raisonnement</div>
            <ul className="list-disc list-inside text-sm text-cream-muted space-y-1.5 marker:text-champagne/60">
              {protocol.reasoning.map((r: string, i: number) => <li key={i}>{r}</li>)}
            </ul>
          </div>

          <div>
            <div className="label">Pourquoi ces heures pour toi</div>
            <ul className="text-sm space-y-2.5">
              {protocol.trace.map((t: any, i: number) => (
                <li key={i} className="border-l-2 border-champagne/50 pl-3">
                  <span className="font-mono text-champagne">{t.value}</span>{" "}
                  <span className="text-cream-dim">— {t.field}.</span>{" "}
                  <span className="text-cream-muted">{t.why}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="label">À ne pas faire</div>
            <ul className="list-disc list-inside text-sm text-rose-300/90 space-y-1 marker:text-rose-400/60">
              {protocol.do_not.map((d: string, i: number) => <li key={i}>{d}</li>)}
            </ul>
          </div>
        </motion.div>
      )}
      </AnimatePresence>

      <AnimatePresence>
      {plan && (
        <motion.div
          key="plan"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="card space-y-5 border-champagne/30"
        >
          <h2 className="serif-display text-2xl text-cream">Plan personnalisé</h2>
          <p className="text-cream font-medium">{plan.headline}</p>

          <Routine title="Ce soir" items={plan.tonight} />
          <Routine title="Demain" items={plan.tomorrow} />

          <div>
            <div className="label">Pour toi spécifiquement</div>
            <ul className="list-disc list-inside text-sm text-cream/90 space-y-1 marker:text-champagne/60">
              {plan.personalized_notes.map((n: string, i: number) => <li key={i}>{n}</li>)}
            </ul>
          </div>

          {plan.red_flags?.length > 0 && (
            <div>
              <div className="label">Red flags pour ton profil</div>
              <ul className="list-disc list-inside text-sm text-rose-300/90 space-y-1 marker:text-rose-400/60">
                {plan.red_flags.map((r: string, i: number) => <li key={i}>{r}</li>)}
              </ul>
            </div>
          )}

          <div className="text-[10px] uppercase tracking-wider text-cream-dim">Confiance : {plan.confidence}</div>
        </motion.div>
      )}
      </AnimatePresence>

      {protocol && !plan && (
        <p className="text-xs text-cream-dim">
          (Pas de plan LLM — ajoute <span className="kbd">ANTHROPIC_API_KEY</span> dans
          .env.local pour la version personnalisée.)
        </p>
      )}
    </div>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border border-cream/5 rounded-xl p-4 bg-wine-950/30">
      <div className="label">{title}</div>
      <div className="space-y-1.5 mt-1">{children}</div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-cream-muted">{label}</span>
      <span className="font-mono text-champagne">{value}</span>
    </div>
  );
}

function Routine({ title, items }: { title: string; items: { time: string; action: string }[] }) {
  return (
    <div className="border border-cream/5 rounded-xl p-4 bg-wine-950/30">
      <div className="label">{title}</div>
      <ul className="space-y-1.5 text-sm mt-2">
        {items?.map((it, i) => (
          <li key={i} className="flex gap-3">
            <span className="font-mono text-xs text-champagne w-14 shrink-0">{it.time}</span>
            <span className="text-cream/90">{it.action}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
