import { useEffect, useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { magnetic, unmagnet } from '../lib/motion';

export function Nav() {
  const [shrunk, setShrunk] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setShrunk(window.scrollY > 40);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  const links = [
    ['/studio', 'Studio'],
    ['/library', 'Library'],
    ['/autopilot', 'Autopilot'],
  ];
  return (
    <header className={`nav ${shrunk ? 'shrunk' : ''}`}>
      <Link to="/" className="brand" viewTransition aria-label="LoopShorts home">
        <span className="brand-mark" aria-hidden>▶</span> LoopShorts
      </Link>
      <nav className={open ? 'open' : ''} aria-label="Main">
        {links.map(([to, label]) => (
          <NavLink key={to} to={to} viewTransition onClick={() => setOpen(false)} className={({ isActive }) => (isActive ? 'active' : '')}>
            {label}
          </NavLink>
        ))}
      </nav>
      <Link to="/studio" className="pill lime nav-cta" viewTransition onMouseMove={magnetic} onMouseLeave={unmagnet}>Make a short ✦</Link>
      <button className="burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{open ? '✕' : '☰'}</button>
    </header>
  );
}

export function Marquee({ items, dark = false, reverse = false }: { items: string[]; dark?: boolean; reverse?: boolean }) {
  const row = [...items, ...items];
  return (
    <div className={`marquee ${dark ? 'dark' : ''} ${reverse ? 'rev' : ''}`} aria-hidden>
      <div className="marquee-track">
        {row.map((t, i) => (
          <span key={i}>{t} <b>✦</b></span>
        ))}
      </div>
    </div>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-big">Loop<span className="serif">Shorts</span></div>
      <div className="footer-grid">
        <p>
          <b>Educational clone.</b> Inspired by{' '}
          <a href="https://flowshorts.app" target="_blank" rel="noreferrer">FlowShorts</a> (found on{' '}
          <a href="https://trustmrr.com/startup/flowshorts" target="_blank" rel="noreferrer">TrustMRR</a>). Not affiliated. Original code, copy and visuals; posting is simulated.
        </p>
        <p className="mono small">BUILD 2026.12 · 9:16 · 1080×1920<br />Built by Payaswini N · <a href="https://github.com/payaswini126/flowshorts-clone" target="_blank" rel="noreferrer">Source on GitHub</a></p>
      </div>
    </footer>
  );
}
