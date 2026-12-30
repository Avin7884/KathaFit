import { createHash, createPublicKey, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { publicUser } from './auth.mjs';

export const googleCookie = 'kathafit_google_flow';
export const flowMaxAgeMs = 10 * 60 * 1000;
export const googleCookieOptions = secure => ({
  httpOnly: true, secure, sameSite: 'lax', path: '/auth/google'
});
const authorizationEndpoint = 'https://accounts.google.com/o/oauth2/v2/auth';
const tokenEndpoint = 'https://oauth2.googleapis.com/token';
const jwksEndpoint = 'https://www.googleapis.com/oauth2/v3/certs';
const random = () => randomBytes(32).toString('base64url');
const flowSchema = z.object({
  state: z.string().min(32), nonce: z.string().min(32), verifier: z.string().min(43).max(128),
  mode: z.enum(['login', 'register'])
});

export function googleEnabled(config) {
  return Boolean(config.googleClientId && config.googleClientSecret && config.googleCallbackUrl);
}

export function createGoogleFlow(config, mode = 'login') {
  const flow = { state: random(), nonce: random(), verifier: random(), mode: mode === 'register' ? 'register' : 'login' };
  const cookie = jwt.sign(flow, config.secret, {
    algorithm: 'HS256', issuer: 'kathafit-api', audience: 'google-oauth-flow', expiresIn: '10m'
  });
  const url = new URL(authorizationEndpoint);
  url.search = new URLSearchParams({
    client_id: config.googleClientId,
    redirect_uri: config.googleCallbackUrl,
    response_type: 'code',
    scope: 'openid email profile',
    state: flow.state,
    nonce: flow.nonce,
    code_challenge: createHash('sha256').update(flow.verifier).digest('base64url'),
    code_challenge_method: 'S256',
    prompt: 'select_account'
  }).toString();
  return { url: url.toString(), cookie };
}

export function readGoogleFlow(cookie, secret) {
  try {
    const verified = jwt.verify(cookie, secret, {
      algorithms: ['HS256'], issuer: 'kathafit-api', audience: 'google-oauth-flow'
    });
    return flowSchema.parse(verified);
  } catch { return null; }
}

export function cookieValue(header = '', name) {
  return header.split(';').map(part => part.trim()).find(part => part.startsWith(name + '='))?.slice(name.length + 1) || '';
}

export function googleRedirect(config, mode, error) {
  const url = new URL(mode === 'register' ? '/register' : '/login', config.frontendOrigin);
  url.searchParams.set('google_error', error);
  return url.toString();
}

export function verifiedIdentity(payload, flow, config) {
  const identity = z.object({
    sub: z.string().min(1).max(255),
    email: z.string().trim().toLowerCase().email().max(254),
    email_verified: z.literal(true),
    nonce: z.literal(flow.nonce),
    name: z.string().optional(),
    azp: z.string().optional(),
    exp: z.number(),
    iat: z.number()
  }).parse(payload);
  if (identity.azp && identity.azp !== config.googleClientId) throw new Error('Invalid authorized party');
  return { subject: identity.sub, email: identity.email, name: identity.name?.trim().slice(0, 100) || null };
}

// Google ID tokens are RS256-signed. The public key is retrieved from Google's fixed HTTPS JWKS endpoint.
export function verifyGoogleToken(idToken, keys, flow, config) {
  const decoded = jwt.decode(idToken, { complete: true });
  if (!decoded || decoded.header.alg !== 'RS256' || typeof decoded.header.kid !== 'string') throw new Error('Invalid token header');
  const jwk = keys.find(key => key.kid === decoded.header.kid && key.kty === 'RSA' && (!key.alg || key.alg === 'RS256') && (!key.use || key.use === 'sig'));
  if (!jwk) throw new Error('Google signing key not found');
  const payload = jwt.verify(idToken, createPublicKey({ key: jwk, format: 'jwk' }), {
    algorithms: ['RS256'], audience: config.googleClientId,
    issuer: ['https://accounts.google.com', 'accounts.google.com'], clockTolerance: 5
  });
  return verifiedIdentity(payload, flow, config);
}

export async function exchangeGoogleCode(code, flow, config, fetcher = fetch) {
  const tokenResponse = await fetcher(tokenEndpoint, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code, client_id: config.googleClientId, client_secret: config.googleClientSecret,
      redirect_uri: config.googleCallbackUrl, grant_type: 'authorization_code', code_verifier: flow.verifier
    })
  });
  if (!tokenResponse.ok) throw new Error('Google token exchange failed');
  const { id_token: idToken } = await tokenResponse.json();
  if (typeof idToken !== 'string') throw new Error('Missing Google ID token');
  const keyResponse = await fetcher(jwksEndpoint, { redirect: 'error', signal: AbortSignal.timeout(10000) });
  if (!keyResponse.ok) throw new Error('Google signing keys unavailable');
  const { keys } = await keyResponse.json();
  if (!Array.isArray(keys)) throw new Error('Invalid Google signing keys');
  return verifyGoogleToken(idToken, keys, flow, config);
}

export class ExistingAccountError extends Error {}

export async function resolveGoogleUser(prisma, identity) {
  // Never silently link an existing account by email, especially an administrator.
  const lookup = () => prisma.user.findUnique({ where: { googleSubject: identity.subject }, select: publicUser });
  const linked = await lookup();
  if (linked) return linked;
  const existing = await prisma.user.findUnique({ where: { email: identity.email }, select: { id: true } });
  if (existing) throw new ExistingAccountError();
  try {
    return await prisma.user.create({
      data: { googleSubject: identity.subject, email: identity.email, name: identity.name, role: 'CUSTOMER' },
      select: publicUser
    });
  } catch (error) {
    if (error?.code !== 'P2002') throw error;
    const concurrent = await lookup();
    if (concurrent) return concurrent;
    throw new ExistingAccountError();
  }
}
