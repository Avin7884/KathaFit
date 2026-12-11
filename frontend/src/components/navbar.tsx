'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

const links = [
  { href: '/', label: 'Home' },
  { href: '/catalogue', label: 'Catalogue' },
  { href: '/body-profile', label: 'Body Profile' },
  { href: '/virtual-try-on', label: 'Virtual Try-On' },
  { href: '/cart', label: 'Cart' },
  { href: '/orders', label: 'Orders' },
  { href: '/admin', label: 'Admin' }
];

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="site-header">
      <nav aria-label="Main navigation" className="navbar">
        <Link className="brand" href="/" onClick={() => setIsOpen(false)}>KathaFit</Link>
        <button
          aria-controls="primary-navigation"
          aria-expanded={isOpen}
          aria-label="Toggle navigation menu"
          className="menu-toggle"
          onClick={() => setIsOpen((open) => !open)}
          type="button"
        >
          <span /><span /><span />
        </button>
        <div className={`nav-links ${isOpen ? 'is-open' : ''}`} id="primary-navigation">
          {links.map((link) => (
            <Link
              aria-current={pathname === link.href ? 'page' : undefined}
              className={pathname === link.href ? 'active' : undefined}
              href={link.href}
              key={link.href}
              onClick={() => setIsOpen(false)}
            >
              {link.label}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  );
}
