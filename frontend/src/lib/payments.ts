import { createHmac, randomUUID } from 'node:crypto';
import { products } from './catalogue';

export const live = process.env.PAYMENT_MODE === 'live';
export const origin = new URL(process.env.PAYMENT_ORIGIN || 'http://localhost:3000').origin;
const code = process.env.ESEWA_PRODUCT_CODE || (live ? '' : 'EPAYTEST');
const secret = process.env.ESEWA_SECRET_KEY || (live ? '' : '8gBm/:&EnhH.1/q');
const key = process.env.KHALTI_SECRET_KEY;
export const enabled = {
  esewa: Boolean(code && secret && (!live || code !== 'EPAYTEST')),
  khalti: Boolean(key)
};

export type Wallet = keyof typeof enabled;
export type Order = {
  id: string; wallet: Wallet; item: string; price: number;
  pidx: string | null; receipt: string | null;
};

async function khalti(action: 'initiate' | 'lookup', data: object) {
  if (!key) throw Error('Missing Khalti key');
  const host = live ? 'khalti.com' : 'dev.khalti.com';
  const response = await fetch(`https://${host}/api/v2/epayment/${action}/`, {
    method: 'POST', headers: { Authorization: 'Key ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify(data), signal: AbortSignal.timeout(10000), redirect: 'error', cache: 'no-store'
  });
  if (!response.ok && !(action === 'lookup' && response.status === 400)) throw Error('Khalti unavailable');
  return response.json();
}

export async function initiate(wallet: Wallet, product: string) {
  const item = products.find(p => p.id === product);
  if (!item || !enabled[wallet] || (live && !origin.startsWith('https://'))) throw Error('Invalid checkout');
  const id = randomUUID();
  const order: Order = { id, wallet, item: item.name, price: item.price, pidx: null, receipt: null };
  const callback = origin + '/api/payments/' + id;
  if (wallet === 'khalti') {
    const result = await khalti('initiate', {
      return_url: callback, website_url: origin + '/', amount: item.price * 100,
      purchase_order_id: id, purchase_order_name: item.name
    });
    const url = new URL(result.payment_url);
    if (url.origin !== (live ? 'https://pay.khalti.com' : 'https://test-pay.khalti.com') ||
        typeof result.pidx !== 'string' || !result.pidx) throw Error('Invalid checkout response');
    order.pidx = result.pidx;
    return { order, redirect: { url: url.href } };
  }
  const amount = String(item.price);
  const message = `total_amount=${amount},transaction_uuid=${id},product_code=${code}`;
  const fields = {
    amount, total_amount: amount, transaction_uuid: id, product_code: code,
    tax_amount: '0', product_service_charge: '0', product_delivery_charge: '0',
    success_url: callback, failure_url: callback,
    signed_field_names: 'total_amount,transaction_uuid,product_code',
    signature: createHmac('sha256', secret).update(message).digest('base64')
  };
  const host = live ? 'epay.esewa.com.np' : 'rc-epay.esewa.com.np';
  return { order, redirect: { url: `https://${host}/api/epay/main/v2/form`, fields } };
}

// Ignore browser-supplied status, amounts and references. Only trust direct gateway lookups.
export async function verify(order: Order): Promise<string | null> {
  if (order.receipt) return order.receipt;
  if (order.wallet === 'khalti') {
    if (!order.pidx) return null;
    const result = await khalti('lookup', { pidx: order.pidx });
    return result.status === 'Completed' && result.pidx === order.pidx &&
      result.total_amount === order.price * 100 && result.refunded === false &&
      typeof result.transaction_id === 'string' && result.transaction_id ? result.transaction_id : null;
  }
  const host = live ? 'esewa.com.np' : 'rc.esewa.com.np';
  const url = new URL(`https://${host}/api/epay/transaction/status/`);
  url.search = new URLSearchParams({
    product_code: code, total_amount: String(order.price), transaction_uuid: order.id
  }).toString();
  const response = await fetch(url, { signal: AbortSignal.timeout(10000), cache: 'no-store', redirect: 'error' });
  if (!response.ok) throw Error('eSewa unavailable');
  const result = await response.json();
  return result.status === 'COMPLETE' && result.transaction_uuid === order.id &&
    result.product_code === code && Number(result.total_amount) === order.price &&
    typeof result.ref_id === 'string' && result.ref_id ? result.ref_id : null;
}
