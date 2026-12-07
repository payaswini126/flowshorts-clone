import { useCallback, useEffect, useMemo, useState } from 'react';
import { PillToggle } from '../components/Toggle';
import { api, fmtTime, PLATFORM_META, type Channel, type Niche, type Platform, type Post, type Series, type Style } from '../lib/api';
import { useReveal } from '../lib/motion';

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

export default function Autopilot() {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [series, setSeries] = useState<Series[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [niches, setNiches] = useState<Niche[]>([]);
  const [form, setForm] = useState({ name: 'Daily Deep Ocean', niche: 'ocean', postTime: '09:00', length: 30, style: 'neon' as Style, platforms: ['youtube', 'tiktok'] as Platform[] });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api.channels().then(setChannels).catch((e) => setError(e.message));
    api.series().then(setSeries).catch(() => undefined);
    api.posts().then(setPosts).catch(() => undefined);
  }, []);
  useEffect(() => { load(); api.niches().then(setNiches).catch(() => undefined); }, [load]);
  useReveal([series.length, posts.length, channels.length]);

  const days = useMemo(() => {
    const start = new Date(); start.setHours(0, 0, 0, 0);
    return Array.from({ length: 14 }, (_, i) => new Date(start.getTime() + i * 86400000));
  }, []);
  const byDay = useMemo(() => {
    const m = new Map<string, Post[]>();
    posts.filter((p) => p.status === 'scheduled' || p.status === 'posted').forEach((p) => {
      const k = dayKey(new Date(p.status === 'posted' && p.postedAt ? p.postedAt : p.scheduledAt));
      m.set(k, [...(m.get(k) ?? []), p]);
    });
    return m;
  }, [posts]);
  const upcoming = posts.filter((p) => p.status === 'scheduled').sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt)).slice(0, 8);

  const toggleChannel = async (p: Platform) => { await api.toggleChannel(p); load(); };
  const toggleSeries = async (id: number) => { await api.toggleSeries(id); load(); };
  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(''); setMsg('');
    try {
      const r = await api.createSeries({ ...form, tzOffset: new Date().getTimezoneOffset() });
      setMsg(`Series started: ${r.queued} shorts generated and queued for the next week.`);
      load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="page">
      <header className="page-head" data-reveal>
        <p className="mono eyebrow">AUTOPILOT · {series.filter((s) => s.active).length} SERIES RUNNING</p>
        <h1 className="display h1">Set it, <span className="serif">forget it.</span></h1>
        <p className="lede">A series generates a fresh short every day and posts it at your time. Posting here is simulated: due posts flip to live whenever the app checks in.</p>
      </header>

      <div className="channels">
        {channels.map((c) => (
          <div key={c.platform} className={`channel ${c.connected ? 'on' : ''}`} style={{ ['--c' as string]: PLATFORM_META[c.platform].color }} data-reveal>
            <span className="ch-badge mono">{PLATFORM_META[c.platform].short}</span>
            <div>
              <h3>{PLATFORM_META[c.platform].label}</h3>
              <p className="mono small">{c.handle}</p>
            </div>
            <button className={`switch ${c.connected ? 'on' : ''}`} role="switch" aria-checked={c.connected} aria-label={`${c.connected ? 'Disconnect' : 'Connect'} ${PLATFORM_META[c.platform].label}`} onClick={() => toggleChannel(c.platform)}><span /></button>
          </div>
        ))}
      </div>

      <div className="auto-grid">
        <div className="panel" data-reveal>
          <p className="mono eyebrow">NEXT 14 DAYS</p>
          <div className="cal">
            {days.map((d) => {
              const list = byDay.get(dayKey(d)) ?? [];
              return (
                <div key={d.toISOString()} className={`cal-day ${dayKey(d) === dayKey(new Date()) ? 'today' : ''}`}>
                  <span className="mono tiny">{d.toLocaleDateString([], { weekday: 'short' })}</span>
                  <b>{d.getDate()}</b>
                  <span className="cal-dots">{list.slice(0, 4).map((p) => <i key={p.id} style={{ background: PLATFORM_META[p.platform].color }} title={`${PLATFORM_META[p.platform].label}: ${p.title}`} />)}</span>
                </div>
              );
            })}
          </div>
          <div className="legend small">{(Object.keys(PLATFORM_META) as Platform[]).map((p) => <span key={p}><i style={{ background: PLATFORM_META[p].color }} />{PLATFORM_META[p].label}</span>)}</div>
          <p className="mono eyebrow mt">UP NEXT</p>
          <ul className="queue">
            {upcoming.map((p) => (
              <li key={p.id}>
                <span className="mono tiny">{fmtTime(p.scheduledAt)}</span>
                <span className="q-title">{p.title}</span>
                <i style={{ background: PLATFORM_META[p.platform].color }}>{PLATFORM_META[p.platform].short}</i>
              </li>
            ))}
            {upcoming.length === 0 && <li className="muted">Nothing queued. Start a series →</li>}
          </ul>
        </div>

        <div className="stack">
          <form className="panel form" onSubmit={create} data-reveal>
            <p className="mono eyebrow">NEW SERIES</p>
            <label className="small" htmlFor="sname">Name</label>
            <input id="sname" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2} maxLength={60} />
            <label className="small" htmlFor="sniche">Niche</label>
            <select id="sniche" className="input" value={form.niche} onChange={(e) => setForm({ ...form, niche: e.target.value })}>
              {niches.map((n) => <option key={n.id} value={n.id}>{n.emoji} {n.label}</option>)}
            </select>
            <label className="small" htmlFor="stime">Post daily at</label>
            <input id="stime" type="time" className="input" value={form.postTime} onChange={(e) => setForm({ ...form, postTime: e.target.value })} required />
            <PillToggle label="Look" value={form.style} onChange={(v) => setForm({ ...form, style: v })} options={(['candy', 'neon', 'paper', 'cosmic'] as Style[]).map((s) => ({ value: s, label: s }))} />
            <div className="row gap-s wrap">
              {(Object.keys(PLATFORM_META) as Platform[]).map((p) => (
                <label key={p} className={`check ${form.platforms.includes(p) ? 'on' : ''}`} style={{ ['--c' as string]: PLATFORM_META[p].color }}>
                  <input type="checkbox" checked={form.platforms.includes(p)} onChange={(e) => setForm({ ...form, platforms: e.target.checked ? [...form.platforms, p] : form.platforms.filter((x) => x !== p) })} />
                  {PLATFORM_META[p].short}
                </label>
              ))}
            </div>
            <button className="pill lime full" disabled={busy || !form.platforms.length}>{busy ? 'Queuing a week…' : 'Start series ✦'}</button>
            {msg && <p className="ok" role="status">{msg}</p>}
            {error && <p className="error" role="alert">{error}</p>}
          </form>

          <div className="panel" data-reveal>
            <p className="mono eyebrow">SERIES</p>
            <ul className="series">
              {series.map((s) => (
                <li key={s.id}>
                  <div>
                    <b>{s.name}</b>
                    <span className="mono tiny">DAILY {s.postTime} · {s.platforms.map((p) => PLATFORM_META[p].short).join('+')} · {s.videos} SHORTS</span>
                  </div>
                  <button className={`switch ${s.active ? 'on' : ''}`} role="switch" aria-checked={s.active} aria-label={`${s.active ? 'Pause' : 'Resume'} ${s.name}`} onClick={() => toggleSeries(s.id)}><span /></button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
