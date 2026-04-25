// Long-running Telegram bot. Run with:
//   npm run bot
// Reads TELEGRAM_BOT_TOKEN and ANTHROPIC_API_KEY from .env.local.

import * as dotenv from "dotenv";
import path from "path";

// Load .env then .env.local with override so that empty parent-shell values
// don't shadow real keys (Claude Code sets empty ANTHROPIC_* vars for safety).
dotenv.config({ path: path.join(process.cwd(), ".env"), override: true });
dotenv.config({ path: path.join(process.cwd(), ".env.local"), override: true });

import { buildBot } from "../lib/telegram/bot";

async function main() {
  if (!process.env.TELEGRAM_BOT_TOKEN) {
    console.error("Missing TELEGRAM_BOT_TOKEN in .env.local");
    process.exit(1);
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    console.warn("⚠️  No ANTHROPIC_API_KEY — chat & plan commands will fail.");
  }
  const bot = buildBot();

  // Set the bot's command list so /score etc. autocomplete in Telegram.
  await bot.telegram.setMyCommands([
    { command: "start", description: "Démarrer / accueil" },
    { command: "score", description: "Voir mes scores" },
    { command: "issues", description: "Problèmes détectés" },
    { command: "plan", description: "Plan personnalisé" },
    { command: "exam", description: "Protocole pré-exam" },
    { command: "log", description: "Logger une nuit" },
    { command: "quiz", description: "Refaire l'onboarding" },
    { command: "reset", description: "Tout effacer" },
    { command: "help", description: "Aide" },
  ]);

  console.log("[bot] launching polling…");
  await bot.launch();
  console.log("[bot] running. Ctrl+C to stop.");

  process.once("SIGINT", () => bot.stop("SIGINT"));
  process.once("SIGTERM", () => bot.stop("SIGTERM"));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
