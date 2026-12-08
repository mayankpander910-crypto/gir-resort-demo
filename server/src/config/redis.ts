import IORedis from 'ioredis';
import { env } from './env';

// Redis is optional: if unavailable, the app still runs (holds fall back to DB expiry job).
let redis: IORedis | null = null;
try {
  redis = new IORedis(env.redisUrl, { lazyConnect: true, maxRetriesPerRequest: 1, enableReadyCheck: false });
  redis.on('error', () => { /* swallow — DB remains source of truth */ });
} catch { redis = null; }

export async function redisGet(key: string): Promise<string | null> {
  if (!redis) return null;
  try { return await redis.get(key); } catch { return null; }
}
export async function redisSetEx(key: string, seconds: number, value: string): Promise<void> {
  if (!redis) return;
  try { await redis.set(key, value, 'EX', seconds); } catch { /* ignore */ }
}
export async function redisDel(key: string): Promise<void> {
  if (!redis) return;
  try { await redis.del(key); } catch { /* ignore */ }
}
export { redis };
