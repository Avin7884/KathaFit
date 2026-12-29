import test from 'node:test';
import assert from 'node:assert/strict';
import { registrationSchema, loginSchema, issueSession, readSession, hashPassword, verifyPassword, getSessionCookie } from '../src/auth.mjs';

test('registration normalizes email and strips supplied roles', () => {
  const result = registrationSchema.parse({ name: ' Test ', email: ' TEST@EXAMPLE.COM ', password: 'longpass12', role: 'ADMIN' });
  assert.deepEqual(result, { name: 'Test', email: 'test@example.com', password: 'longpass12' });
});
test('weak password and invalid email rejected', () => {
  assert.equal(registrationSchema.safeParse({ name: 'Test', email: 'bad', password: 'short' }).success, false);
  assert.equal(loginSchema.safeParse({ email: 'test@example.com', password: 'x'.repeat(73) }).success, false);
});
test('session signature, cookie parsing and invalid token handling', () => {
  const secret = 'a'.repeat(40);
  const token = issueSession('user-1', secret);
  assert.equal(readSession(token, secret), 'user-1');
  assert.equal(readSession(token, 'b'.repeat(40)), null);
  assert.equal(readSession('bad-token', secret), null);
  assert.equal(getSessionCookie('other=1; kathafit_session=' + token), token);
});
test('passwords are hashed and checked', async () => {
  const hash = await hashPassword('correct-passphrase');
  assert.notEqual(hash, 'correct-passphrase');
  assert.equal(await verifyPassword('correct-passphrase', hash), true);
  assert.equal(await verifyPassword('incorrect-passphrase', hash), false);
});
