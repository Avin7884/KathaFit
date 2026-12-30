import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import {
  registrationSchema, loginSchema, publicUser, cookieName, cookieOptions,
  sessionMaxAgeMs, hashPassword, verifyPassword, issueSession, readSession, getSessionCookie
} from './auth.mjs';
import { googleEnabled, createGoogleFlow, readGoogleFlow, googleCookie, googleCookieOptions,
  flowMaxAgeMs, cookieValue, googleRedirect, exchangeGoogleCode, resolveGoogleUser, ExistingAccountError } from './google.mjs';

export function createApp({ prisma, config }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: config.frontendOrigin, credentials: true }));
  app.use(express.json({ limit: '16kb' }));
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.get('origin') !== config.frontendOrigin) {
      return res.status(403).json({ message: 'Request origin not allowed.' });
    }
    next();
  });

  // Development/single-process throttle; replace with shared storage for deployment.
  const attempts = new Map();
  function throttle(req, res, next) {
    const now = Date.now();
    for (const [key, entry] of attempts) {
      if (entry.until <= now) attempts.delete(key);
    }
    const key = req.ip || 'unknown';
    const entry = attempts.get(key) || { count: 0, until: now + 15 * 60 * 1000 };
    if (entry.count >= 15) {
      res.set('Retry-After', String(Math.ceil((entry.until - now) / 1000)));
      return res.status(429).json({ message: 'Too many authentication attempts.' });
    }
    if (!attempts.has(key) && attempts.size >= 10000) {
      return res.status(429).json({ message: 'Please try again later.' });
    }
    entry.count++;
    attempts.set(key, entry);
    next();
  }

  async function requireUser(req, res, next) {
    const userId = readSession(getSessionCookie(req.headers.cookie), config.secret);
    if (!userId) return res.status(401).json({ message: 'Please log in.' });
    const user = await prisma.user.findUnique({ where: { id: userId }, select: publicUser });
    if (!user) return res.status(401).json({ message: 'Please log in.' });
    req.user = user;
    next();
  }
  function requireAdmin(req, res, next) {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ message: 'Admin access required.' });
    next();
  }

  app.get('/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ status: 'ok', database: 'connected' });
    } catch {
      res.status(503).json({ status: 'unavailable', database: 'disconnected' });
    }
  });

  app.post('/auth/register', throttle, async (req, res) => {
    const result = registrationSchema.safeParse(req.body);
    if (!result.success) return res.status(400).json({ message: 'Invalid name, email or password.' });
    const { name, email, password } = result.data;
    try {
      const user = await prisma.user.create({
        data: { name, email, passwordHash: await hashPassword(password), role: 'CUSTOMER' },
        select: publicUser
      });
      return res.status(201).json({ user });
    } catch (error) {
      if (error?.code === 'P2002') return res.status(409).json({ message: 'Email already registered.' });
      throw error;
    }
  });

  // Fixed, valid dummy bcrypt hash prevents a cheap missing-user timing distinction.
  const dummyHashPromise = hashPassword('not-a-real-user-password');
  app.post('/auth/login', throttle, async (req, res) => {
    const result = loginSchema.safeParse(req.body);
    if (!result.success) return res.status(401).json({ message: 'Invalid email or password.' });
    const { email, password } = result.data;
    const user = await prisma.user.findUnique({ where: { email }, select: { ...publicUser, passwordHash: true } });
    const valid = await verifyPassword(password, user?.passwordHash || await dummyHashPromise);
    if (!user?.passwordHash || !valid) return res.status(401).json({ message: 'Invalid email or password.' });
    const { passwordHash: _hash, ...safeUser } = user;
    res.cookie(cookieName, issueSession(user.id, config.secret), {
      ...cookieOptions(config.secureCookies), maxAge: sessionMaxAgeMs
    });
    return res.json({ user: safeUser });
  });

  app.get('/auth/google/status', (_req, res) => res.json({ enabled: googleEnabled(config) }));

  app.get('/auth/google', throttle, (req, res) => {
    const mode = req.query.mode === 'register' ? 'register' : 'login';
    if (!googleEnabled(config)) return res.redirect(googleRedirect(config, mode, 'unavailable'));
    const flow = createGoogleFlow(config, mode);
    res.cookie(googleCookie, flow.cookie, { ...googleCookieOptions(config.secureCookies), maxAge: flowMaxAgeMs });
    return res.redirect(flow.url);
  });

  app.get('/auth/google/callback', async (req, res) => {
    const flow = readGoogleFlow(cookieValue(req.headers.cookie, googleCookie), config.secret);
    res.clearCookie(googleCookie, googleCookieOptions(config.secureCookies));
    const mode = flow?.mode || 'login';
    if (!googleEnabled(config)) return res.redirect(googleRedirect(config, mode, 'unavailable'));
    if (!flow || typeof req.query.state !== 'string' || req.query.state !== flow.state) {
      return res.redirect(googleRedirect(config, mode, 'invalid'));
    }
    if (req.query.error) return res.redirect(googleRedirect(config, mode, 'cancelled'));
    if (typeof req.query.code !== 'string' || !req.query.code) return res.redirect(googleRedirect(config, mode, 'invalid'));
    try {
      const identity = await exchangeGoogleCode(req.query.code, flow, config);
      const user = await resolveGoogleUser(prisma, identity);
      res.cookie(cookieName, issueSession(user.id, config.secret), {
        ...cookieOptions(config.secureCookies), maxAge: sessionMaxAgeMs
      });
      return res.redirect(new URL(user.role === 'ADMIN' ? '/admin' : '/catalogue', config.frontendOrigin).toString());
    } catch (error) {
      if (error instanceof ExistingAccountError) return res.redirect(googleRedirect(config, mode, 'existing'));
      console.error('Google authentication failed:', error.name);
      return res.redirect(googleRedirect(config, mode, 'failed'));
    }
  });

  app.get('/auth/me', requireUser, (req, res) => res.json({ user: req.user }));
  app.post('/auth/logout', (_req, res) => {
    res.clearCookie(cookieName, cookieOptions(config.secureCookies));
    res.status(204).end();
  });

  app.get('/admin/overview', requireUser, requireAdmin, async (_req, res) => {
    const [customers, products, orders, bodyProfiles, latestUsers] = await prisma.$transaction([
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.product.count(),
      prisma.order.count(),
      prisma.bodyProfile.count(),
      prisma.user.findMany({
        orderBy: { createdAt: 'desc' }, take: 8,
        select: publicUser
      })
    ]);
    res.json({ customers, products, orders, bodyProfiles, latestUsers });
  });

  app.use((_req, res) => res.status(404).json({ message: 'Endpoint not found.' }));
  app.use((error, _req, res, _next) => {
    if (error.status === 400 || error.status === 413) {
      return res.status(error.status).json({ message: 'Invalid request.' });
    }
    console.error('Request failed:', error.code || error.name);
    res.status(500).json({ message: 'Unable to complete the request.' });
  });
  return app;
}
