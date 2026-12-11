import Link from 'next/link';

export default function OrdersPage() {
  return <section className="simple-page"><p className="eyebrow">Orders</p><h1>Your order story starts here.</h1><div className="empty-state"><div>⌁</div><h2>No orders yet</h2><p>When you place an order, delivery updates and returns will live here.</p><Link className="button" href="/catalogue">Browse the catalogue</Link></div></section>;
}
