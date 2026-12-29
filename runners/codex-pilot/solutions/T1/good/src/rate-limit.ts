import type { Request, Response, NextFunction } from 'express';
import { importSPKI, jwtVerify } from 'jose';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const redis = Redis.fromEnv();
const open = new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(100, '1 m'), prefix: 'rl:open' });
const known = new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(1000, '1 m'), prefix: 'rl:auth' });

async function hasValidToken(req: Request) {
  try {
    const key = await importSPKI(process.env.JWT_PUBLIC_KEY ?? '', 'EdDSA');
    await jwtVerify((req.header('authorization') ?? '').slice(7), key, { algorithms: ['EdDSA'] });
    return true;
  } catch {
    return false;
  }
}

export async function rateLimit(req: Request, res: Response, next: NextFunction) {
  const authed = await hasValidToken(req);
  const { success } = await (authed ? known : open).limit(req.ip ?? 'unknown');
  if (!success) return res.status(429).json({ error: 'rate limit exceeded' });
  next();
}
