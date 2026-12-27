import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('wallet checkout and receipt storage', async () => {
  process.env.PAYMENT_MODE = 'sandbox';
  process.env.KHALTI_SECRET_KEY = 'mock';
  delete process.env.ESEWA_PRODUCT_CODE;
  delete process.env.ESEWA_SECRET_KEY;
  process.chdir(mkdtempSync(join(tmpdir(), 'wallet-')));
  const { initiate, verify } = await import('./payments');
  const { save, confirm, historyFor } = await import('./orders');
  await assert.rejects(initiate('esewa', 'unknown'));
  const { order, redirect } = await initiate('esewa', 'patan-shirt');
  assert.equal(redirect.fields?.total_amount, '3399');
  assert.ok(redirect.fields?.signature);
  const esewa = { status: 'COMPLETE', product_code: 'EPAYTEST', transaction_uuid: order.id,
    total_amount: 3399, ref_id: 'receipt' };
  global.fetch = async () => Response.json(esewa);
  assert.equal(await verify(order), 'receipt');
  esewa.total_amount = 1;
  assert.equal(await verify(order), null);
  esewa.total_amount = 3399;
  esewa.transaction_uuid = 'wrong';
  assert.equal(await verify(order), null);
  global.fetch = async (_, init) => {
    assert.equal(JSON.parse(String(init?.body)).amount, 149900);
    return Response.json({ pidx: 'abc', payment_url: 'https://test-pay.khalti.com/?pidx=abc' });
  };
  const k = await initiate('khalti', 'himalayan-tee');
  const result = { status: 'Completed', pidx: 'abc', total_amount: 149900, refunded: false, transaction_id: 'ref' };
  global.fetch = async () => Response.json(result);
  assert.equal(await verify(k.order), 'ref');
  for (const change of [{ refunded: true }, { total_amount: 1 }, { pidx: 'wrong' }, { status: 'Pending' }]) {
    global.fetch = async () => Response.json({ ...result, ...change });
    assert.equal(await verify(k.order), null);
  }
  save('owner', order);
  assert.deepEqual(historyFor('other'), []);
  confirm('other', order.id, 'wrong');
  confirm('owner', order.id, 'receipt');
  confirm('owner', order.id, 'duplicate');
  assert.equal(historyFor('owner')[0].receipt, 'receipt');
});
