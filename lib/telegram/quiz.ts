import { Markup } from "telegraf";
import { Profile, ProfileSchema } from "../types";
import { patchStore, readStore } from "../store";
import { clearState, getState, setState } from "./state";

type Step =
  | { key: string; q: string; type: "choice"; options: { label: string; value: string }[] }
  | { key: string; q: string; type: "time" }
  | { key: string; q: string; type: "number"; min?: number; max?: number };

export const STEPS: Step[] = [
  {
    key: "ageRange",
    q: "Salut. On va régler ton sommeil. ~10 questions, 2 min. Ta tranche d'âge ?",
    type: "choice",
    options: [
      { label: "14-15", value: "14-15" },
      { label: "16-17", value: "16-17" },
      { label: "18", value: "18" },
    ],
  },
  { key: "weekdayBedtime", q: "À quelle heure tu te couches en semaine ? (HH:MM, ex: 23:30)", type: "time" },
  { key: "weekdayWake", q: "Et heure de réveil en semaine ?", type: "time" },
  { key: "weekendBedtime", q: "Coucher le week-end ?", type: "time" },
  { key: "weekendWake", q: "Réveil le week-end ?", type: "time" },
  { key: "fallAsleepMin", q: "Combien de minutes pour t'endormir, en gros ?", type: "number", min: 0, max: 180 },
  { key: "nightAwakenings", q: "Tu te réveilles combien de fois par nuit ?", type: "number", min: 0, max: 10 },
  {
    key: "caffeine.drinksPerDay",
    q: "Caféine : combien de boissons par jour ? (café, thé, énergisant, soda)",
    type: "number",
    min: 0,
    max: 10,
  },
  { key: "caffeine.lastIntakeTime", q: "Heure de ta dernière dose habituelle ? (HH:MM, ou 00:00 si jamais)", type: "time" },
  {
    key: "caffeine.type",
    q: "Plutôt quel type ?",
    type: "choice",
    options: [
      { label: "Aucun", value: "none" },
      { label: "Thé", value: "tea" },
      { label: "Café", value: "coffee" },
      { label: "Énergisant", value: "energy_drink" },
      { label: "Soda", value: "soda" },
      { label: "Mix", value: "mixed" },
    ],
  },
  { key: "napsPerWeek", q: "Combien de siestes par semaine ?", type: "number", min: 0, max: 14 },
  { key: "typicalNapMinutes", q: "Sieste typique, durée en minutes ?", type: "number", min: 0, max: 180 },
  { key: "screensInBedMinutes", q: "Combien de minutes d'écran AU LIT avant de dormir ?", type: "number", min: 0, max: 300 },
  { key: "schedule.schoolStart", q: "Heure de début des cours ?", type: "time" },
  {
    key: "schedule.examPeriod",
    q: "Tu es en période d'exam ?",
    type: "choice",
    options: [
      { label: "Oui", value: "true" },
      { label: "Non", value: "false" },
    ],
  },
  {
    key: "goal",
    q: "Et ton objectif principal ?",
    type: "choice",
    options: [
      { label: "Plus d'énergie", value: "more_energy" },
      { label: "Mieux focus en cours", value: "better_focus_in_class" },
      { label: "Performance exam", value: "exam_performance" },
      { label: "M'endormir plus vite", value: "fall_asleep_faster" },
      { label: "Pas crevé le matin", value: "stop_being_tired_in_morning" },
      { label: "Fix jet-lag week-end", value: "fix_weekend_jetlag" },
    ],
  },
];

type QuizState = { stepIdx: number; data: Record<string, any> };

export async function startQuiz(chatId: number): Promise<Step> {
  await setState<QuizState>("quiz", chatId, { stepIdx: 0, data: {} });
  return STEPS[0];
}

export async function isQuizActive(chatId: number): Promise<boolean> {
  return Boolean(await getState<QuizState>("quiz", chatId));
}

export async function abandon(chatId: number): Promise<void> {
  await clearState("quiz", chatId);
}

export async function recordAnswer(
  chatId: number,
  rawValue: string,
): Promise<
  | { kind: "next"; step: Step }
  | { kind: "invalid"; reason: string; step: Step }
  | { kind: "done"; profile: Profile }
> {
  const cur = await getState<QuizState>("quiz", chatId);
  if (!cur) throw new Error("no_active_quiz");
  const step = STEPS[cur.stepIdx];
  const parsed = coerce(step, rawValue.trim());
  if (parsed === null) {
    return { kind: "invalid", reason: invalidReason(step), step };
  }
  setNested(cur.data, step.key, parsed);
  cur.stepIdx += 1;
  if (cur.stepIdx >= STEPS.length) {
    await clearState("quiz", chatId);
    const now = new Date().toISOString();
    const merge = {
      caffeine: { drinksPerDay: 0, lastIntakeTime: undefined, type: "none" },
      schedule: { schoolStart: "08:00", examPeriod: false, extracurricularsAfter18: false },
      ...cur.data,
      createdAt: now,
      updatedAt: now,
    };
    const profile = ProfileSchema.parse(merge);
    await patchStore((s) => ({ ...s, profile }));
    return { kind: "done", profile };
  }
  await setState<QuizState>("quiz", chatId, cur);
  return { kind: "next", step: STEPS[cur.stepIdx] };
}

function coerce(step: Step, raw: string): any {
  if (step.type === "choice") {
    const match = step.options.find((o) => o.value === raw || o.label.toLowerCase() === raw.toLowerCase());
    if (!match) return null;
    return step.key === "schedule.examPeriod" ? match.value === "true" : match.value;
  }
  if (step.type === "time") {
    if (!/^\d{2}:\d{2}$/.test(raw)) return null;
    const [h, m] = raw.split(":").map(Number);
    if (h < 0 || h > 23 || m < 0 || m > 59) return null;
    return raw;
  }
  if (step.type === "number") {
    const n = Number(raw);
    if (!Number.isFinite(n)) return null;
    const i = Math.round(n);
    if (step.min !== undefined && i < step.min) return null;
    if (step.max !== undefined && i > step.max) return null;
    return i;
  }
  return null;
}

function invalidReason(step: Step): string {
  if (step.type === "time") return "Format attendu : HH:MM (ex: 23:30).";
  if (step.type === "number") return `Donne un nombre entre ${step.min ?? 0} et ${step.max ?? "∞"}.`;
  return "Choisis une des options.";
}

function setNested(obj: any, path: string, value: any) {
  const parts = path.split(".");
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    cur[parts[i]] = cur[parts[i]] ?? {};
    cur = cur[parts[i]];
  }
  cur[parts.at(-1)!] = value;
}

export function keyboardFor(step: Step) {
  if (step.type !== "choice") return undefined;
  const rows = step.options.map((o) => [Markup.button.callback(o.label, `q:${o.value}`)]);
  return Markup.inlineKeyboard(rows);
}

export async function hasProfile(): Promise<boolean> {
  const s = await readStore();
  return Boolean(s.profile);
}
