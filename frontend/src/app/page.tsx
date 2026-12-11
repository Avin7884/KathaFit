import Link from 'next/link';
import { ToastDemo } from '../components/toast-demo';

export default function HomePage() {
  return (
    <section className="home-hero">
      <p className="eyebrow">Nepali fashion, made personal</p>
      <h1>Find clothes that fit your life.</h1>
      <p>Discover considered everyday pieces, size guidance, and virtual try-on in one calm shopping experience.</p>
      <div className="hero-actions">
        <Link className="button" href="/catalogue">Browse catalogue</Link>
        <ToastDemo />
      </div>
    </section>
  );
}
