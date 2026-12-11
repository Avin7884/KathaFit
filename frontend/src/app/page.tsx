import Link from 'next/link';
import { FitVisual } from '../components/fit-visual';
import { ProductCard } from '../components/product-card';
import { ToastDemo } from '../components/toast-demo';
import { products } from '../lib/catalogue';

export default function HomePage() {
  return (
    <>
      <section className="home-hero">
        <div className="hero-copy"><p className="eyebrow">Nepali fashion, made personal</p><h1>Clothes that meet you where you are.</h1><p>Discover thoughtful everyday pieces, made easier to choose with simple size guidance and virtual previews.</p><div className="hero-actions"><Link className="button" href="/catalogue">Explore the collection <span>→</span></Link><ToastDemo /></div><div className="trust-row"><span>Free delivery over NPR 5,000</span><span>•</span><span>Easy fit exchanges</span></div></div>
        <div className="hero-art"><div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" /><div className="hero-look"><span className="look-tag">New season</span><div className="hero-garment"><i /><i /></div></div><div className="hero-note"><b>Designed to fit</b><span>Made more confident with your profile.</span></div></div>
      </section>
      <section className="home-band"><p>Made for everyday movement</p><div><span>01</span> Considered style <span>02</span> Clearer sizing <span>03</span> Less guesswork</div></section>
      <section className="home-section"><div className="section-heading"><div><p className="eyebrow">Curated for you</p><h2>Quietly confident essentials.</h2></div><Link href="/catalogue">View all pieces →</Link></div><div className="product-grid featured-grid">{products.slice(0, 3).map((product) => <ProductCard key={product.id} product={product} />)}</div></section>
      <section className="fit-feature"><div><p className="eyebrow">Size guidance, simplified</p><h2>See your likely fit before you add to bag.</h2><p>A small body profile gives KathaFit a clearer starting point. We compare your measurements with each garment&apos;s real size chart.</p><Link className="text-link" href="/body-profile">Build your profile →</Link></div><FitVisual /></section>
    </>
  );
}
