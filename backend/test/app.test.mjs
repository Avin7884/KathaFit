import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { generateKeyPairSync } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.mjs';
import { createGoogleFlow, readGoogleFlow } from '../src/google.mjs';

test('password, Google and administrator routes preserve account boundaries', async t => {
  const users = [];
  const selectUser = (user, select) => user && Object.fromEntries(Object.keys(select).map(key => [key, user[key]]));
  const prisma = {
    $queryRaw: async () => 1,
    $transaction: promises => Promise.all(promises),
    user: {
      create: async ({ data, select }) => {
        if (users.some(user => user.email === data.email || (data.googleSubject && user.googleSubject === data.googleSubject))) {
          throw Object.assign(new Error('Duplicate account'), { code: 'P2002' });
        }
        const user = { id: 'user-' + users.length, createdAt: new Date().toISOString(), ...data };
        users.push(user);
        return selectUser(user, select);
      },
      findUnique: async ({ where, select }) => selectUser(users.find(user => Object.entries(where).every(([key, value]) => user[key] === value)), select),
      count: async () => users.filter(user => user.role === 'CUSTOMER').length,
      findMany: async ({ select }) => users.map(user => selectUser(user, select))
    },
    product: { count: async () => 0 },
    order: { count: async () => 0 },
    bodyProfile: { count: async () => 0 }
  };
  const config = { frontendOrigin: 'http://localhost:3000', secret: 'test-only-session-secret-'.repeat(2), secureCookies: false };
  const server = createApp({ prisma, config }).listen(0, '127.0.0.1');
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const realFetch = globalThis.fetch;
  const request = (path, options = {}) => realFetch(base + path, {
    redirect: 'manual', ...options,
    headers: { Origin: config.frontendOrigin, 'Content-Type': 'application/json', ...options.headers }
  });
  const passwordAccount = { name: 'Customer', email: 'customer@example.com', password: 'test-password-123', role: 'ADMIN' };
  let session;

  await t.test('password registration, login, admin authorization and logout', async () => {
    assert.equal((await request('/admin/overview')).status, 401);
    assert.equal((await request('/auth/register', { method: 'POST', headers: { Origin: 'https://example.invalid' }, body: '{}' })).status, 403);
    const registration = await request('/auth/register', { method: 'POST', body: JSON.stringify(passwordAccount) });
    assert.equal(registration.status, 201);
    const { user } = await registration.json();
    assert.equal(user.role, 'CUSTOMER');
    assert.equal('passwordHash' in user, false);
    assert.notEqual(users[0].passwordHash, passwordAccount.password);
    assert.equal((await request('/auth/register', { method: 'POST', body: JSON.stringify(passwordAccount) })).status, 409);
    assert.equal((await request('/auth/login', { method: 'POST', body: JSON.stringify({ ...passwordAccount, password: 'wrong-password' }) })).status, 401);
    const login = await request('/auth/login', { method: 'POST', body: JSON.stringify(passwordAccount) });
    assert.equal(login.status, 200);
    assert.equal('passwordHash' in (await login.json()).user, false);
    const cookie = login.headers.get('set-cookie');
    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /SameSite=Lax/i);
    session = { Cookie: cookie.split(';')[0] };
    assert.equal((await request('/auth/me', { headers: session })).status, 200);
    assert.equal((await request('/admin/overview', { headers: session })).status, 403);
    users[0].role = 'ADMIN';
    const overview = await request('/admin/overview', { headers: session });
    assert.equal(overview.status, 200);
    assert.equal((await overview.json()).products, 0);
    const logout = await request('/auth/logout', { method: 'POST', headers: session });
    assert.equal(logout.status, 204);
    assert.match(logout.headers.get('set-cookie'), /Expires=Thu, 01 Jan 1970/);
    users[0].role = 'CUSTOMER';
    assert.equal((await request('/admin/overview', { headers: session })).status, 403);
  });

  await t.test('unconfigured Google login leaves password login available', async () => {
    assert.deepEqual(await (await request('/auth/google/status')).json(), { enabled: false });
    const response = await request('/auth/google?mode=register');
    assert.equal(response.status, 302);
    assert.equal(response.headers.get('location'), config.frontendOrigin + '/register?google_error=unavailable');
    assert.equal((await request('/auth/me', { headers: session })).status, 200);
  });

  Object.assign(config, { googleClientId: 'test-client', googleClientSecret: 'test-only-not-a-real-secret', googleCallbackUrl: base + '/auth/google/callback' });

  await t.test('Google callback rejects missing flow, wrong state and cancellation', async () => {
    assert.deepEqual(await (await request('/auth/google/status')).json(), { enabled: true });
    const start = await request('/auth/google?mode=register');
    assert.equal(new URL(start.headers.get('location')).hostname, 'accounts.google.com');
    assert.match(start.headers.get('set-cookie'), /HttpOnly/i);
    const cookie = start.headers.get('set-cookie').split(';')[0];
    const state = new URL(start.headers.get('location')).searchParams.get('state');
    for (const [query, headers, error] of [
      ['state=' + state, {}, 'invalid'],
      ['state=wrong&code=test-code', { Cookie: cookie }, 'invalid'],
      ['state=' + state + '&error=access_denied', { Cookie: cookie }, 'cancelled']
    ]) {
      const response = await request('/auth/google/callback?' + query, { headers });
      assert.equal(new URL(response.headers.get('location')).searchParams.get('google_error'), error);
      assert.equal(response.headers.get('set-cookie').includes('kathafit_session='), false);
    }
  });

  await t.test('verified Google callback creates a customer session and refuses email linking', async () => {
    const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'route-test-key', alg: 'RS256', use: 'sig' };
    for (const email of ['google@example.com', passwordAccount.email]) {
      const { cookie } = createGoogleFlow(config);
      const flow = readGoogleFlow(cookie, config.secret);
      const idToken = jwt.sign({ sub: email, email, email_verified: true, nonce: flow.nonce }, privateKey, {
        algorithm: 'RS256', keyid: jwk.kid, issuer: 'https://accounts.google.com', audience: config.googleClientId, expiresIn: '5m'
      });
      const mockFetch = t.mock.method(globalThis, 'fetch', async url => {
        if (url === 'https://oauth2.googleapis.com/token') return { ok: true, json: async () => ({ id_token: idToken }) };
        if (url === 'https://www.googleapis.com/oauth2/v3/certs') return { ok: true, json: async () => ({ keys: [jwk] }) };
        throw new Error('Unexpected external request');
      });
      try {
        const callback = await request('/auth/google/callback?state=' + flow.state + '&code=test-code', {
          headers: { Cookie: 'kathafit_google_flow=' + cookie }
        });
        assert.equal(callback.status, 302);
        if (email === passwordAccount.email) {
          assert.equal(callback.headers.get('location'), config.frontendOrigin + '/login?google_error=existing');
          assert.equal(users[0].googleSubject, undefined);
        } else {
          assert.equal(callback.headers.get('location'), config.frontendOrigin + '/catalogue');
          const googleSession = callback.headers.getSetCookie().find(value => value.startsWith('kathafit_session=')).split(';')[0];
          const me = await request('/auth/me', { headers: { Cookie: googleSession } });
          assert.equal((await me.json()).user.role, 'CUSTOMER');
          assert.equal((await request('/admin/overview', { headers: { Cookie: googleSession } })).status, 403);
        }
      } finally {
        mockFetch.mock.restore();
      }
    }
    assert.equal(users.length, 2);
    assert.equal((await request('/auth/login', { method: 'POST', body: JSON.stringify(passwordAccount) })).status, 200);
  });
});
