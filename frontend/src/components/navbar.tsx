'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api, type SessionUser } from '../lib/api';

const links = [
  { href: '/', label: 'Home' },
  { href: '/catalogue', label: 'Catalogue' },
  { href: '/body-profile', label: 'Body Profile' },
  { href: '/virtual-try-on', label: 'Virtual Try-On' },
  { href: '/cart', label: 'Cart' },
  { href: '/orders', label: 'Orders' }
];

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [logoutError, setLogoutError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    let active = true;
    api.get<{ user: SessionUser }>('/auth/me')
      .then(({ data }) => { if (active) setUser(data.user); })
      .catch(() => { if (active) setUser(null); });
    return () => { active = false; };
  }, [pathname]);

  async function logout() {
    setLoggingOut(true);
    setLogoutError('');
    try {
      await api.post('/auth/logout');
      setUser(null);
      setIsOpen(false);
      router.replace('/login');
    } catch {
      setLogoutError('Could not log out. Please try again.');
    } finally { setLoggingOut(false); }
  }

  const visibleLinks = user?.role === 'ADMIN' ? [...links, { href: '/admin', label: 'Admin' }] : links;

  return (
    <header className="site-header">
      <nav aria-label="Main navigation" className="navbar">
        <Link className="brand" href="/" onClick={() => setIsOpen(false)}>KathaFit</Link>
        <button aria-controls="primary-navigation" aria-expanded={isOpen} aria-label="Toggle navigation menu"
          className="menu-toggle" onClick={() => setIsOpen(open => !open)} type="button">
          <span /><span /><span />
        </button>
        <div className={`nav-links ${isOpen ? 'is-open' : ''}`} id="primary-navigation">
          {visibleLinks.map(link => (
            <Link aria-current={pathname === link.href ? 'page' : undefined}
              className={pathname === link.href ? 'active' : undefined} href={link.href}
              key={link.href} onClick={() => setIsOpen(false)}>{link.label}</Link>
          ))}
          {user ? (
            <button className="nav-logout" type="button" disabled={loggingOut} onClick={logout}>{loggingOut ? 'Logging out…' : 'Log out'}</button>
          ) : (
            <>
              <Link href="/login" onClick={() => setIsOpen(false)}>Log in</Link>
              <Link href="/register" onClick={() => setIsOpen(false)}>Register</Link>
            </>
          )}
        </div>
      </nav>
      {logoutError && <p className="nav-error" role="alert">{logoutError}</p>}
    </header>
  );
}
