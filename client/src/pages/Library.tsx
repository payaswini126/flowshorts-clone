import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Thumb } from '../components/Thumb';
import { PillToggle } from '../components/Toggle';
import { api, fmt, PLATFORM_META, type Niche, type Stats, type Video } from '../lib/api';
import { useCountUp, useReveal } from '../lib/motion';

function Kpi({ label, value, color, icon }: { label: string; value: number; color: string; icon: string }) {
  const [ref, v] = useCountUp(value);
  return (
    <div className="kpi" style={{ background: color }} data-reveal>
      <span className="kpi-ico" aria-hidden>{icon}</span>
      <span className="kpi-num" ref={ref as React.RefObject<HTMLSpanElement>}>{fmt(v)}</span>
      <span className="kpi-label">{label}</span>
    </div>
  );
}

export default function Library() {
  const [videos, setVideos] = useState<Video[] | null>(null);
  const [niches, setNiches] = useState<Niche[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [filter, setFilter] = useState('all');
  const [hover, setHover] = useState<number | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api.videos().then(setVideos).catch((e) => setError(e.message));
    api.niches().then(setNiches).catch(() => undefined);
    api.stats().then(setStats).catch(() => undefined);
  }, []);
  const shown = useMemo(() => (videos ?? []).filter((v) => filter === 'all' || v.niche === filter), [videos, filter]);
  useReveal([shown.length, stats]);
  const nicheOf = (id: string) => niches.find((n) => n.id === id);

  return (
    <section className="page">
      <header className="page-head" data-reveal>
        <p className="mono eyebrow">LIBRARY · {videos?.length ?? '…'} SHORTS</p>
        <h1 className="display h1">Your <span className="serif">reel</span> shelf.</h1>
        <p className="lede">Every short you have generated, with live (simulated) stats from each platform. Hover a card to preview it.</p>
      </header>
      {stats && (
        <div className="kpis">
          <Kpi label="Total views" value={stats.views} color="var(--lime)" icon="👀" />
          <Kpi label="Likes" value={stats.likes} color="var(--pink)" icon="💖" />
          <Kpi label="Posts live" value={stats.posted} color="var(--aqua)" icon="📡" />
          <Kpi label="In the queue" value={stats.scheduled} color="var(--butter)" icon="⏳" />
        </div>
      )}
      <div className="filter-row" data-reveal>
        <PillToggle label="Filter by niche" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, ...niches.map((n) => ({ value: n.id, label: `${n.emoji} ${n.label.split(' ')[0]}` }))]} />
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {!videos && !error && <div className="grid">{Array.from({ length: 6 }, (_, i) => <div key={i} className="vcard skeleton" />)}</div>}
      <div className="grid">
        {shown.map((v) => {
          const views = v.posts.reduce((s, p) => s + p.stats.views, 0);
          const n = nicheOf(v.niche);
          return (
            <Link to={`/video/${v.id}`} viewTransition key={v.id} className="vcard" data-reveal onMouseEnter={() => setHover(v.id)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(v.id)} onBlur={() => setHover(null)}>
              <div className="vthumb">
                <Thumb script={v.script} style={v.style} hovering={hover === v.id} />
                <span className="vlen mono">{v.script.duration.toFixed(0)}s</span>
              </div>
              <div className="vmeta">
                <span className="tag" style={{ ['--c' as string]: n?.color ?? '#7B5CFF' }}>{n?.emoji} {n?.label ?? v.niche}</span>
                <h3>{v.title}</h3>
                <div className="row between small">
                  <span className="plats">{v.posts.length ? [...new Set(v.posts.map((p) => p.platform))].map((p) => <i key={p} style={{ background: PLATFORM_META[p].color }} title={PLATFORM_META[p].label}>{PLATFORM_META[p].short}</i>) : <em className="muted">Draft</em>}</span>
                  <span className="mono">{views ? `${fmt(views)} views` : v.posts.some((p) => p.status === 'scheduled') ? 'Scheduled' : '—'}</span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
      {videos && shown.length === 0 && <p className="muted center">No shorts in this niche yet. <Link to="/studio">Make one</Link>.</p>}
    </section>
  );
}
