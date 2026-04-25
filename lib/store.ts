import { promises as fs } from "fs";
import path from "path";
import { StoreShape } from "./types";
import { hasKV, kvGet, kvSet } from "./kv";

const STORE_PATH = path.join(process.cwd(), "data", "store.json");
const KV_KEY = "sleep-agent:store";

const empty: StoreShape = { logs: [], chatHistory: [] };

export async function readStore(): Promise<StoreShape> {
  if (hasKV()) {
    const v = await kvGet<unknown>(KV_KEY);
    if (!v) return empty;
    try {
      return StoreShape.parse(v);
    } catch {
      return empty;
    }
  }
  try {
    const raw = await fs.readFile(STORE_PATH, "utf-8");
    return StoreShape.parse(JSON.parse(raw));
  } catch {
    return empty;
  }
}

export async function writeStore(s: StoreShape): Promise<void> {
  if (hasKV()) {
    await kvSet(KV_KEY, s);
    return;
  }
  await fs.mkdir(path.dirname(STORE_PATH), { recursive: true });
  await fs.writeFile(STORE_PATH, JSON.stringify(s, null, 2), "utf-8");
}

export async function patchStore(
  patch: (s: StoreShape) => StoreShape | Promise<StoreShape>,
): Promise<StoreShape> {
  const cur = await readStore();
  const next = await patch(cur);
  await writeStore(next);
  return next;
}
