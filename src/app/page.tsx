import Link from "next/link";
import { ArrowRight, Ruler, Sparkles, Shirt } from "lucide-react";

const features = [
  { icon: Ruler, title: "Find your size", text: "Compare your optional body profile with each garment's measurements." },
  { icon: Sparkles, title: "Discover your style", text: "Get thoughtful suggestions based on your preferences, budget and occasion." },
  { icon: Shirt, title: "Preview supported items", text: "Use virtual try-on as a visual guide—not a promise of physical fit." },
];

export default function Home() {
  return <main>
    <nav><Link href="/" className="brand">KathaDit</Link><div><Link href="/shop">Shop</Link><Link href="/profile">My profile</Link></div></nav>
    <section className="hero"><p className="eyebrow">Fashion, with better information</p><h1>Shop the look.<br />Feel surer about the fit.</h1><p className="lede">A Nepal-focused fashion prototype that combines a curated catalogue, transparent size guidance and personal recommendations.</p><Link className="button" href="/shop">Explore the collection <ArrowRight size={18} /></Link></section>
    <section className="features">{features.map(({ icon: Icon, title, text }) => <article key={title}><Icon aria-hidden="true" size={28} /><h2>{title}</h2><p>{text}</p></article>)}</section>
  </main>;
}
