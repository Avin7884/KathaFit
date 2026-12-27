'use client';

import { useState } from 'react';

export function WalletButtons({ product, esewa, khalti }: { product: string; esewa: boolean; khalti: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function pay(wallet: string) {
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/payments', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product, wallet })
      });
      const data = await response.json();
      if (!response.ok) throw Error(data.error);
      if (!data.fields) return window.location.assign(data.url);
      const form = document.createElement('form');
      form.method = 'POST';
      form.action = data.url;
      for (const [name, value] of Object.entries(data.fields)) {
        const field = document.createElement('input');
        field.type = 'hidden';
        field.name = name;
        field.value = String(value);
        form.append(field);
      }
      document.body.append(form);
      form.submit();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Checkout unavailable.');
      setBusy(false);
    }
  }
  return <>
    <button className="button" disabled={busy || !esewa} onClick={() => pay('esewa')}>Pay with eSewa</button>
    <button className="button" disabled={busy || !khalti} onClick={() => pay('khalti')}>Pay with Khalti</button>
    {!esewa && <small>eSewa setup pending</small>}
    {!khalti && <small>Khalti setup pending</small>}
    {busy && <small role="status">Opening wallet…</small>}
    {error && <small role="alert">{error}</small>}
  </>;
}
