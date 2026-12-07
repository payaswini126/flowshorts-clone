import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HeroReels } from '../components/HeroReels';
import { Marquee } from '../components/Chrome';
import { Player } from '../components/Player';
import { api, fmt, type Stats, type Video } from '../lib/api';
import { magnetic, unmagnet, useCountUp, useReveal } from '../lib/motion';

const STEPS = [
  { n: '01', t: 'Pick a niche or type a topic', d: 'Space, ocean, history, animals, money or brain hacks. Or type "everest" and the writer hunts for matching facts across every niche.', c: 'var(--violet)' },
  { n: '02', t: 'A fact-checked script appears', d: 'A hook, 3 to 5 facts paced to 30, 45 or 60 seconds, and a call to action. Every fact shows the source it was checked against.', c: 'var(--pink)' },
  { n: '03', t: 'Visuals, voice and music', d: 'Procedural scenes with circular wipes, a browser voiceover timed to each scene, and a generated soundtrack in three moods.', c: 'var(--tangerine)' },
  { n: '04', t: 'Kinetic captions', d: 'Big three-word captions with the spoken word riding a highlight pill, the style that keeps short-form viewers watching.', c: 'var(--aqua)' },
  { n: '05', t: 'Auto-post on schedule', d: 'Post now or schedule to Shorts, TikTok and Reels, or start a series that queues a fresh short every day at your time.', c: 'var(--lime)' },
];

function Stat({ value, label, color }: { value: number; label: string; color: string }) {
  const [ref, v] = useCountUp(value);
  return (
    <div className="stat" style={{ background: color }} data-reveal>
      <span className="stat-num" ref={ref as React.RefObject<HTMLSpanElement>}>{fmt(v)}</span>
      <span className="stat-label">{label}</span>
    </div>
  );
}

const STATEMENT = 'Posting every day is the algorithm\'s favourite habit and the creator\'s least favourite chore. So we folded the whole pipeline, script to schedule, into one button.';

export default function Landing() {
  const [hud, setHud] = useState({ x: 0, y: 0, speed: 0, angle: 0 });
  const [demo, setDemo] = useState<Video | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const onStats = useCallback((s: typeof hud) => setHud(s), []);
  useEffect(() => {
    api.videos().then((v) => setDemo(v[0] ?? null)).catch(() => undefined);
    api.stats().then(setStats).catch(() => undefined);
  }, []);
  useReveal([demo, stats]);

  // Word-by-word statement reveal tied to scroll position.
  const [lit, setLit] = useState(0);
  useEffect(() => {
    const el = document.getElementById('statement');
    if (!el) return;
    const on = () => {
      const r = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (window.innerHeight * 0.85 - r.top) / (r.height + window.innerHeight * 0.35)));
      setLit(p);
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  const words = STATEMENT.split(' ');

  return (
    <>
      <section className="hero">
        <HeroReels onStats={onStats} />
        <div className="hud hud-tl mono">LOOP.FEED // 9:16 // 1080×1920<br />EDITION 2026 · CLONE NO.002</div>
        <div className="hud hud-tr mono">X {String(hud.x).padStart(4, '0')} · Y {String(hud.y).padStart(4, '0')}<br />ORBIT {hud.angle.toFixed(0).padStart(3, '0')}° · V {hud.speed.toFixed(1)}</div>
        <div className="hud hud-bl mono">DIRECTIONS:<br />1. DRAG THE RING TO SPIN<br />2. SCROLL TO ACCELERATE</div>
        <div className="hud hud-br mono">AUTOPOST: <span className="blink">● ON</span><br />YT · TT · IG</div>
        <div className="hero-copy">
          <p className="eyebrow mono load-1">AI FACELESS SHORTS · ON AUTOPILOT</p>
          <h1 className="display hero-title load-2">
            Faceless shorts that <span className="serif">make themselves.</span>
          </h1>
          <p className="lede load-3">Pick a niche. LoopShorts writes a fact-checked script, paints the visuals, adds voice, captions and music, then posts to Shorts, TikTok and Reels on your schedule.</p>
          <div className="row gap center-x load-4">
            <Link to="/studio" viewTransition className="pill lime big" onMouseMove={magnetic} onMouseLeave={unmagnet}>Make a short free →</Link>
            <Link to="/autopilot" viewTransition className="pill ghost big" onMouseMove={magnetic} onMouseLeave={unmagnet}>See autopilot</Link>
          </div>
        </div>
        <span className="sticker s1">✓ fact-checked</span>
        <span className="sticker s2">0 faces needed 🙈</span>
        <span className="sticker s3">posts daily ⏰</span>
        <div className="scroll-cue mono" aria-hidden>SCROLL TO CONTINUE<span /></div>
      </section>

      <Marquee items={['🪐 Space Oddities', '🐙 Deep Ocean', '🏛️ Time Machine', '🦦 Wild Kingdom', '💸 Money Moves', '🧠 Brain Hacks', 'YouTube Shorts', 'TikTok', 'Instagram Reels']} />

      <section className="statement-wrap">
        <p className="mono eyebrow">01 · THE PROBLEM</p>
        <p id="statement" className="statement">
          {words.map((w, i) => (
            <span key={i} className={i / words.length < lit ? 'on' : ''}>{w} </span>
          ))}
        </p>
      </section>

      <section className="how">
        <div className="how-sticky">
          <p className="mono eyebrow">02 · LIVE PREVIEW</p>
          {demo ? <Player script={demo.script} style={demo.style} music={demo.music} compact autoPlay title={demo.title} /> : <div className="phone skeleton" />}
          <p className="small muted center">A real short from the demo library, rendered live in your browser.</p>
        </div>
        <div className="how-steps">
          <h2 className="display h2" data-reveal>From idea to <span className="serif">posted</span> in five beats.</h2>
          {STEPS.map((s) => (
            <article key={s.n} className="step wipe" data-reveal style={{ ['--c' as string]: s.c }}>
              <span className="step-n mono">{s.n}</span>
              <h3>{s.t}</h3>
              <p>{s.d}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="bento-wrap">
        <p className="mono eyebrow">03 · WHAT'S INSIDE</p>
        <h2 className="display h2" data-reveal>Everything a faceless <span className="serif">channel</span> needs.</h2>
        <div className="bento">
          <div className="tile t-violet span2" data-reveal>
            <span className="tile-ico">✓</span>
            <h3>Facts with receipts</h3>
            <p>36 hand-checked facts, each tagged with its source (NASA, NOAA, Britannica, CDC…) and shown right on the video.</p>
            <div className="src-list mono">
              <span>NASA Science</span><span>NOAA Ocean Service</span><span>Britannica</span><span>US CDC</span><span>Investor.gov</span>
            </div>
          </div>
          <div className="tile t-lime" data-reveal>
            <span className="tile-ico">🎙</span>
            <h3>Voice that keeps time</h3>
            <div className="wave" aria-hidden>{Array.from({ length: 18 }, (_, i) => <i key={i} style={{ animationDelay: `${i * 0.07}s` }} />)}</div>
          </div>
          <div className="tile t-pink" data-reveal>
            <span className="tile-ico">🗓</span>
            <h3>Autopilot calendar</h3>
            <div className="mini-cal" aria-hidden>{Array.from({ length: 14 }, (_, i) => <i key={i} className={i % 3 === 0 ? 'a' : i % 3 === 1 ? 'b' : ''} />)}</div>
          </div>
          <div className="tile t-tangerine" data-reveal>
            <span className="tile-ico">⬇</span>
            <h3>Export real video</h3>
            <p>One click records the short to a .webm with music, ready to upload anywhere.</p>
          </div>
          <div className="tile t-ink span2" data-reveal>
            <span className="tile-ico">🎨</span>
            <h3>Four looks, six motion scenes</h3>
            <div className="swatches">
              <span style={{ background: 'linear-gradient(135deg,#FFB4D6,#B7A6FF)' }}>Candy</span>
              <span style={{ background: 'linear-gradient(135deg,#0E0B1A,#1D1240)', color: '#D8FF3E' }}>Neon</span>
              <span style={{ background: 'linear-gradient(135deg,#FFF6EC,#FFE3C2)' }}>Paper</span>
              <span style={{ background: 'linear-gradient(135deg,#0B1030,#4B2A9E)', color: '#FFE066' }}>Cosmic</span>
            </div>
          </div>
        </div>
      </section>

      {stats && (
        <section className="stats-band">
          <Stat value={stats.videos} label="shorts generated" color="var(--lime)" />
          <Stat value={stats.posted} label="posts live" color="var(--pink)" />
          <Stat value={stats.views} label="demo views" color="var(--aqua)" />
          <Stat value={stats.scheduled} label="queued by autopilot" color="var(--butter)" />
        </section>
      )}

      <Marquee dark reverse items={['Hook', 'Facts', 'Sources', 'Voiceover', 'Captions', 'Music', 'Render', 'Schedule', 'Post']} />

      <section className="cta-card" data-reveal>
        <p className="mono">READY WHEN YOU ARE</p>
        <h2 className="display">Your first short is <span className="serif">one click</span> away.</h2>
        <Link to="/studio" viewTransition className="pill dark big" onMouseMove={magnetic} onMouseLeave={unmagnet}>Open the studio →</Link>
      </section>
    </>
  );
}
