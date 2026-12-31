import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, createHash } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { createGoogleFlow, readGoogleFlow, verifyGoogleToken, resolveGoogleUser, ExistingAccountError, exchangeGoogleCode } from '../src/google.mjs';

const config = { secret: 'a'.repeat(40), googleClientId: 'client-id', googleClientSecret: 'client-secret',
  googleCallbackUrl: 'http://localhost:3001/auth/google/callback', frontendOrigin: 'http://localhost:3000' };
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'test-key', alg: 'RS256', use: 'sig' };

test('authorization uses PKCE, state and a signed, expiring nonce cookie', () => {
  const { url, cookie } = createGoogleFlow(config, 'register');
  const flow = readGoogleFlow(cookie, config.secret);
  const query = new URL(url).searchParams;
  assert.equal(flow.mode, 'register');
  assert.equal(query.get('state'), flow.state);
  assert.equal(query.get('nonce'), flow.nonce);
  assert.equal(query.get('code_challenge'), createHash('sha256').update(flow.verifier).digest('base64url'));
  assert.equal(readGoogleFlow(cookie, 'b'.repeat(40)), null);
  assert.equal(query.has('client_secret'), false);
});

const makeToken = (flow, overrides = {}, options = {}) =>
  jwt.sign({ sub:'google-subject', email:'EMAIL@example.com', email_verified:true, nonce:flow.nonce, name:'Google User', ...overrides },
    privateKey, { algorithm:'RS256', keyid:'test-key', issuer:'https://accounts.google.com', audience:config.googleClientId, expiresIn:'5m', ...options });

test('valid ID token accepted, wrong audience, nonce, unverifiable email and expired token rejected', () => {
  const flow = readGoogleFlow(createGoogleFlow(config).cookie, config.secret);
  assert.deepEqual(verifyGoogleToken(makeToken(flow), [jwk], flow, config),
    { subject:'google-subject', email:'email@example.com', name:'Google User' });
  for (const token of [
    makeToken(flow,{ nonce:'wrong' }), makeToken(flow,{ email_verified:false }),
    makeToken(flow,{}, { audience:'wrong' }), makeToken(flow,{}, { expiresIn:-60 }),
    makeToken(flow,{}, { issuer:'https://example.com' }), makeToken(flow,{ azp:'other-client' })
  ]) assert.throws(() => verifyGoogleToken(token,[jwk],flow,config));
  assert.throws(() => verifyGoogleToken(makeToken(flow),[],flow,config));
});

test('token exchange uses PKCE and verifies the returned ID token', async () => {
  const flow = readGoogleFlow(createGoogleFlow(config).cookie, config.secret);
  const calls = [];
  const fetcher = async (url, options) => {
    calls.push([url,options]);
    return { ok:true,json:async () => calls.length === 1 ? { id_token:makeToken(flow) } : { keys:[jwk] } };
  };
  const identity = await exchangeGoogleCode('code',flow,config,fetcher);
  assert.equal(identity.subject,'google-subject');
  assert.equal(calls[0][1].body.get('code_verifier'),flow.verifier);
  assert.equal(calls[0][1].body.get('redirect_uri'),config.googleCallbackUrl);
});

test('Google creates CUSTOMER accounts and reuses only the stable linked subject', async () => {
  const identity = { subject:'google-subject',email:'email@example.com',name:'Google User' };
  const created = [];
  const prisma = { user: {
    findUnique:async ({where}) => where.googleSubject ? created.find(user=>user.googleSubject===where.googleSubject) : undefined,
    create:async ({data}) => { const user={id:'1',...data}; created.push(user); return user; }
  }};
  assert.equal((await resolveGoogleUser(prisma,identity)).role,'CUSTOMER');
  assert.equal((await resolveGoogleUser(prisma,{...identity,email:'changed@example.com'})).id,'1');
  assert.equal(created.length,1);
});

test('existing password account or admin is never linked automatically by email', async () => {
  const prisma = { user: { findUnique:async ({where}) => where.email ? { id:'admin',role:'ADMIN' } : null,
    create:async () => { throw new Error('must not create'); } } };
  await assert.rejects(resolveGoogleUser(prisma,{subject:'different',email:'admin@example.com',name:null}), ExistingAccountError);
});
