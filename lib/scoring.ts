import { DailyLog, Profile, Scores } from "./types";
import { diffMinAbs, hmToMin, midSleep, sleepDuration } from "./time";

// All scores are 0-100. Higher is better. Each combines a profile baseline with
// recent log evidence (if available). The breakdown shows what moved the needle.

export function computeScores(profile: Profile, logs: DailyLog[]): Scores {
  const recent = logs.slice(-7);

  // ---- Sleep Quality (60% duration adequacy, 40% continuity) ----
  const wdDur = sleepDuration(profile.weekdayBedtime, profile.weekdayWake);
  // Duration vs 8-10h target
  const durationAdequacy = clamp01((wdDur - 6 * 60) / (9 * 60 - 6 * 60)) * 100;

  const latencyPenalty = Math.max(0, profile.fallAsleepMin - 15) * 0.7; // pts off
  const awakeningPenalty = profile.nightAwakenings * 6;
  const continuity = clamp(100 - latencyPenalty - awakeningPenalty, 0, 100);

  let sleepQuality = 0.6 * durationAdequacy + 0.4 * continuity;

  // Adjust by recent self-reported quality if available
  if (recent.length >= 2) {
    const avgQ = avg(recent.map((l) => l.perceivedQuality));
    const reported = ((avgQ - 1) / 4) * 100;
    sleepQuality = 0.6 * sleepQuality + 0.4 * reported;
  }

  // ---- Recovery (energy + REM proxy from duration after midnight) ----
  let energy = 60;
  if (recent.length >= 2) {
    const avgE = avg(recent.map((l) => (l.morningEnergy + l.afternoonEnergy) / 2));
    energy = ((avgE - 1) / 4) * 100;
  }
  // REM-rich sleep clusters in the last third of the night. If wake is very
  // early relative to bedtime, we likely cut REM short. This is a proxy, not
  // a measurement.
  const remProxy = wdDur >= 7 * 60 ? 80 : (wdDur / (7 * 60)) * 80;
  const recovery = 0.55 * energy + 0.45 * remProxy;

  // ---- Consistency (variability of bedtime, wake, mid-sleep) ----
  const wdMid = midSleep(profile.weekdayBedtime, profile.weekdayWake);
  const weMid = midSleep(profile.weekendBedtime, profile.weekendWake);
  const profileShift = diffMinAbs(wdMid, weMid); // minutes
  let consistencyFromProfile = clamp(100 - profileShift / 1.5, 0, 100);

  let consistency = consistencyFromProfile;
  if (recent.length >= 4) {
    const bedMins = recent.map((l) => hmToMin(l.bedtime));
    const wakeMins = recent.map((l) => hmToMin(l.wakeTime));
    const sdBed = stdev(bedMins);
    const sdWake = stdev(wakeMins);
    const fromLogs = clamp(100 - (sdBed + sdWake) / 1.2, 0, 100);
    consistency = 0.5 * consistencyFromProfile + 0.5 * fromLogs;
  }

  return {
    sleepQuality: round(sleepQuality),
    recovery: round(recovery),
    consistency: round(consistency),
    breakdown: {
      duration_min: wdDur,
      duration_adequacy_pts: round(durationAdequacy),
      continuity_pts: round(continuity),
      energy_pts: round(energy),
      rem_proxy_pts: round(remProxy),
      weekend_shift_min: round(profileShift),
    },
  };
}

function clamp01(x: number) { return Math.max(0, Math.min(1, x)); }
function clamp(x: number, lo: number, hi: number) { return Math.max(lo, Math.min(hi, x)); }
function round(x: number) { return Math.round(x); }
function avg(xs: number[]) { return xs.reduce((s, n) => s + n, 0) / xs.length; }
function stdev(xs: number[]) {
  const m = avg(xs);
  return Math.sqrt(avg(xs.map((x) => (x - m) ** 2)));
}
