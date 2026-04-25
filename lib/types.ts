import { z } from "zod";

export const HHMM = z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM (24h)");

export const ProfileSchema = z.object({
  name: z.string().min(1).max(40).optional(),
  ageRange: z.enum(["14-15", "16-17", "18"]),
  weekdayBedtime: HHMM,
  weekdayWake: HHMM,
  weekendBedtime: HHMM,
  weekendWake: HHMM,
  fallAsleepMin: z.number().int().min(0).max(180),
  nightAwakenings: z.number().int().min(0).max(10),
  caffeine: z.object({
    drinksPerDay: z.number().int().min(0).max(10),
    lastIntakeTime: HHMM.optional(),
    type: z.enum(["none", "tea", "coffee", "energy_drink", "soda", "mixed"]),
  }),
  napsPerWeek: z.number().int().min(0).max(14),
  typicalNapMinutes: z.number().int().min(0).max(180),
  screensInBedMinutes: z.number().int().min(0).max(300),
  schedule: z.object({
    schoolStart: HHMM,
    examPeriod: z.boolean(),
    extracurricularsAfter18: z.boolean(),
  }),
  // Free-text weekly schedule the user can write in natural language.
  // Injected into every prompt so the agent knows the actual constraints
  // (early classes, evening commitments, DSTs, sport, weekend hours).
  scheduleNotes: z.string().max(2000).optional(),
  goal: z.enum([
    "more_energy",
    "better_focus_in_class",
    "exam_performance",
    "fall_asleep_faster",
    "stop_being_tired_in_morning",
    "fix_weekend_jetlag",
  ]),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Profile = z.infer<typeof ProfileSchema>;

export const DailyLogSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  bedtime: HHMM,
  wakeTime: HHMM,
  fellAsleepMin: z.number().int().min(0).max(180),
  awakenings: z.number().int().min(0).max(10),
  napMinutes: z.number().int().min(0).max(180),
  caffeineMg: z.number().int().min(0).max(800),
  lastCaffeineTime: HHMM.optional(),
  screensInBedMin: z.number().int().min(0).max(300),
  morningEnergy: z.number().int().min(1).max(5),
  afternoonEnergy: z.number().int().min(1).max(5),
  perceivedQuality: z.number().int().min(1).max(5),
  notes: z.string().max(500).optional(),
});
export type DailyLog = z.infer<typeof DailyLogSchema>;

export const IssueSchema = z.object({
  id: z.string(),
  title: z.string(),
  severity: z.enum(["low", "medium", "high"]),
  impactScore: z.number().min(0).max(100),
  evidence: z.array(z.string()),
  mechanism: z.string(),
});
export type Issue = z.infer<typeof IssueSchema>;

export const ScoresSchema = z.object({
  sleepQuality: z.number().min(0).max(100),
  recovery: z.number().min(0).max(100),
  consistency: z.number().min(0).max(100),
  breakdown: z.record(z.string(), z.number()),
});
export type Scores = z.infer<typeof ScoresSchema>;

export const StructuredAnswerSchema = z.object({
  direct_answer: z.string(),
  explanation: z.string(),
  personalized_insight: z.string(),
  action_steps: z.array(z.string()).min(1).max(6),
  confidence: z.enum(["high", "medium", "low"]),
  caveats: z.array(z.string()).optional(),
});
export type StructuredAnswer = z.infer<typeof StructuredAnswerSchema>;

export const StoreShape = z.object({
  profile: ProfileSchema.optional(),
  logs: z.array(DailyLogSchema).default([]),
  chatHistory: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
        ts: z.string(),
      }),
    )
    .default([]),
});
export type StoreShape = z.infer<typeof StoreShape>;
