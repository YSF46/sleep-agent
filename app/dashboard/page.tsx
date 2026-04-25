"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import AnimatedNumber from "@/components/AnimatedNumber";
import { Reveal, Stagger, StaggerItem } from "@/components/Reveal";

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
      if (r.status === 400) return setHasProfile(false);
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
    if (!r.ok && !j.plan) return setErr(j.error ?? "Échec de génération.");
    setScores(j.scores);
    setIssues(j.issues);
    setPlan(j.plan);
  }

  if (hasProfile === false) {
    return (
      <Reveal>
        <div className="card text-center py-16">
          <h1 className="serif-display text-3xl text-cream mb-3">Pas de profil</h1>
          <p className="text-cream-muted mb-6">Fais l'onboarding pour voir tes scores et recommandations.</p>
          <Link href="/onboarding" className="btn-primary">Commencer</Link>
        </div>
      </Reveal>
    );
  }
  if (hasProfile === null) return <div className="text-cream-dim text-sm">Chargement…</div>;

  return (
    <div className="space-y-10">
      <Reveal>
        <div>
          <div className="text-[10px] uppercase tracking-[0.25em] text-champagne mb-2">Aperçu</div>
          <h1 className="serif-display text-4xl text-cream">Dashboard</h1>
        </div>
      </Reveal>

      <Stagger gap={0.1}>
        <div className="grid md:grid-cols-3 gap-5">
          <StaggerItem><ScoreCard label="Qualité du sommeil" value={scores?.sleepQuality} /></StaggerItem>
          <StaggerItem><ScoreCard label="Récupération" value={scores?.recovery} /></StaggerItem>
          <StaggerItem><ScoreCard label="Régularité" value={scores?.consistency} /></StaggerItem>
        </div>
      </Stagger>

      <Reveal delay={0.15}>
        <section className="card">
          <div className="flex items-baseline justify-between mb-6">
            <h2 className="serif-display text-2xl text-cream">Ce qui ressort</h2>
            <span className="text-[10px] uppercase tracking-[0.2em] text-cream-dim">déterministe · sans LLM</span>
          </div>
          {issues.length === 0 ? (
            <p className="text-sm text-cream-muted">Rien d'inquiétant détecté. Logue quelques nuits pour affiner.</p>
          ) : (
            <Stagger gap={0.05}>
              <ul className="space-y-3">
                {issues.map((i) => (
                  <StaggerItem key={i.id}>
                    <IssueRow issue={i} />
                  </StaggerItem>
                ))}
              </ul>
            </Stagger>
          )}
        </section>
      </Reveal>

      <Reveal delay={0.2}>
        <section className="card">
          <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
            <h2 className="serif-display text-2xl text-cream">Plan personnalisé</h2>
            <button className="btn-primary" onClick={generatePlan} disabled={loading}>
              {loading ? "Réflexion…" : plan ? "Régénérer" : "Générer le plan"}
            </button>
          </div>
          {err && <p className="text-sm text-red-300 mb-4">{err}</p>}
          {!plan && !loading && (
            <p className="text-sm text-cream-muted">Clique pour obtenir tes 3 priorités, routines, et stratégies sieste/caféine.</p>
          )}
          <AnimatePresence>
            {plan && (
              <motion.div
                key="plan"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5 }}
              >
                <PlanView plan={plan} />
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </Reveal>

      {scores?.breakdown && (
        <Reveal delay={0.25}>
          <details className="card-soft text-sm text-cream-muted group">
            <summary className="cursor-pointer text-cream-dim hover:text-cream transition-colors uppercase tracking-[0.2em] text-[10px]">
              Détail du calcul
            </summary>
            <pre className="font-mono text-xs whitespace-pre-wrap mt-3 text-cream-dim">
{JSON.stringify(scores.breakdown, null, 2)}
            </pre>
          </details>
        </Reveal>
      )}
    </div>
  );
}

function ScoreCard({ label, value }: { label: string; value: number | undefined }) {
  const v = typeof value === "number" ? value : 0;
  const tone =
    v >= 75 ? "text-emerald-300" : v >= 55 ? "text-champagne" : "text-rose-300";
  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ type: "spring", stiffness: 400, damping: 28 }}
      className="card-soft hover:border-champagne/30 transition-colors duration-500"
    >
      <div className="label">{label}</div>
      <div className="flex items-baseline gap-1.5 mt-2">
        <span className={`serif-display text-5xl ${tone}`}>
          {value === undefined ? "—" : <AnimatedNumber value={v} />}
        </span>
        <span className="text-cream-dim text-sm">/100</span>
      </div>
      <div className="mt-4 h-1 rounded-full bg-cream/5 overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${v}%` }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
          className={`h-full ${
            v >= 75 ? "bg-emerald-400/70" : v >= 55 ? "bg-champagne" : "bg-rose-400/70"
          }`}
        />
      </div>
    </motion.div>
  );
}

function IssueRow({ issue: i }: { issue: Issue }) {
  const sev =
    i.severity === "high"
      ? { dot: "bg-rose-400", chip: "bg-rose-400/15 text-rose-300 border-rose-400/30" }
      : i.severity === "medium"
      ? { dot: "bg-champagne", chip: "bg-champagne/15 text-champagne border-champagne/30" }
      : { dot: "bg-cream/40", chip: "bg-cream/10 text-cream-muted border-cream/15" };
  return (
    <motion.div
      whileHover={{ x: 2 }}
      className="border border-cream/5 rounded-xl p-4 bg-wine-950/30 hover:bg-wine-950/60 transition-colors"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 flex-1">
          <span className={`mt-1.5 w-1.5 h-1.5 rounded-full ${sev.dot}`} />
          <div className="font-medium text-cream">{i.title}</div>
        </div>
        <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border ${sev.chip} whitespace-nowrap`}>
          {i.severity} · {Math.round(i.impactScore)}
        </span>
      </div>
      <p className="mt-2 text-sm text-cream-muted leading-relaxed pl-4">{i.mechanism}</p>
    </motion.div>
  );
}

function PlanView({ plan }: { plan: any }) {
  return (
    <div className="space-y-6 text-sm">
      <div>
        <div className="label">Priorités</div>
        <ol className="space-y-3 mt-2">
          {plan.top_improvements.map((t: any, i: number) => (
            <li key={i} className="border border-cream/5 rounded-xl p-4 bg-wine-950/30">
              <div className="flex items-baseline gap-2.5">
                <span className="serif-display text-2xl text-champagne">{i + 1}</span>
                <div className="font-medium text-cream">{t.action}</div>
              </div>
              <p className="mt-1.5 text-cream-muted">{t.why_it_matters_for_you}</p>
              <p className="mt-2 text-xs text-cream-dim">Effet attendu : {t.expected_effect} · {t.time_to_try_it}</p>
            </li>
          ))}
        </ol>
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        <Routine title="Routine du soir" items={plan.evening_routine} />
        <Routine title="Routine du matin" items={plan.morning_routine} />
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        <div className="border border-cream/5 rounded-xl p-4 bg-wine-950/30">
          <div className="label">Sieste</div>
          <p className="text-cream/90 mt-1">{plan.nap_strategy}</p>
        </div>
        <div className="border border-cream/5 rounded-xl p-4 bg-wine-950/30">
          <div className="label">Caféine</div>
          <p className="text-cream/90 mt-1">{plan.caffeine_strategy}</p>
        </div>
      </div>
      {plan.caveats?.length > 0 && (
        <div className="text-xs text-cream-dim italic border-l border-champagne/30 pl-3">
          {plan.caveats[0]}
        </div>
      )}
    </div>
  );
}

function Routine({ title, items }: { title: string; items: { time: string; action: string }[] }) {
  return (
    <div className="border border-cream/5 rounded-xl p-4 bg-wine-950/30">
      <div className="label">{title}</div>
      <ul className="space-y-1.5 mt-2">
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
