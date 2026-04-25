import Link from "next/link";

export default function Home() {
  return (
    <div className="space-y-8">
      <section className="card">
        <h1 className="text-3xl font-semibold tracking-tight">
          Sleep optimization for students.
        </h1>
        <p className="mt-3 text-white/70 max-w-2xl">
          A structured agent that diagnoses your sleep, explains the mechanism,
          and gives you actions you can do tonight. Built around adolescent
          sleep biology, not generic adult advice.
        </p>
        <div className="mt-5 flex gap-2">
          <Link href="/onboarding" className="btn-primary">Start onboarding</Link>
          <Link href="/dashboard" className="btn-ghost">View dashboard</Link>
        </div>
      </section>

      <section className="grid md:grid-cols-3 gap-4">
        <div className="card">
          <div className="text-xs uppercase tracking-wide text-accent">Diagnose</div>
          <p className="mt-2 text-sm text-white/70">
            Deterministic rules detect deprivation, social jet lag, late
            caffeine, long naps, and slow sleep onset.
          </p>
        </div>
        <div className="card">
          <div className="text-xs uppercase tracking-wide text-accent">Explain</div>
          <p className="mt-2 text-sm text-white/70">
            Every recommendation comes with the physiological mechanism,
            grounded in named research.
          </p>
        </div>
        <div className="card">
          <div className="text-xs uppercase tracking-wide text-accent">Adapt</div>
          <p className="mt-2 text-sm text-white/70">
            Daily logs feed back into your scores and the agent's
            personalization context window.
          </p>
        </div>
      </section>

      <section className="card text-sm text-white/60">
        <strong className="text-white/80">Honest caveat:</strong> this is an
        MVP. It is not a medical device. It will not replace a sleep clinic for
        suspected apnea, narcolepsy, or chronic insomnia.
      </section>
    </div>
  );
}
