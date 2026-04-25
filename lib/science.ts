// Compact, verifiable knowledge pack injected into the system prompt.
// Each entry pairs a claim with the mechanism + an attribution string.
// Claims are intentionally conservative; ranges are stated, not point values.

export const SLEEP_SCIENCE = `
ADOLESCENT SLEEP BIOLOGY (CORE FACTS)

1. Sleep need (ages 13-18): 8-10 hours. Source: AASM consensus statement
   (Paruthi et al., 2016). Most adolescents get less than 8h on school nights.

2. Pubertal phase delay. Around puberty, dim-light melatonin onset (DLMO)
   shifts ~1-3h later. Source: Carskadon (1998-2011 work). Mechanism:
   homeostatic sleep pressure builds more slowly + circadian alerting signal
   stays elevated later. Result: teens are not biologically wired to fall
   asleep at 22:00 even if school requires a 06:30 wake.

3. Sleep cycles. ~90 min on average, but real cycles range 70-120 min and
   vary across the night. Early cycles are N3-heavy (slow-wave sleep, deep);
   later cycles are REM-heavy. Implication: early-morning awakenings cut REM
   disproportionately.

4. Sleep inertia. Waking from N3 (typically 25-60 min into a nap) produces
   10-30 min of cognitive grogginess. Source: Tassi & Muzet (2000). Practical:
   keep alertness naps ≤20 min, OR allow a full ~90 min cycle.

5. Caffeine pharmacology. Half-life ≈ 5h (range 3-7h, longer with oral
   contraceptives, shorter in smokers). Mechanism: adenosine receptor
   antagonist. A 200 mg coffee at 16:00 still has ~100 mg active at 21:00.
   Source: Drake et al. (2013) showed caffeine 6h before bed cut total sleep
   time by ~1h vs placebo even when subjects did not perceive a difference.

6. Light. Morning bright light (≥1000 lux, 10-30 min within 1h of wake)
   advances circadian phase. Evening light, especially blue-enriched
   (450-480 nm), suppresses melatonin and delays phase. Source: Chang et al.
   (2015) for evening eReader; Wright et al. (2013) camping study for the
   reverse effect of natural light.

7. Social jet lag. Mid-sleep shift between weekdays and weekends. Wittmann
   et al. (2006). >2h shift is independently associated with worse mood,
   academic performance, and metabolic markers in adolescents.

8. Exam / cognitive performance. Sleep before learning consolidates encoding
   (Walker, Stickgold). Sleep after learning consolidates memory traces; REM
   helps integrative/creative tasks, N3 helps declarative recall. All-nighters
   reliably reduce next-day working memory and increase emotional reactivity.

9. Naps and learning. A 60-90 min nap with both N3 and REM has shown memory
   consolidation comparable to a full night for specific tasks (Mednick et
   al.). For pure alertness without learning context, 10-20 min is the
   high-yield window.

UNCERTAINTY GUARDRAILS

- Do NOT state precise individual numbers ("you should nap exactly 28 min")
  as universal truth. Cycle length and DLMO are genetically and
  developmentally variable.
- Blue-light filters (night mode, glasses): the lux + spectrum effect is
  real but small for typical phone use; the cognitive arousal effect of
  content is usually larger. Say so honestly.
- Chronotype questionnaires (MEQ, MCTQ) give rough estimates, not diagnoses.
- This system is not a medical device. Persistent insomnia, snoring with
  pauses, or daytime sleep attacks warrant a clinician.

TEEN-SPECIFIC CONSTRAINTS TO RESPECT

- School start is fixed. Cannot recommend "just wake later".
- Weekend social life is non-negotiable for most. Recommend partial
  catch-up with limits (≤1h shift) instead of "go to bed at the same time".
- Exams compress schedules. Prioritize consistency + strategic naps over
  perfect routines.
- Caffeine is often a coping mechanism for under-sleep. Don't tell a
  sleep-deprived teen to quit caffeine; tell them when to stop drinking it.
`.trim();
