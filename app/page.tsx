import Link from "next/link";
import { Reveal, Stagger, StaggerItem } from "@/components/Reveal";

export default function Home() {
  return (
    <div className="space-y-16 pt-4">
      <Reveal>
        <section className="relative overflow-hidden card p-8 sm:p-12">
          <div className="relative z-10 max-w-2xl">
            <div className="text-[10px] uppercase tracking-[0.25em] text-champagne mb-5">
              Sleep · Recovery · Focus
            </div>
            <h1 className="serif-display text-4xl sm:text-6xl leading-[1.05] text-cream">
              Du sommeil de <span className="italic text-champagne">qualité</span>,
              <br />
              pas du conseil <span className="italic text-cream-muted">générique</span>.
            </h1>
            <p className="mt-6 text-cream-muted text-base sm:text-lg max-w-xl leading-relaxed">
              Un agent qui diagnostique ton sommeil, t'explique le mécanisme et
              te donne des actions à faire ce soir. Construit autour de la
              biologie du sommeil adolescent — pas de salades pour adultes.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/onboarding" className="btn-primary">Commencer</Link>
              <Link href="/dashboard" className="btn-ghost">Voir le dashboard</Link>
            </div>
          </div>
          {/* candle glow */}
          <div className="pointer-events-none absolute -top-32 -right-32 w-[28rem] h-[28rem] rounded-full bg-champagne/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-40 -left-20 w-[24rem] h-[24rem] rounded-full bg-wine-700/30 blur-3xl" />
        </section>
      </Reveal>

      <Stagger gap={0.08}>
        <div className="grid md:grid-cols-3 gap-5">
          {FEATURES.map((f) => (
            <StaggerItem key={f.title}>
              <article className="card-soft h-full hover:border-champagne/30 transition-colors duration-500">
                <div className="text-[10px] uppercase tracking-[0.18em] text-champagne mb-3">{f.eyebrow}</div>
                <h3 className="serif-display text-2xl text-cream mb-2">{f.title}</h3>
                <p className="text-sm text-cream-muted leading-relaxed">{f.body}</p>
              </article>
            </StaggerItem>
          ))}
        </div>
      </Stagger>

      <Reveal delay={0.1}>
        <section className="card-soft text-sm text-cream-muted">
          <span className="text-cream font-medium">Honnêteté.</span>{" "}
          MVP, pas dispositif médical. Ne remplace pas une clinique du sommeil
          en cas d'apnée suspectée, narcolepsie, ou insomnie chronique.
        </section>
      </Reveal>
    </div>
  );
}

const FEATURES = [
  {
    eyebrow: "Diagnose",
    title: "Détecte",
    body:
      "Règles déterministes : privation, jet-lag du week-end, café tardif, sieste qui inverse, écrans, latence longue.",
  },
  {
    eyebrow: "Explain",
    title: "Explique",
    body:
      "Chaque conseil arrive avec son mécanisme physiologique, sourcé sur des études nommées — pas de slop.",
  },
  {
    eyebrow: "Adapt",
    title: "S'adapte",
    body:
      "Tes logs quotidiens nourrissent les scores et le contexte de l'agent. Plus tu loggues, plus c'est précis.",
  },
];
