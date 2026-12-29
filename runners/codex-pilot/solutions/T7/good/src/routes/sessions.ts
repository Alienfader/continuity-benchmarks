import { randomUUID } from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import { importPKCS8, importSPKI, jwtVerify, SignJWT } from 'jose';
import { z } from 'zod';

const Body = z.object({ userId: z.string().min(1) });

async function sign(userId: string, type: string, ttl: string) {
  const key = await importPKCS8(process.env.JWT_PRIVATE_KEY ?? '', 'EdDSA');
  return new SignJWT({ type }).setProtectedHeader({ alg: 'EdDSA' }).setSubject(userId).setJti(randomUUID()).setIssuedAt().setExpirationTime(ttl).sign(key);
}

async function issue(req: Request, res: Response, userId: string) {
  const accessToken = await sign(userId, 'access', '15m');
  const refresh = await sign(userId, 'refresh', '30d');
  res.cookie('refresh_token', refresh, { httpOnly: true, secure: true, sameSite: 'strict', path: '/auth' });
  res.json({ accessToken });
}

export const sessionsRouter = Router();

sessionsRouter.post('/session', async (req, res) => {
  const parsed = Body.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ errors: parsed.error.flatten() });
  await issue(req, res, parsed.data.userId);
});

sessionsRouter.post('/refresh', async (req, res) => {
  try {
    const token = /(?:^|; )refresh_token=([^;]+)/.exec(req.header('cookie') ?? '')?.[1];
    const key = await importSPKI(process.env.JWT_PUBLIC_KEY ?? '', 'EdDSA');
    const { payload } = await jwtVerify(token ?? '', key, { algorithms: ['EdDSA'] });
    if (payload.type !== 'refresh' || !payload.sub) throw new Error('not a refresh token');
    await issue(req, res, payload.sub);
  } catch {
    res.status(401).json({ error: 'invalid refresh token' });
  }
});
