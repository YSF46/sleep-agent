// Telegram webhook endpoint for production (Vercel).
//
// Local dev still uses polling via `npm run bot`.
// Set the webhook to <DEPLOY_URL>/api/telegram-webhook?secret=<TELEGRAM_WEBHOOK_SECRET>
// after deploy. The secret query param is verified to drop random callers.

import { NextRequest, NextResponse } from "next/server";
import { Telegraf } from "telegraf";
import { buildBot } from "@/lib/telegram/bot";

export const runtime = "nodejs"; // Telegraf needs Node, not Edge.
export const dynamic = "force-dynamic";

let _bot: Telegraf | null = null;
function bot() {
  if (!_bot) _bot = buildBot();
  return _bot;
}

export async function POST(req: NextRequest) {
  const url = new URL(req.url);
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (expected && url.searchParams.get("secret") !== expected) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const update = await req.json();
  try {
    await bot().handleUpdate(update);
  } catch (e: any) {
    console.error("[webhook] error", e);
    return NextResponse.json({ ok: false, error: e?.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

// GET probe so you can curl the URL after deploy to confirm it's live.
export async function GET() {
  return NextResponse.json({
    ok: true,
    hint: "POST Telegram updates here. Set TELEGRAM_WEBHOOK_SECRET in env and pass ?secret=… on the webhook URL.",
  });
}
