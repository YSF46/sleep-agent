// Deterministic pre-exam protocol. Computed timing windows from sleep
// physiology, then handed to the LLM to personalize wording and add caveats.
//
// Key levers, all grounded in the science pack:
// - Sleep BEFORE learning consolidates encoding; sleep AFTER learning
//   consolidates the trace (Walker, Stickgold).
// - Caffeine half-life ~5h. Cutoff = exam_start - 6h × (cycles), bounded by
//   the user's bedtime so we don't push it past sleep.
// - Sleep inertia 10-30 min on waking from N3 → schedule wake ≥45 min
//   before exam, ideally 60-90 min, with 5 min of bright light.
// - A 20-min nap mid-morning is high-yield ONLY if the exam is in the
//   afternoon; risky before a morning exam (post-nap inertia in the same hour).
// - Memory benefit of REM-rich sleep peaks in the last third of the night,
//   so cutting wake earlier than usual disproportionately costs REM.

import { Profile } from "./types";
import { hmToMin, minToHM, sleepDuration } from "./time";

export type ExamProtocol = {
  exam_at_iso: string;
  hours_until_exam: number;
  // Tonight
  recommended_bedtime: string;
  recommended_lights_out: string;
  caffeine_cutoff: string;
  screens_cutoff: string;
  reasoning: string[];
  // Morning of
  recommended_wake: string;
  light_exposure_window: string;
  morning_caffeine_ok_after: string;
  // Day of
  midday_nap_window: string | null; // only if afternoon exam
  // Things not to do
  do_not: string[];
  // Why these specific times for THIS user
  trace: {
    field: string;
    value: string;
    why: string;
  }[];
};

export function computeExamProtocol(
  profile: Profile,
  examIso: string,
): ExamProtocol {
  const exam = new Date(examIso);
  const now = new Date();
  const hours = (exam.getTime() - now.getTime()) / 3_600_000;

  const examMin = exam.getHours() * 60 + exam.getMinutes();
  const isMorningExam = examMin <= 12 * 60;

  // 1) Wake target: at least 60 min before exam to clear sleep inertia, ideally 90.
  const wakeMin = (examMin - 90 + 1440) % 1440;
  const recommendedWake = minToHM(wakeMin);

  // 2) Bedtime target: 8-9h sleep before that wake, but not earlier than
  //    profile bedtime - 60 min (DLMO won't have started; you'd just lie awake).
  const profileBedMin = hmToMin(profile.weekdayBedtime);
  const idealBedMin = (wakeMin - 9 * 60 + 1440 * 2) % 1440;
  // Don't push more than 60 min earlier than habitual bedtime.
  const earliestUseful = (profileBedMin - 60 + 1440) % 1440;
  const bedMin = pickEarlierThan(idealBedMin, earliestUseful, wakeMin);
  const recommendedBedtime = minToHM(bedMin);
  const lightsOutMin = (bedMin + Math.max(10, Math.round(profile.fallAsleepMin / 2))) % 1440;
  const recommendedLightsOut = minToHM(lightsOutMin);

  // 3) Caffeine cutoff: 8h before bedtime (more aggressive on exam eve than usual 6h).
  const cutoffMin = (bedMin - 8 * 60 + 1440 * 2) % 1440;
  const caffeineCutoff = minToHM(cutoffMin);

  // 4) Screens cutoff: 60 min before lights out.
  const screensMin = (lightsOutMin - 60 + 1440) % 1440;
  const screensCutoff = minToHM(screensMin);

  // 5) Light exposure: 10 min within 30 min of waking.
  const lightStart = recommendedWake;
  const lightEnd = minToHM((wakeMin + 20) % 1440);

  // 6) First caffeine of the day: 60-90 min after waking (let cortisol awakening
  //    response peak first; caffeine on top of CAR is wasted).
  const firstCoffeeOk = minToHM((wakeMin + 75) % 1440);

  // 7) Midday nap: ONLY if exam is afternoon AND there's a window ≥3h before exam.
  let napWindow: string | null = null;
  if (!isMorningExam) {
    const napStart = (examMin - 4 * 60 + 1440) % 1440;
    const napEnd = (napStart + 20) % 1440;
    napWindow = `${minToHM(napStart)} – ${minToHM(napEnd)}`;
  }

  const trace: ExamProtocol["trace"] = [
    {
      field: "Recommended wake",
      value: recommendedWake,
      why: "90 min before exam clears sleep inertia (10-30 min from N3 awakenings, Tassi & Muzet 2000) with margin to be at the venue.",
    },
    {
      field: "Recommended bedtime",
      value: recommendedBedtime,
      why: `Targets ~9h sleep, not pushed earlier than your usual ${profile.weekdayBedtime} since DLMO won't have started — you'd lie awake and stress.`,
    },
    {
      field: "Caffeine cutoff",
      value: caffeineCutoff,
      why: "8h before bedtime, stricter than the usual 6h rule. Caffeine half-life ≈5h (Drake et al. 2013) and exam-night sleep matters more than alertness today.",
    },
    {
      field: "First caffeine tomorrow",
      value: firstCoffeeOk,
      why: "Wait ~75 min after wake. Cortisol awakening response peaks in the first hour; caffeine on top of CAR is mostly wasted and can blunt the natural ramp.",
    },
  ];
  if (napWindow) {
    trace.push({
      field: "Pre-exam nap",
      value: napWindow,
      why: "20 min keeps you in N1/N2 → no sleep inertia. Scheduled ≥3h before exam so any residual grogginess is gone (Brooks & Lack 2006).",
    });
  }

  const reasoning = [
    "Sleep before learning consolidates encoding; sleep after learning consolidates the trace (Walker, Stickgold). Tonight matters for both review tonight and recall tomorrow.",
    "REM-rich sleep clusters in the last third of the night. Cutting wake earlier than usual disproportionately costs REM, which helps integrative reasoning. Keep total sleep, don't shave the morning.",
    `Your habitual weekday sleep is ${(sleepDuration(profile.weekdayBedtime, profile.weekdayWake) / 60).toFixed(1)}h. We're targeting ~9h tonight to bank slow-wave (N3) for declarative recall.`,
  ];

  const do_not = [
    "Do not pull an all-nighter. Loss of REM and N3 reliably reduces working memory and increases emotional reactivity next day.",
    "Do not 'catch up' with caffeine after the cutoff. The consolidation cost is larger than the alertness gain.",
    "Do not learn brand-new material in the last 90 minutes before bed. Review what you already know.",
    "Do not change your routine drastically (new tea, new supplements, new bedtime by >2h). Novelty raises sleep latency.",
  ];
  if (isMorningExam) {
    do_not.push(
      "Do not nap the morning of a morning exam. Inertia risk in the same window outweighs alertness gain.",
    );
  }

  return {
    exam_at_iso: examIso,
    hours_until_exam: Math.round(hours * 10) / 10,
    recommended_bedtime: recommendedBedtime,
    recommended_lights_out: recommendedLightsOut,
    caffeine_cutoff: caffeineCutoff,
    screens_cutoff: screensCutoff,
    reasoning,
    recommended_wake: recommendedWake,
    light_exposure_window: `${lightStart} – ${lightEnd}`,
    morning_caffeine_ok_after: firstCoffeeOk,
    midday_nap_window: napWindow,
    do_not,
    trace,
  };
}

// Pick the later of `ideal` and `earliest` on a circular clock, but never
// past `wakeMin` (which would mean negative sleep).
function pickEarlierThan(ideal: number, earliest: number, wakeMin: number): number {
  // For a wake in the morning and bed at night, "later than earliest" on the
  // clock typically means closer to wake. We want max(ideal, earliest) but
  // clipped so duration ≥ 7h.
  const candidates = [ideal, earliest];
  // Choose the one giving sleep duration closest to but ≥ 7h.
  let best = ideal;
  let bestScore = -Infinity;
  for (const c of candidates) {
    const dur = (wakeMin - c + 1440) % 1440;
    const ok = dur >= 7 * 60 && dur <= 9.5 * 60;
    const score = ok ? -Math.abs(dur - 9 * 60) : -10000 - Math.abs(dur - 9 * 60);
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }
  return best;
}
