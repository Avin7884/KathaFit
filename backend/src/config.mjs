import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });

export const config = {
  databaseUrl: process.env.DATABASE_URL,
  secret: process.env.AUTH_SECRET,
  frontendOrigin: process.env.FRONTEND_ORIGIN || 'http://localhost:3000',
  port: Number(process.env.PORT || 3001),
  host: process.env.HOST || '127.0.0.1',
  secureCookies: process.env.NODE_ENV === 'production',
  googleClientId: process.env.GOOGLE_CLIENT_ID,
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET,
  googleCallbackUrl: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:3001/auth/google/callback'
};

export function requireConfig() {
  if (!config.databaseUrl) throw new Error('DATABASE_URL is required in the root .env file.');
  if (!config.secret || config.secret.length < 32 || config.secret.startsWith('replace-with')) {
    throw new Error('AUTH_SECRET must be a random secret of at least 32 characters.');
  }
}
