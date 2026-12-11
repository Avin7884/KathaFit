import Link from 'next/link';

export default function CartPage() {
  return <section className="simple-page"><p className="eyebrow">Your bag</p><h1>One piece, ready when you are.</h1><div className="bag-layout"><div className="bag-item"><div className="mini-art sage"><div className="garment"><span /></div></div><div><small>Himalayan Cotton Tee · Sage</small><h2>Size M</h2><p>Recommended from your profile</p></div><strong>NPR 1,499</strong></div><aside className="order-summary"><span>Subtotal <b>NPR 1,499</b></span><span>Delivery <b>Calculated at checkout</b></span><hr /><span className="total">Total <b>NPR 1,499</b></span><button className="button" type="button">Continue to checkout</button><Link href="/catalogue">Keep browsing</Link></aside></div></section>;
}
