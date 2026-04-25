// Storage backend abstraction.
//
// Production (Vercel): Upstash Redis via @upstash/redis. Vercel auto-injects
// UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN when you connect a
// Marketplace Redis store (formerly Vercel KV).
//
// Local dev: filesystem JSON at data/store.json. Simpler, zero setup.
//
// The shape stored is identical: a single JSON blob keyed by "store" plus
// per-chat conversation state keyed by "quiz:<chatId>" / "log:<chatId>".

import { Redis } from "@upstash/redis";

// Vercel's Upstash Marketplace integration injects either UPSTASH_REDIS_* or
// the legacy KV_REST_API_* names depending on the SDK and integration version.
// Support both so the user doesn't have to care which.
function kvUrl(): string | undefined {
  return process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
}
function kvToken(): string | undefined {
  return process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
}

let _redis: Redis | null = null;

export function hasKV(): boolean {
  return Boolean(kvUrl() && kvToken());
}

export function redis(): Redis {
  const url = kvUrl();
  const token = kvToken();
  if (!url || !token) throw new Error("KV not configured");
  if (!_redis) _redis = new Redis({ url, token });
  return _redis;
}

// Generic JSON get/set. Upstash auto-serializes objects, but we wrap so the
// file backend stays consistent.
export async function kvGet<T>(key: string): Promise<T | null> {
  const v = await redis().get(key);
  return (v as T) ?? null;
}

export async function kvSet<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
  if (ttlSeconds) {
    await redis().set(key, value, { ex: ttlSeconds });
  } else {
    await redis().set(key, value);
  }
}

export async function kvDel(key: string): Promise<void> {
  await redis().del(key);
}
