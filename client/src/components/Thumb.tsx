import { useEffect, useRef } from 'react';
import type { Script, Style } from '../lib/api';
import { drawFrame } from '../lib/render';
import { reducedMotion } from '../lib/motion';

/** Static frame of a short that comes alive (plays) on hover. */
export function Thumb({ script, style, hovering }: { script: Script; style: Style; hovering: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const still = script.scenes[1] ? script.scenes[1].start + 1.2 : 1;
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const paint = (t: number) => drawFrame(ctx, script, style, t, c.width, c.height, { watermark: false });
    paint(still);
    document.fonts?.ready.then(() => paint(still));
    if (!hovering || reducedMotion()) return;
    let raf = 0;
    const t0 = performance.now();
    const loop = (now: number) => {
      paint((still + (now - t0) / 1000) % script.duration);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [script, style, hovering, still]);
  return <canvas ref={ref} width={270} height={480} aria-hidden />;
}
