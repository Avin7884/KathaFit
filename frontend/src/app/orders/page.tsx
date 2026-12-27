import Link from 'next/link';
import { cookies } from 'next/headers';
import { confirm, historyFor } from '../../lib/orders';
import { live, verify } from '../../lib/payments';

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ check?: string }> }) {
  const owner = (await cookies()).get('bag-owner')?.value;
  const { check } = await searchParams;
  const orders = owner ? historyFor(owner) : [];
  const selected = orders.find(order => order.id === check);
  let message = '';
  if (check && !selected) message = 'Open Orders in the browser where you started checkout.';
  if (selected && owner && !selected.receipt) {
    try {
      const receipt = await verify(selected);
      if (receipt) {
        confirm(owner, selected.id, receipt);
        selected.receipt = receipt;
      } else message = 'Payment unconfirmed or cancelled. If debited, check again before paying again.';
    } catch {
      message = 'Wallet verification unavailable. Check again in a moment.';
    }
  }
  return <section className="simple-page">
    <p className="eyebrow">{live ? 'Orders' : 'Sandbox orders'} · This browser</p>
    <h1>{orders.length ? 'Your orders' : 'No orders yet'}</h1>
    {message && <p role="status">{message}</p>}
    {orders.map(order => <article className="bag-item" key={order.id}>
      <strong>{order.wallet === 'esewa' ? 'eSewa' : 'Khalti'}</strong>
      <div><h2>{order.item}</h2><small>NPR {order.price.toLocaleString('en-US')} · {order.id}</small></div>
      {order.receipt ? <strong>Paid · {order.receipt}</strong> :
        <a className="button" href={'/orders?check=' + order.id}>Check payment</a>}
    </article>)}
    <Link className="button" href="/catalogue">Browse the catalogue</Link>
  </section>;
}
