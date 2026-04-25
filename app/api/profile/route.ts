import { NextRequest, NextResponse } from "next/server";
import { ProfileSchema } from "@/lib/types";
import { patchStore, readStore } from "@/lib/store";

export async function GET() {
  const s = await readStore();
  return NextResponse.json({ profile: s.profile ?? null });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const now = new Date().toISOString();
  const parsed = ProfileSchema.safeParse({
    ...body,
    createdAt: body.createdAt ?? now,
    updatedAt: now,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const next = await patchStore((s) => ({ ...s, profile: parsed.data }));
  return NextResponse.json({ profile: next.profile });
}
