import { NextRequest, NextResponse } from "next/server";
import { DailyLogSchema } from "@/lib/types";
import { patchStore, readStore } from "@/lib/store";

export async function GET() {
  const s = await readStore();
  return NextResponse.json({ logs: s.logs });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = DailyLogSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const next = await patchStore((s) => {
    const filtered = s.logs.filter((l) => l.date !== parsed.data.date);
    return { ...s, logs: [...filtered, parsed.data].sort((a, b) => a.date.localeCompare(b.date)) };
  });
  return NextResponse.json({ logs: next.logs });
}
