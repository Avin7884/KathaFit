import Link from 'next/link';
import type { Product } from '../lib/catalogue';

export function ProductCard({ product }: Readonly<{ product: Product }>) {
  return (
    <article className="product-card">
      <div className={`product-art ${product.tone}`}>
        {product.vton && <span className="art-badge">Try on</span>}
        <div className="garment" aria-hidden="true"><span /></div>
      </div>
      <div className="product-copy">
        <div className="product-meta"><span>{product.category}</span><span>{product.colour}</span></div>
        <h3>{product.name}</h3>
        <p>{product.description}</p>
        <div className="product-bottom"><strong>NPR {product.price.toLocaleString()}</strong><Link href={`/cart?product=${product.id}`}>Add to bag <span aria-hidden="true">→</span></Link></div>
      </div>
    </article>
  );
}
