import { createClient, RedisClientType } from 'redis';

let redisClient: RedisClientType | null = null;

export async function connectRedis(): Promise<RedisClientType> {
  const url = process.env.REDIS_URL || 'redis://localhost:6379';

  redisClient = createClient({ url }) as RedisClientType;

  redisClient.on('error', (err) => console.error('Redis error:', err));
  redisClient.on('connect', () => console.log('✅ Redis connected'));
  redisClient.on('reconnecting', () => console.warn('Redis reconnecting...'));

  await redisClient.connect();
  return redisClient;
}

export function getRedisClient(): RedisClientType {
  if (!redisClient) {
    throw new Error('Redis client not initialized. Call connectRedis() first.');
  }
  return redisClient;
}

// ─── Redis Key Helpers ───────────────────────────────────────────────────────
export const RedisKeys = {
  jobStatus: (jobId: string) => `job:status:${jobId}`,
  paper: (assignmentId: string) => `paper:${assignmentId}`,
  assignments: () => 'assignments:list',
};

// ─── Job State Management ────────────────────────────────────────────────────
export async function setJobStatus(
  jobId: string,
  status: string,
  data?: Record<string, unknown>
): Promise<void> {
  const client = getRedisClient();
  const payload = JSON.stringify({ status, ...data, updatedAt: Date.now() });
  await client.setEx(RedisKeys.jobStatus(jobId), 3600, payload); // 1h TTL
}

export async function getJobStatus(jobId: string): Promise<Record<string, unknown> | null> {
  const client = getRedisClient();
  const data = await client.get(RedisKeys.jobStatus(jobId));
  return data ? JSON.parse(data) : null;
}

export async function cachePaper(
  assignmentId: string,
  paper: unknown
): Promise<void> {
  const client = getRedisClient();
  const payload = JSON.stringify(paper);
  await client.setEx(RedisKeys.paper(assignmentId), 86400, payload); // 24h TTL
}

export async function getCachedPaper(
  assignmentId: string
): Promise<unknown | null> {
  const client = getRedisClient();
  const data = await client.get(RedisKeys.paper(assignmentId));
  return data ? JSON.parse(data) : null;
}

export async function invalidatePaperCache(assignmentId: string): Promise<void> {
  const client = getRedisClient();
  await client.del(RedisKeys.paper(assignmentId));
}
