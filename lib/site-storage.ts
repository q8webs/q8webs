import "server-only";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { dirname, resolve } from "node:path";
import { defaults, parseSettings, type Settings } from "./assistant-settings";

const key = "q8webs:assistant:v1";
const limits = new Map<string, { until: number; count: number }>();

function redisConfigured() {
  if (Boolean(process.env.UPSTASH_REDIS_REST_URL) !== Boolean(process.env.UPSTASH_REDIS_REST_TOKEN)) {
    throw new Error("Incomplete storage configuration");
  }
  return Boolean(process.env.UPSTASH_REDIS_REST_URL);
}

async function redis(command: (string | number)[]) {
  const response = await fetch(process.env.UPSTASH_REDIS_REST_URL!, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error("Storage unavailable");
  const data = await response.json();
  if (data.error) throw new Error("Storage command failed");
  return data.result;
}

function settingsPath() {
  return resolve(process.env.Q8_SETTINGS_FILE || ".q8-data/assistant.json");
}

export async function getSettings(): Promise<Settings> {
  if (redisConfigured()) {
    const saved = await redis(["GET", key]);
    return saved === null ? defaults : parseSettings(JSON.parse(saved));
  }
  if (process.env.VERCEL) return defaults;
  try {
    return parseSettings(JSON.parse(await readFile(settingsPath(), "utf8")));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return defaults;
    throw error;
  }
}

export async function publishSettings(settings: Settings) {
  const contents = JSON.stringify(settings);
  if (redisConfigured()) {
    await redis(["SET", key, contents]);
    return;
  }
  if (process.env.VERCEL) throw new Error("Configure persistent storage first");
  const path = settingsPath();
  const temporary = `${path}.${randomUUID()}.tmp`;
  await mkdir(dirname(path), { recursive: true });
  try {
    await writeFile(temporary, contents, { flag: "wx", mode: 0o600 });
    await rename(temporary, path);
  } finally {
    await rm(temporary, { force: true });
  }
}

export async function allowRequest(bucket: string, limit: number, seconds: number) {
  if (redisConfigured()) {
    const window = Math.floor(Date.now() / (seconds * 1000));
    const count = await redis([
      "EVAL",
      "local count = redis.call('INCR', KEYS[1]); if count == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]); end; return count",
      1, `${key}:limit:${bucket}:${window}`, seconds,
    ]);
    return typeof count === "number" && count <= limit;
  }
  const now = Date.now();
  const existing = limits.get(bucket);
  if (!existing || existing.until <= now) {
    limits.set(bucket, { until: now + seconds * 1000, count: 1 });
    return true;
  }
  return ++existing.count <= limit;
}
