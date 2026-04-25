import { Telegraf, Telegram } from "telegraf";
import { message, callbackQuery } from "telegraf/filters";

export async function setBotCommands(tg: Telegram) {
  await tg.setMyCommands([
    { command: "start", description: "Démarrer / accueil" },
    { command: "score", description: "Voir mes scores" },
    { command: "issues", description: "Problèmes détectés" },
    { command: "plan", description: "Plan personnalisé" },
    { command: "exam", description: "Protocole pré-exam" },
    { command: "log", description: "Logger une nuit" },
    { command: "horaires", description: "Voir / modifier l'emploi du temps" },
    { command: "quiz", description: "Refaire l'onboarding" },
    { command: "cancel", description: "Annuler quiz/log en cours" },
    { command: "reset", description: "Tout effacer" },
    { command: "help", description: "Aide" },
  ]);
}
import { detectIssues } from "../analysis";
import { recommendPlan, structuredAnswer } from "../anthropic";
import { computeExamProtocol } from "../exam";
import { computeScores } from "../scoring";
import { patchStore, readStore } from "../store";
import {
  formatAnswer,
  formatExamProtocol,
  formatIssues,
  formatPlan,
  formatScores,
} from "./format";
import * as log from "./log-flow";
import * as quiz from "./quiz";

export function buildBot(): Telegraf {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN missing in env");
  const bot = new Telegraf(token);

  bot.start(async (ctx) => {
    const has = await quiz.hasProfile();
    if (has) {
      await ctx.replyWithHTML(
        [
          "Salut. Profil déjà en place. Voici ce que je peux faire :",
          "",
          "/score — tes scores actuels",
          "/issues — ce qui plombe ton sommeil",
          "/plan — top 3 priorités + routines",
          "/exam — protocole pré-exam (donne la date/heure ensuite)",
          "/log — logger ta dernière nuit",
          "/quiz — refaire l'onboarding",
          "/reset — tout effacer",
          "",
          "Ou pose une question en texte libre.",
        ].join("\n"),
      );
      return;
    }
    const step = await quiz.startQuiz(ctx.chat.id);
    await ctx.reply(step.q, quiz.keyboardFor(step));
  });

  bot.command("quiz", async (ctx) => {
    const step = await quiz.startQuiz(ctx.chat.id);
    await ctx.reply(step.q, quiz.keyboardFor(step));
  });

  bot.command("reset", async (ctx) => {
    await patchStore(() => ({ logs: [], chatHistory: [] }));
    await quiz.abandon(ctx.chat.id);
    await log.abandon(ctx.chat.id);
    await ctx.reply("Tout effacé. Tape /start pour recommencer.");
  });

  bot.command("cancel", async (ctx) => {
    const wasQuiz = await quiz.isQuizActive(ctx.chat.id);
    const wasLog = await log.isActive(ctx.chat.id);
    await quiz.abandon(ctx.chat.id);
    await log.abandon(ctx.chat.id);
    if (wasQuiz || wasLog) {
      await ctx.reply("Annulé. Tu peux poser une question ou utiliser une commande.");
    } else {
      await ctx.reply("Rien à annuler.");
    }
  });

  bot.command("horaires", async (ctx) => {
    const arg = ctx.message.text.replace(/^\/horaires\s*/i, "").trim();
    if (!arg) {
      const s = await readStore();
      const cur = s.profile?.scheduleNotes;
      return ctx.reply(
        cur
          ? `Tes horaires actuels :\n\n${cur}\n\nPour mettre à jour, tape :\n/horaires <ton emploi du temps en texte libre>`
          : "Pas d'horaires enregistrés. Décris-les en texte libre :\n/horaires Lundi 8h-18h, mardi 10h-17h, ..."
      );
    }
    const s = await readStore();
    if (!s.profile) return ctx.reply("Pas encore de profil. Tape /start.");
    await patchStore((cur) => ({
      ...cur,
      profile: { ...cur.profile!, scheduleNotes: arg, updatedAt: new Date().toISOString() },
    }));
    await ctx.reply("Horaires mis à jour. L'agent en tiendra compte dans toutes les réponses.");
  });

  bot.command("score", async (ctx) => {
    const s = await readStore();
    if (!s.profile) return ctx.reply("Pas encore de profil. Tape /start.");
    const scores = computeScores(s.profile, s.logs);
    await ctx.replyWithHTML(formatScores(scores));
  });

  bot.command("issues", async (ctx) => {
    const s = await readStore();
    if (!s.profile) return ctx.reply("Pas encore de profil. Tape /start.");
    const issues = detectIssues(s.profile, s.logs);
    await ctx.replyWithHTML(formatIssues(issues));
  });

  bot.command("plan", async (ctx) => {
    const s = await readStore();
    if (!s.profile) return ctx.reply("Pas encore de profil. Tape /start.");
    await ctx.sendChatAction("typing");
    const issues = detectIssues(s.profile, s.logs);
    const scores = computeScores(s.profile, s.logs);
    try {
      const plan = await recommendPlan({ profile: s.profile, logs: s.logs, issues, scores });
      await ctx.replyWithHTML(formatPlan(plan));
    } catch (e: any) {
      await ctx.reply(`Erreur LLM : ${e?.message ?? "inconnue"}`);
    }
  });

  bot.command("exam", async (ctx) => {
    const s = await readStore();
    if (!s.profile) return ctx.reply("Pas encore de profil. Tape /start.");
    const arg = ctx.message.text.replace(/^\/exam\s*/, "").trim();
    if (!arg) {
      return ctx.reply(
        "Donne la date et l'heure de l'exam au format ISO ou court.\nEx: /exam 2026-05-12 10:00",
      );
    }
    const iso = parseExamArg(arg);
    if (!iso) return ctx.reply("Format pas compris. Exemple : /exam 2026-05-12 10:00");
    const protocol = computeExamProtocol(s.profile, iso);
    await ctx.replyWithHTML(formatExamProtocol(protocol));
  });

  bot.command("log", async (ctx) => {
    const step = await log.start(ctx.chat.id);
    await ctx.reply(step.q);
  });

  bot.command("help", async (ctx) => {
    await ctx.reply(
      [
        "/score — scores",
        "/issues — problèmes détectés",
        "/plan — plan personnalisé",
        "/exam YYYY-MM-DD HH:MM — protocole exam",
        "/log — logger une nuit",
        "/horaires — voir/modifier ton emploi du temps",
        "/quiz — refaire l'onboarding",
        "/cancel — annuler un /quiz ou /log en cours",
        "/reset — tout effacer",
        "",
        "Texte libre = question au coach.",
      ].join("\n"),
    );
  });

  // Inline keyboard answers (quiz choices)
  bot.on(callbackQuery("data"), async (ctx) => {
    const data = ctx.callbackQuery.data;
    if (!data.startsWith("q:")) return ctx.answerCbQuery();
    if (!(await quiz.isQuizActive(ctx.chat!.id))) return ctx.answerCbQuery();
    await ctx.answerCbQuery();
    const value = data.slice(2);
    await handleQuizAnswer(ctx as any, value);
  });

  // Free text router
  bot.on(message("text"), async (ctx) => {
    const text = ctx.message.text.trim();
    const chatId = ctx.chat.id;
    console.log(`[bot] msg from ${chatId}: ${text.slice(0, 60)}`);

    if (await quiz.isQuizActive(chatId)) {
      console.log(`[bot] → quiz step`);
      return handleQuizAnswer(ctx as any, text);
    }
    if (await log.isActive(chatId)) {
      console.log(`[bot] → log step`);
      return handleLogAnswer(ctx as any, text);
    }
    if (text.startsWith("/")) return; // unknown command, ignore

    // Free question → forward to LLM
    console.log(`[bot] → free text → LLM`);
    await ctx.sendChatAction("typing");
    const s = await readStore();
    const issues = s.profile ? detectIssues(s.profile, s.logs) : [];
    const scores = s.profile ? computeScores(s.profile, s.logs) : null;
    try {
      const answer = await structuredAnswer({
        question: text,
        history: s.chatHistory.slice(-12),
        profile: s.profile,
        logs: s.logs,
        issues,
        scores,
      });
      await ctx.replyWithHTML(formatAnswer(answer));
      const now = new Date().toISOString();
      await patchStore((cur) => ({
        ...cur,
        chatHistory: [
          ...cur.chatHistory,
          { role: "user" as const, content: text, ts: now },
          { role: "assistant" as const, content: JSON.stringify(answer), ts: now },
        ].slice(-40),
      }));
    } catch (e: any) {
      console.error(`[bot] LLM error:`, e);
      await ctx.reply(`Erreur LLM : ${e?.message ?? "inconnue"}`);
    }
  });

  bot.catch((err, ctx) => {
    console.error("[bot error]", err, "update:", ctx.update);
  });

  return bot;
}

async function handleQuizAnswer(ctx: any, value: string) {
  const r = await quiz.recordAnswer(ctx.chat.id, value);
  if (r.kind === "invalid") {
    return ctx.reply(`${r.reason}\n\n${r.step.q}`, quiz.keyboardFor(r.step));
  }
  if (r.kind === "next") {
    return ctx.reply(r.step.q, quiz.keyboardFor(r.step));
  }
  if (r.kind === "done") {
    const s = await readStore();
    const issues = detectIssues(r.profile, s.logs);
    const scores = computeScores(r.profile, s.logs);
    await ctx.replyWithHTML("Profil enregistré. Voici ce que je vois :");
    await ctx.replyWithHTML(formatScores(scores));
    await ctx.replyWithHTML(formatIssues(issues));
    await ctx.reply("Tape /plan pour le plan personnalisé, /log pour logger ta nuit, ou pose une question.");
  }
}

async function handleLogAnswer(ctx: any, value: string) {
  const r = await log.record(ctx.chat.id, value);
  if (r.kind === "invalid") return ctx.reply(`${r.reason}\n\n${r.step.q}`);
  if (r.kind === "next") return ctx.reply(r.step.q);
  if (r.kind === "done") {
    const s = await readStore();
    const scores = s.profile ? computeScores(s.profile, s.logs) : null;
    await ctx.reply("Log enregistré.");
    if (scores) await ctx.replyWithHTML(formatScores(scores));
  }
}

function parseExamArg(arg: string): string | null {
  // Accept "2026-05-12 10:00" or "2026-05-12T10:00"
  const m = arg.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})$/);
  if (!m) return null;
  const d = new Date(`${m[1]}T${m[2]}:00`);
  if (isNaN(d.getTime())) return null;
  return d.toISOString();
}
