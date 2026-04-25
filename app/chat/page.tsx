"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Reveal } from "@/components/Reveal";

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
  "Pourquoi je suis crevé même après 8h ?",
  "Sieste 20 min ou 90 min avant un exam ?",
  "Café à 17h, c'est trop tard ?",
  "Comment fix le dimanche soir ?",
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
    setHistory((h) => [...h, { role: "user", content: question } as any]);
    setQ("");
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ question }),
    });
    setLoading(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setErr(j.error ?? "Erreur");
      return;
    }
    const { answer } = await res.json();
    setHistory((h) => [...h, { role: "assistant", content: JSON.stringify(answer) } as any]);
  }

  return (
    <div className="space-y-6">
      <Reveal>
        <div>
          <div className="text-[10px] uppercase tracking-[0.25em] text-champagne mb-2">Coach</div>
          <h1 className="serif-display text-4xl text-cream">Une question ?</h1>
        </div>
      </Reveal>

      <Reveal delay={0.1}>
        <div className="card min-h-[360px] space-y-4">
          {history.length === 0 && (
            <div className="text-sm text-cream-muted">
              Pose ce que tu veux sur ton sommeil, tes siestes, la caféine, ou ton focus. Quelques exemples :
              <div className="mt-4 flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <motion.button
                    key={s}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.97 }}
                    className="btn-ghost text-xs"
                    onClick={() => ask(s)}
                  >
                    {s}
                  </motion.button>
                ))}
              </div>
            </div>
          )}
          <AnimatePresence initial={false}>
            {history.map((t, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              >
                <Bubble turn={t} />
              </motion.div>
            ))}
          </AnimatePresence>
          {loading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-1.5 text-sm text-cream-dim"
            >
              <Dot delay={0} />
              <Dot delay={0.15} />
              <Dot delay={0.3} />
              <span className="ml-2">Réflexion…</span>
            </motion.div>
          )}
          <div ref={endRef} />
        </div>
      </Reveal>

      {err && <p className="text-sm text-rose-300">{err}</p>}

      <form
        className="flex gap-2 sticky bottom-4"
        onSubmit={(e) => { e.preventDefault(); ask(q); }}
      >
        <input
          className="input"
          placeholder="Pose ta question…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button className="btn-primary" disabled={loading}>{loading ? "…" : "Envoyer"}</button>
      </form>
    </div>
  );
}

function Dot({ delay }: { delay: number }) {
  return (
    <motion.span
      animate={{ opacity: [0.2, 1, 0.2] }}
      transition={{ duration: 1.2, repeat: Infinity, delay, ease: "easeInOut" }}
      className="w-1.5 h-1.5 rounded-full bg-champagne"
    />
  );
}

function Bubble({ turn }: { turn: Turn }) {
  if (turn.role === "user") {
    return (
      <div className="border border-cream/10 rounded-xl px-4 py-3 bg-cream/5 text-sm text-cream max-w-[85%] ml-auto">
        {turn.content}
      </div>
    );
  }
  let answer: Answer | null = null;
  try { answer = JSON.parse(turn.content); } catch {}
  if (!answer) return <div className="text-sm">{turn.content}</div>;

  const conf = answer.confidence === "high" ? "text-emerald-300" : answer.confidence === "medium" ? "text-champagne" : "text-rose-300";

  return (
    <div className="border border-champagne/20 rounded-2xl bg-wine-850/60 backdrop-blur p-5 text-sm space-y-4 shadow-glow">
      <p className="serif-display text-lg text-cream leading-snug">{answer.direct_answer}</p>
      <p className="text-cream-muted leading-relaxed">{answer.explanation}</p>
      <div className="text-cream/95 border-l-2 border-champagne/50 pl-3 italic">
        {answer.personalized_insight}
      </div>
      <div>
        <div className="label">Action</div>
        <ul className="space-y-1.5 mt-1">
          {answer.action_steps.map((a, i) => (
            <li key={i} className="flex gap-2.5 text-cream/95">
              <span className="text-champagne shrink-0">▸</span>
              <span>{a}</span>
            </li>
          ))}
        </ul>
      </div>
      {answer.caveats?.length ? (
        <div className="text-xs text-cream-dim italic">
          {answer.caveats[0]}
        </div>
      ) : null}
      <div className={`text-[10px] uppercase tracking-wider ${conf}`}>· confiance {answer.confidence}</div>
    </div>
  );
}
