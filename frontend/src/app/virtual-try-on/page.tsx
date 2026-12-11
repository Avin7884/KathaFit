import Link from 'next/link';
import { products } from '../../lib/catalogue';

export default function VirtualTryOnPage() {
  const product = products[2];
  return <section className="tryon-page"><div className="tryon-copy"><p className="eyebrow">Virtual try-on</p><h1>Picture the piece in your world.</h1><p>Choose a supported product, add a private preview image, and use your profile for a more useful starting point.</p><div className="tryon-steps"><span><b>1</b> Pick a piece</span><span><b>2</b> Add your image</span><span><b>3</b> Preview fit</span></div><button className="button" type="button">Start a preview</button></div><div className={`tryon-stage ${product.tone}`}><div className="tryon-silhouette" aria-hidden="true"><div className="head" /><div className="body"><div className="preview-garment"><span /></div></div></div><div className="tryon-product"><small>Selected piece</small><strong>{product.name}</strong><span>Front view · flat lay ready</span></div></div></section>;
}
