// Per-chat conversation state with KV persistence in production and in-memory
// Map for local dev. State auto-expires after 30 min of inactivity.

import { hasKV, kvDel, kvGet, kvSet } from "../kv";

const TTL_SECONDS = 30 * 60;
const memory = new Map<string, unknown>();

function key(kind: string, chatId: number) {
  return `sleep-agent:state:${kind}:${chatId}`;
}

export async function getState<T>(kind: string, chatId: number): Promise<T | null> {
  if (hasKV()) {
    return kvGet<T>(key(kind, chatId));
  }
  return (memory.get(key(kind, chatId)) as T) ?? null;
}

export async function setState<T>(kind: string, chatId: number, value: T): Promise<void> {
  if (hasKV()) {
    await kvSet(key(kind, chatId), value, TTL_SECONDS);
    return;
  }
  memory.set(key(kind, chatId), value);
}

export async function clearState(kind: string, chatId: number): Promise<void> {
  if (hasKV()) {
    await kvDel(key(kind, chatId));
    return;
  }
  memory.delete(key(kind, chatId));
}
