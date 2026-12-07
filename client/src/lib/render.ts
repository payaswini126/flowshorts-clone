import type { Scene, Script, Style } from './api';

/**
 * The "video renderer": draws one 9:16 frame of a short at time t (seconds).
 * Every visual is procedural (gradients, shapes, emoji, kinetic captions), so a
 * script becomes a watchable, exportable video entirely in the browser.
 */
interface Palette { bg: [string, string]; ink: string; accent: string; capFill: string; capStroke: string; hi: string; hiInk: string; shape: string[] }

export const PALETTES: Record<Style, Palette> = {
  candy: { bg: ['#FFB4D6', '#B7A6FF'], ink: '#16121F', accent: '#FFF6EC', capFill: '#FFFFFF', capStroke: '#16121F', hi: '#D8FF3E', hiInk: '#16121F', shape: ['#FFE066', '#7B5CFF', '#FF8A3D', '#2FD3C4'] },
  neon: { bg: ['#0E0B1A', '#1D1240'], ink: '#F4F1FF', accent: '#D8FF3E', capFill: '#FFFFFF', capStroke: '#000000', hi: '#FF4F9A', hiInk: '#FFFFFF', shape: ['#D8FF3E', '#FF4F9A', '#2FD3C4', '#7B5CFF'] },
  paper: { bg: ['#FFF6EC', '#FFE3C2'], ink: '#16121F', accent: '#FF8A3D', capFill: '#16121F', capStroke: '#FFF6EC', hi: '#FF8A3D', hiInk: '#16121F', shape: ['#FF8A3D', '#7B5CFF', '#2FD3C4', '#FF4F9A'] },
  cosmic: { bg: ['#0B1030', '#4B2A9E'], ink: '#FFFFFF', accent: '#FFE066', capFill: '#FFFFFF', capStroke: '#0B1030', hi: '#FFE066', hiInk: '#0B1030', shape: ['#FFE066', '#B7A6FF', '#FF8A3D', '#5EEAD4'] },
};

export function sceneAt(script: Script, t: number): Scene {
  const s = script.scenes;
  for (let i = s.length - 1; i >= 0; i--) if (t >= s[i].start) return s[i];
  return s[0];
}

const ease = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const hash = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawMotif(ctx: CanvasRenderingContext2D, scene: Scene, p: Palette, t: number, w: number, h: number) {
  const k = scene.index + 1;
  ctx.save();
  switch (scene.motif) {
    case 'orbs':
      for (let i = 0; i < 6; i++) {
        const x = w * (0.2 + 0.6 * hash(i + k)) + Math.sin(t * 0.6 + i) * w * 0.08;
        const y = h * (0.15 + 0.7 * hash(i * 3 + k)) + Math.cos(t * 0.5 + i) * h * 0.04;
        const r = w * (0.18 + 0.2 * hash(i * 7 + k));
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, p.shape[i % 4] + 'cc');
        g.addColorStop(1, p.shape[i % 4] + '00');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
      break;
    case 'stars':
      for (let i = 0; i < 90; i++) {
        const x = hash(i + k * 11) * w;
        const y = (hash(i * 2 + k) * h + t * 8 * (1 + (i % 3))) % h;
        ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 2 + i));
        ctx.fillStyle = i % 9 === 0 ? p.shape[0] : p.ink;
        ctx.beginPath(); ctx.arc(x, y, 1 + (i % 3), 0, Math.PI * 2); ctx.fill();
      }
      break;
    case 'waves':
      for (let j = 0; j < 4; j++) {
        ctx.fillStyle = p.shape[j % 4] + 'aa';
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 8) ctx.lineTo(x, h * (0.62 + j * 0.09) + Math.sin(x / (40 + j * 12) + t * (1.2 + j * 0.3)) * 18);
        ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
      }
      break;
    case 'grid': {
      ctx.strokeStyle = p.shape[1] + '88';
      ctx.lineWidth = 2;
      const hz = h * 0.58;
      for (let i = -10; i <= 10; i++) { ctx.beginPath(); ctx.moveTo(w / 2 + i * 14, hz); ctx.lineTo(w / 2 + i * w * 0.22, h); ctx.stroke(); }
      for (let i = 0; i < 10; i++) { const y = hz + Math.pow(((i + (t * 0.8) % 1) / 10), 2) * (h - hz); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      ctx.fillStyle = p.shape[0];
      ctx.beginPath(); ctx.arc(w / 2, hz, w * 0.16, Math.PI, 0); ctx.fill();
      break;
    }
    case 'bubbles':
      for (let i = 0; i < 26; i++) {
        const r = 6 + hash(i + k) * 26;
        const x = hash(i * 5 + k) * w + Math.sin(t + i) * 10;
        const y = h - ((t * (30 + hash(i) * 50) + hash(i * 9) * h) % (h + 60));
        ctx.strokeStyle = p.shape[i % 4]; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
      }
      break;
    case 'rays': {
      ctx.translate(w / 2, h * 0.36);
      ctx.rotate(t * 0.25);
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = i % 2 ? p.shape[0] + '55' : p.shape[1] + '44';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, h, (i / 16) * Math.PI * 2, ((i + 0.5) / 16) * Math.PI * 2); ctx.closePath(); ctx.fill();
      }
      break;
    }
  }
  ctx.restore();
}

function captionChunk(scene: Scene, t: number) {
  const words = scene.words;
  let cur = 0;
  for (let i = 0; i < words.length; i++) if (t >= words[i].t) cur = i;
  const size = 3;
  const startIdx = Math.floor(cur / size) * size;
  return { chunk: words.slice(startIdx, startIdx + size), cur: cur - startIdx, chunkStart: words[startIdx]?.t ?? scene.start };
}

export function drawFrame(ctx: CanvasRenderingContext2D, script: Script, style: Style, t: number, w: number, h: number, opts: { watermark?: boolean } = {}) {
  const p = PALETTES[style];
  const scene = sceneAt(script, t);
  const local = t - scene.start;

  // Background
  const g = ctx.createLinearGradient(0, 0, w * 0.4, h);
  g.addColorStop(0, p.bg[0]);
  g.addColorStop(1, p.bg[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = script.color + '33';
  ctx.beginPath(); ctx.arc(w * 0.85, h * 0.12, w * 0.5, 0, Math.PI * 2); ctx.fill();

  drawMotif(ctx, scene, p, t, w, h);

  // Circular wipe from the previous scene for the first 0.45s.
  if (scene.index > 0 && local < 0.45) {
    const prev = script.scenes[scene.index - 1];
    ctx.save();
    const r = Math.hypot(w, h) * ease(local / 0.45);
    ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.arc(w / 2, h * 0.38, r, 0, Math.PI * 2, true); ctx.clip();
    ctx.fillStyle = p.bg[1]; ctx.fillRect(0, 0, w, h);
    drawMotif(ctx, prev, p, t, w, h);
    ctx.restore();
  }

  const u = w / 360; // scale unit

  // Progress segments
  script.scenes.forEach((s, i) => {
    const sw = (w - 24 * u - (script.scenes.length - 1) * 4 * u) / script.scenes.length;
    const x = 12 * u + i * (sw + 4 * u);
    ctx.fillStyle = p.ink + '40';
    roundRect(ctx, x, 12 * u, sw, 4 * u, 2 * u); ctx.fill();
    const f = i < scene.index ? 1 : i === scene.index ? Math.min(1, local / s.duration) : 0;
    if (f > 0) { ctx.fillStyle = p.ink; roundRect(ctx, x, 12 * u, sw * f, 4 * u, 2 * u); ctx.fill(); }
  });

  // HUD label pill
  const facts = script.scenes.filter((s) => s.kind === 'fact');
  const label = scene.kind === 'hook' ? `${script.nicheLabel.toUpperCase()}` : scene.kind === 'cta' ? 'FOLLOW' : `FACT ${String(facts.indexOf(scene) + 1).padStart(2, '0')}/${String(facts.length).padStart(2, '0')}`;
  ctx.font = `600 ${11 * u}px "JetBrains Mono", monospace`;
  const lw = ctx.measureText(label).width + 20 * u;
  ctx.fillStyle = p.hi;
  roundRect(ctx, 14 * u, 26 * u, lw, 22 * u, 11 * u); ctx.fill();
  ctx.fillStyle = p.hiInk; ctx.textBaseline = 'middle';
  ctx.fillText(label, 24 * u, 37.5 * u);

  // Emoji hero with a springy pop-in and a gentle bob.
  const pop = local < 0.6 ? 0.4 + 0.6 * ease(local / 0.6) + Math.sin(local * 14) * 0.08 * (1 - local / 0.6) : 1;
  const bob = Math.sin(t * 2.2) * 8 * u;
  ctx.save();
  ctx.translate(w / 2, h * 0.36 + bob);
  ctx.rotate(Math.sin(t * 1.3) * 0.08);
  ctx.scale(pop, pop);
  ctx.fillStyle = p.accent + 'dd';
  ctx.beginPath(); ctx.arc(0, 0, 70 * u, 0, Math.PI * 2); ctx.fill();
  ctx.font = `${84 * u}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(scene.emoji, 0, 6 * u);
  ctx.restore();

  // Kinetic captions: three words at a time, current word on a highlight pill.
  const { chunk, cur, chunkStart } = captionChunk(scene, t);
  const appear = ease((t - chunkStart) / 0.18);
  ctx.save();
  ctx.font = `800 ${30 * u}px "Bricolage Grotesque", system-ui, sans-serif`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const words = chunk.map((c) => c.w.toUpperCase());
  const gap = 10 * u;
  const widths = words.map((wd) => ctx.measureText(wd).width);
  // wrap into lines that fit
  const maxW = w - 40 * u;
  const lines: number[][] = [[]];
  let lineW = 0;
  widths.forEach((ww, i) => {
    if (lineW + ww > maxW && lines[lines.length - 1].length) { lines.push([]); lineW = 0; }
    lines[lines.length - 1].push(i); lineW += ww + gap;
  });
  const lh = 44 * u;
  const baseY = h * 0.66 - ((lines.length - 1) * lh) / 2 + (1 - appear) * 16 * u;
  ctx.globalAlpha = appear;
  lines.forEach((ln, li) => {
    const total = ln.reduce((s, i) => s + widths[i], 0) + gap * (ln.length - 1);
    let x = (w - total) / 2;
    const y = baseY + li * lh;
    ln.forEach((i) => {
      if (i === cur) {
        ctx.fillStyle = p.hi;
        roundRect(ctx, x - 6 * u, y - 20 * u, widths[i] + 12 * u, 40 * u, 12 * u); ctx.fill();
        ctx.fillStyle = p.hiInk;
        ctx.fillText(words[i], x, y + 2 * u);
      } else {
        ctx.lineWidth = 6 * u; ctx.strokeStyle = p.capStroke; ctx.lineJoin = 'round';
        ctx.strokeText(words[i], x, y + 2 * u);
        ctx.fillStyle = p.capFill;
        ctx.fillText(words[i], x, y + 2 * u);
      }
      x += widths[i] + gap;
    });
  });
  ctx.restore();

  // Source chip ("fact-checked")
  if (scene.source) {
    ctx.save();
    ctx.font = `600 ${10 * u}px "JetBrains Mono", monospace`;
    const txt = `✓ ${scene.source}`.slice(0, 46);
    const tw = Math.min(w - 28 * u, ctx.measureText(txt).width + 18 * u);
    ctx.fillStyle = '#16121Fcc';
    roundRect(ctx, (w - tw) / 2, h * 0.84, tw, 22 * u, 11 * u); ctx.fill();
    ctx.fillStyle = '#D8FF3E'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(txt, w / 2, h * 0.84 + 11.5 * u);
    ctx.restore();
  }

  if (opts.watermark !== false) {
    ctx.save();
    ctx.font = `700 ${12 * u}px "Bricolage Grotesque", sans-serif`;
    ctx.fillStyle = p.ink + 'aa'; ctx.textAlign = 'center';
    ctx.fillText('made with LoopShorts', w / 2, h - 18 * u);
    ctx.restore();
  }
}
