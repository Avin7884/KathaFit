'use client';

import { useState } from 'react';
import { categories, products } from '../lib/catalogue';
import { ProductCard } from './product-card';

export function CatalogueGrid() {
  const [activeCategory, setActiveCategory] = useState('All');
  const visibleProducts = activeCategory === 'All' ? products : products.filter((product) => product.category === activeCategory);

  return (
    <section className="catalogue-section">
      <div className="filter-row" aria-label="Product categories">
        {categories.map((category) => <button className={activeCategory === category ? 'selected' : ''} key={category} onClick={() => setActiveCategory(category)} type="button">{category}</button>)}
      </div>
      <div className="product-grid">
        {visibleProducts.map((product) => <ProductCard key={product.id} product={product} />)}
      </div>
    </section>
  );
}
