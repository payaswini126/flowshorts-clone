import { useEffect, useRef, useState } from 'react';
import { reducedMotion } from '../lib/motion';

/**
 * Interactive masthead: a ring of short-video cards orbiting in 3D.
 * Cursor tilts the ring and makes nearby reels lean in, drag spins it with
 * inertia, scrolling accelerates it and opens the ring up.
 */
const COLORS = ['#7B5CFF', '#FF4F9A', '#D8FF3E', '#FF8A3D', '#2FD3C4', '#FFE066', '#B7A6FF'];
const EMOJI = ['🪐', '🐙', '🏛️', '🦦', '💸', '🧠', '🌋', '🐝', '🦩', '☀️', '🐋', '📈', '🍅', '👑'];
const N = 26;

export function HeroReels({ onStats }: { onStats?: (s: { x: number; y: number; speed: number; angle: number }) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [grabbing, setGrabbing] = useState(false);

  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext('2d')!;
    const reduce = reducedMotion();
    let w = 0, h = 0, dpr = 1;
    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = c.clientWidth; h = c.clientHeight;
      c.width = w * dpr; c.height = h * dpr;
    };
    resize();
    window.addEventListener('resize', resize);

    const cards = Array.from({ length: N }, (_, i) => ({
      a: (i / N) * Math.PI * 2,
      yo: ((i * 37) % 11) / 11 - 0.5,
      color: COLORS[i % COLORS.length],
      emoji: EMOJI[i % EMOJI.length],
      lean: 0,
    }));

    let angle = 0, vel = reduce ? 0.0006 : 0.0035, boost = 0;
    let mx = 0.5, my = 0.5, tmx = 0.5, tmy = 0.5, inside = false;
    let dragging = false, lastX = 0, dragVel = 0;
    let lastScroll = window.scrollY, scrollP = 0;

    const onMove = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      tmx = (e.clientX - r.left) / r.width; tmy = (e.clientY - r.top) / r.height;
      inside = tmy >= 0 && tmy <= 1;
      if (dragging) { dragVel = (e.clientX - lastX) * 0.0009; angle += dragVel * 4; lastX = e.clientX; }
    };
    const onDown = (e: PointerEvent) => { dragging = true; lastX = e.clientX; setGrabbing(true); c.setPointerCapture?.(e.pointerId); };
    const onUp = () => { if (dragging) { vel += dragVel; dragging = false; setGrabbing(false); } };
    const onScroll = () => {
      const dy = window.scrollY - lastScroll;
      lastScroll = window.scrollY;
      if (!reduce) boost += Math.min(0.03, Math.abs(dy) * 0.0004);
      scrollP = Math.min(1, window.scrollY / Math.max(1, h));
    };
    c.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('scroll', onScroll, { passive: true });

    const rr = (x: number, y: number, ww: number, hh: number, r: number) => {
      ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + ww, y, x + ww, y + hh, r); ctx.arcTo(x + ww, y + hh, x, y + hh, r); ctx.arcTo(x, y + hh, x, y, r); ctx.arcTo(x, y, x + ww, y, r); ctx.closePath();
    };

    let raf = 0, frame = 0;
    const render = () => {
      frame++;
      mx += (tmx - mx) * 0.06; my += (tmy - my) * 0.06;
      vel += ((reduce ? 0.0006 : 0.0035) - vel) * 0.02; // settle back to cruise speed
      boost *= 0.94;
      angle += vel + boost;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2 + (mx - 0.5) * w * 0.06;
      const cy = h * 0.52 + (my - 0.5) * h * 0.04;
      const narrow = w < 720;
      const R = (narrow ? w * 0.62 : Math.min(w * 0.46, 560)) * (1 + scrollP * 0.35);
      const tilt = 0.28 + (my - 0.5) * 0.35;
      const cardW = narrow ? 50 : Math.max(62, Math.min(118, w * 0.09));

      const proj = cards.map((cd) => {
        const a = cd.a + angle;
        const x3 = Math.sin(a) * R, z3 = Math.cos(a) * R;
        const y3 = cd.yo * h * 0.25 + z3 * tilt * 0.35;
        const s = 700 / (700 + (z3 + R) * 0.55);
        return { cd, x: cx + x3 * s, y: cy + y3 * s, s, z: z3 };
      }).sort((p, q) => q.z - p.z);

      for (const p of proj) {
        const dx = p.x - mx * w, dy = p.y - my * h;
        const near = inside ? Math.max(0, 1 - Math.hypot(dx, dy) / 180) : 0;
        p.cd.lean += (near - p.cd.lean) * 0.15;
        const sc = p.s * (1 + p.cd.lean * 0.35);
        const cw = cardW * sc, ch = cw * 16 / 9;
        const depth = Math.max(0.3, Math.min(1, (p.s - 0.5) * 2));
        ctx.save();
        ctx.globalAlpha = depth * (narrow ? 0.6 : 1);
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.sin(p.cd.a + angle) * 0.18 + p.cd.lean * (dx > 0 ? -0.15 : 0.15));
        ctx.shadowColor = p.cd.color; ctx.shadowBlur = 24 * p.cd.lean;
        const g = ctx.createLinearGradient(-cw / 2, -ch / 2, cw / 2, ch / 2);
        g.addColorStop(0, p.cd.color); g.addColorStop(1, '#16121F');
        ctx.fillStyle = g;
        rr(-cw / 2, -ch / 2, cw, ch, cw * 0.18); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.stroke();
        // progress bar + caption lines like a real short
        ctx.fillStyle = 'rgba(255,255,255,.5)'; rr(-cw * 0.4, -ch * 0.44, cw * 0.8, 2.5 * sc, 1.2 * sc); ctx.fill();
        ctx.fillStyle = '#fff'; rr(-cw * 0.4, -ch * 0.44, cw * 0.8 * (((frame / 180) + p.cd.a) % 1), 2.5 * sc, 1.2 * sc); ctx.fill();
        ctx.font = `${cw * 0.42}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(p.cd.emoji, 0, -ch * 0.08);
        ctx.fillStyle = '#D8FF3E'; rr(-cw * 0.32, ch * 0.18, cw * 0.64, 7 * sc, 3.5 * sc); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.85)'; rr(-cw * 0.25, ch * 0.18 + 11 * sc, cw * 0.5, 5 * sc, 2.5 * sc); ctx.fill();
        ctx.restore();
      }
      if (frame % 6 === 0) onStats?.({ x: Math.round(mx * w), y: Math.round(my * h), speed: (vel + boost) * 1000, angle: ((angle * 180 / Math.PI) % 360 + 360) % 360 });
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      c.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('scroll', onScroll);
    };
  }, [onStats]);

  return <canvas ref={ref} className={`hero-canvas ${grabbing ? 'grabbing' : ''}`} aria-label="Interactive ring of short videos. Drag to spin, scroll to speed it up." role="img" />;
}
