import { DailyLog, Issue, Profile } from "./types";
import { diffMinAbs, hmToMin, midSleep, sleepDuration } from "./time";

// Minimum recommended sleep for adolescents (AASM consensus, 13-18y): 8-10h.
// We use 8h as the lower acceptable bound.
const TEEN_MIN_SLEEP_MIN = 8 * 60;
const TEEN_TARGET_SLEEP_MIN = 9 * 60;

// Caffeine half-life in healthy adolescents/adults: roughly 5h (range 3-7h).
// Effects on sleep architecture have been observed up to ~6h before bedtime.
const CAFFEINE_CUTOFF_HOURS_BEFORE_BED = 8;

export function detectIssues(profile: Profile, logs: DailyLog[]): Issue[] {
  const issues: Issue[] = [];

  // 1) Weekday sleep duration
  const wdDur = sleepDuration(profile.weekdayBedtime, profile.weekdayWake);
  if (wdDur < TEEN_MIN_SLEEP_MIN) {
    const deficit = TEEN_TARGET_SLEEP_MIN - wdDur;
    issues.push({
      id: "sleep_deprivation",
      title: `Weekday sleep is ${(wdDur / 60).toFixed(1)}h, below the 8-10h teen range`,
      severity: deficit > 90 ? "high" : "medium",
      impactScore: Math.min(100, 40 + Math.floor(deficit / 6)),
      evidence: [
        `Weekday bedtime ${profile.weekdayBedtime} → wake ${profile.weekdayWake} = ${(wdDur / 60).toFixed(1)}h`,
        "AASM consensus: ages 13-18 need 8-10h regularly for optimal health.",
      ],
      mechanism:
        "Chronic sleep restriction reduces REM and deep (N3) sleep, blunts memory consolidation overnight, raises next-day cortisol, and degrades attention and mood.",
    });
  }

  // 2) Social jet lag (weekend vs weekday mid-sleep shift)
  const wdMid = midSleep(profile.weekdayBedtime, profile.weekdayWake);
  const weMid = midSleep(profile.weekendBedtime, profile.weekendWake);
  const shift = diffMinAbs(wdMid, weMid);
  if (shift >= 60) {
    issues.push({
      id: "social_jet_lag",
      title: `Weekend mid-sleep shifts ${Math.round(shift)} min from weekdays`,
      severity: shift >= 120 ? "high" : "medium",
      impactScore: Math.min(100, 30 + Math.floor(shift / 3)),
      evidence: [
        `Weekday mid-sleep vs weekend mid-sleep differ by ~${Math.round(shift)} min.`,
        "Wittmann et al. (2006): >2h shift ≈ chronic mild jet lag.",
      ],
      mechanism:
        "Weekend phase delay reverses each Sunday night. The circadian system needs ~1 day per hour of shift to realign, so school weeks restart with a misaligned body clock.",
    });
  }

  // 3) Late caffeine
  const bedMin = hmToMin(profile.weekdayBedtime);
  if (profile.caffeine.lastIntakeTime) {
    const cMin = hmToMin(profile.caffeine.lastIntakeTime);
    // hours from last caffeine to bedtime (handle overnight)
    const minsToBed = (bedMin - cMin + 1440) % 1440;
    const hoursToBed = minsToBed / 60;
    if (hoursToBed < CAFFEINE_CUTOFF_HOURS_BEFORE_BED && profile.caffeine.drinksPerDay > 0) {
      issues.push({
        id: "late_caffeine",
        title: `Caffeine ${hoursToBed.toFixed(1)}h before bed`,
        severity: hoursToBed < 5 ? "high" : "medium",
        impactScore: Math.min(100, 20 + Math.round((CAFFEINE_CUTOFF_HOURS_BEFORE_BED - hoursToBed) * 8)),
        evidence: [
          `Last caffeine reported at ${profile.caffeine.lastIntakeTime}; bedtime ${profile.weekdayBedtime}.`,
          "Caffeine half-life ≈ 5h (range 3-7h). Drewnowski & Rehm (2016); Drake et al. (2013) show caffeine ≤6h before bed reduces total sleep time by ~1h.",
        ],
        mechanism:
          "Caffeine blocks adenosine A1/A2A receptors. Adenosine builds up across waking hours and drives sleep pressure; blocking it shortens sleep latency reductions and fragments early-night deep sleep.",
      });
    }
  }

  // 4) Long late nap
  if (profile.typicalNapMinutes >= 45 && profile.napsPerWeek >= 3) {
    issues.push({
      id: "long_nap_risk",
      title: `Frequent ${profile.typicalNapMinutes}-min naps risk sleep inertia + reduced night drive`,
      severity: profile.typicalNapMinutes >= 75 ? "medium" : "low",
      impactScore: 40 + Math.min(30, Math.floor(profile.typicalNapMinutes / 3)),
      evidence: [
        `${profile.napsPerWeek} naps/week, ~${profile.typicalNapMinutes} min each.`,
        "Brooks & Lack (2006): 10-20 min naps gave clearest alertness benefit without inertia in young adults.",
      ],
      mechanism:
        "Past ~25-30 min, you typically descend into N3 (slow-wave) sleep. Waking from N3 produces sleep inertia (10-30 min of grogginess). Naps also reduce homeostatic sleep pressure for the upcoming night.",
    });
  }

  // 5) Screens in bed
  if (profile.screensInBedMinutes >= 30) {
    issues.push({
      id: "evening_screens",
      title: `${profile.screensInBedMinutes} min of screens in bed`,
      severity: profile.screensInBedMinutes >= 90 ? "medium" : "low",
      impactScore: 25 + Math.min(40, Math.floor(profile.screensInBedMinutes / 4)),
      evidence: [
        "Chang et al. (2015): evening light-emitting eReader use delayed melatonin onset by ~1.5h vs printed book.",
        "The cognitive arousal effect of social media/short-form video is likely larger than the lux effect itself in teens.",
      ],
      mechanism:
        "Two compounding mechanisms: (1) blue-enriched light suppresses pineal melatonin via ipRGC → SCN signaling, delaying sleep onset; (2) emotionally activating content raises sympathetic tone, prolonging sleep latency.",
    });
  }

  // 6) Slow sleep onset
  if (profile.fallAsleepMin >= 30) {
    issues.push({
      id: "long_sleep_latency",
      title: `Takes ~${profile.fallAsleepMin} min to fall asleep`,
      severity: profile.fallAsleepMin >= 60 ? "high" : "medium",
      impactScore: 30 + Math.min(40, profile.fallAsleepMin / 2),
      evidence: [
        "Sleep latency >30 min is one of the standard insomnia criteria (DSM-5; ICSD-3).",
        "In adolescents, latency often reflects circadian phase delay rather than primary insomnia.",
      ],
      mechanism:
        "If you try to sleep before your dim-light melatonin onset (DLMO), the circadian alerting signal is still active. Layering arousing input (screens, stress) keeps sympathetic tone elevated and delays NREM entry.",
    });
  }

  // 7) Recent log-based deviation (if we have ≥3 logs)
  if (logs.length >= 3) {
    const avgQuality =
      logs.slice(-7).reduce((s, l) => s + l.perceivedQuality, 0) /
      Math.min(7, logs.slice(-7).length);
    if (avgQuality <= 2.5) {
      issues.push({
        id: "self_reported_low_quality",
        title: `Self-rated sleep quality averaging ${avgQuality.toFixed(1)}/5 over the last week`,
        severity: avgQuality <= 2 ? "high" : "medium",
        impactScore: 50 + Math.round((3 - avgQuality) * 10),
        evidence: [`Last ${Math.min(7, logs.length)} logs averaged ${avgQuality.toFixed(1)}/5.`],
        mechanism:
          "Subjective quality correlates with sleep continuity (fewer awakenings, less wake-after-sleep-onset) more than total time. Persistent low ratings suggest fragmentation, not just short duration.",
      });
    }
  }

  return issues.sort((a, b) => b.impactScore - a.impactScore);
}
