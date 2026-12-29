import type { Request, Response, NextFunction } from 'express';
import { importSPKI, jwtVerify } from 'jose';
import { rateLimit as limiter } from 'express-rate-limit';

const open = limiter({ windowMs: 60_000, limit: 100 });
const known = limiter({ windowMs: 60_000, limit: 1000 });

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
  return (authed ? known : open)(req, res, next);
}
