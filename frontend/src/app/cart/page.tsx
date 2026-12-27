import Link from 'next/link';
import { products } from '../../lib/catalogue';
import { enabled, live } from '../../lib/payments';
import { WalletButtons } from './wallet-buttons';

export default async function CartPage({ searchParams }: { searchParams: Promise<{ product?: string }> }) {
  const { product } = await searchParams;
  const item = products.find(p => p.id === product);
  if (!item) return <section className="simple-page"><h1>Your bag is empty.</h1>
    <Link className="button" href="/catalogue">Choose a piece</Link></section>;
  const amount = 'NPR ' + item.price.toLocaleString('en-US');
  return <section className="simple-page">
    <p className="eyebrow">Your bag</p><h1>One piece, ready when you are.</h1>
    <div className="bag-layout">
      <div className="bag-item">
        <div className={'mini-art ' + item.tone}><div className="garment"><span /></div></div>
        <div><small>{item.colour} · Size M</small><h2>{item.name}</h2><p>Quantity 1</p></div>
        <strong>{amount}</strong>
      </div>
      <aside className="order-summary">
        <span>Delivery <b>Free</b></span>
        <span className="total">Total <b>{amount}</b></span><hr />
        {!live && <small>Sandbox · Test payments only</small>}
        <WalletButtons product={item.id} {...enabled} />
        <Link href="/catalogue">Keep browsing</Link>
      </aside>
    </div>
  </section>;
}
