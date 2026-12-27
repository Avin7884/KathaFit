import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';

const email = z.string().trim().toLowerCase().email().max(254);
const password = z.string().min(8).refine(value => Buffer.byteLength(value, 'utf8') <= 72,
  'Password cannot exceed 72 UTF-8 bytes.');

export const registrationSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email,
  password
});
export const loginSchema = z.object({
  email,
  password: z.string().min(1).refine(value => Buffer.byteLength(value, 'utf8') <= 72)
});
export const publicUser = { id: true, name: true, email: true, role: true, createdAt: true };
export const cookieName = 'kathafit_session';
export const cookieOptions = secure => ({ httpOnly: true, secure, sameSite: 'lax', path: '/' });
export const sessionMaxAgeMs = 60 * 60 * 1000;
export const hashPassword = value => bcrypt.hash(value, 12);
export const verifyPassword = (value, hash) => bcrypt.compare(value, hash);

export function issueSession(userId, secret) {
  return jwt.sign({}, secret, {
    subject: userId, issuer: 'kathafit-api', audience: 'kathafit-web',
    expiresIn: '1h', algorithm: 'HS256'
  });
}
export function readSession(token, secret) {
  try {
    const claims = jwt.verify(token, secret, {
      algorithms: ['HS256'], issuer: 'kathafit-api', audience: 'kathafit-web'
    });
    return typeof claims.sub === 'string' ? claims.sub : null;
  } catch {
    return null;
  }
}
export function getSessionCookie(header = '') {
  const match = header.split(';').map(part => part.trim()).find(part => part.startsWith(cookieName + '='));
  return match?.slice(cookieName.length + 1) || '';
}
