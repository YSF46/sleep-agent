import { DailyLog, DailyLogSchema } from "../types";
import { patchStore } from "../store";
import { clearState, getState, setState } from "./state";

type Step = { key: keyof DailyLog | "lastCaffeineTime"; q: string; type: "time" | "number"; min?: number; max?: number };

const today = () => new Date().toISOString().slice(0, 10);

const STEPS: Step[] = [
  { key: "bedtime", q: "Heure à laquelle tu t'es couché hier soir ? (HH:MM)", type: "time" },
  { key: "wakeTime", q: "Heure de réveil ce matin ?", type: "time" },
  { key: "fellAsleepMin", q: "Minutes pour t'endormir ?", type: "number", min: 0, max: 180 },
  { key: "awakenings", q: "Réveils dans la nuit ?", type: "number", min: 0, max: 10 },
  { key: "napMinutes", q: "Sieste hier (en min, 0 si pas de sieste) ?", type: "number", min: 0, max: 180 },
  { key: "caffeineMg", q: "Caféine totale aujourd'hui en mg ? (1 expresso ≈ 80mg, redbull ≈ 80mg, café filtre ≈ 100mg)", type: "number", min: 0, max: 800 },
  { key: "lastCaffeineTime", q: "Heure de ta dernière dose de caféine ? (00:00 si rien)", type: "time" },
  { key: "screensInBedMin", q: "Minutes d'écran AU LIT hier soir ?", type: "number", min: 0, max: 300 },
  { key: "morningEnergy", q: "Énergie ce matin de 1 à 5 ?", type: "number", min: 1, max: 5 },
  { key: "afternoonEnergy", q: "Énergie cet après-midi de 1 à 5 ?", type: "number", min: 1, max: 5 },
  { key: "perceivedQuality", q: "Qualité perçue du sommeil de 1 à 5 ?", type: "number", min: 1, max: 5 },
];

type LogState = { stepIdx: number; data: Record<string, any> };

export async function start(chatId: number): Promise<Step> {
  await setState<LogState>("log", chatId, { stepIdx: 0, data: { date: today() } });
  return STEPS[0];
}

export async function isActive(chatId: number): Promise<boolean> {
  return Boolean(await getState<LogState>("log", chatId));
}

export async function abandon(chatId: number): Promise<void> {
  await clearState("log", chatId);
}

export async function record(
  chatId: number,
  raw: string,
): Promise<
  | { kind: "next"; step: Step }
  | { kind: "invalid"; reason: string; step: Step }
  | { kind: "done"; log: DailyLog }
> {
  const cur = await getState<LogState>("log", chatId);
  if (!cur) throw new Error("no_active_log");
  const step = STEPS[cur.stepIdx];
  const v = coerce(step, raw.trim());
  if (v === null) {
    const reason = step.type === "time" ? "Format HH:MM attendu." : `Nombre entre ${step.min ?? 0} et ${step.max ?? "∞"}.`;
    return { kind: "invalid", reason, step };
  }
  cur.data[step.key as string] = v;
  cur.stepIdx += 1;
  if (cur.stepIdx >= STEPS.length) {
    await clearState("log", chatId);
    const payload = { ...cur.data };
    if (payload.lastCaffeineTime === "00:00") delete payload.lastCaffeineTime;
    const log = DailyLogSchema.parse(payload);
    await patchStore((s) => {
      const filtered = s.logs.filter((l) => l.date !== log.date);
      return { ...s, logs: [...filtered, log].sort((a, b) => a.date.localeCompare(b.date)) };
    });
    return { kind: "done", log };
  }
  await setState<LogState>("log", chatId, cur);
  return { kind: "next", step: STEPS[cur.stepIdx] };
}

function coerce(step: Step, raw: string): any {
  if (step.type === "time") {
    return /^\d{2}:\d{2}$/.test(raw) ? raw : null;
  }
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  const i = Math.round(n);
  if (step.min !== undefined && i < step.min) return null;
  if (step.max !== undefined && i > step.max) return null;
  return i;
}
