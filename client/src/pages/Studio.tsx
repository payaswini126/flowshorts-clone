import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Player } from '../components/Player';
import { PillToggle } from '../components/Toggle';
import { api, fmtTime, PLATFORM_META, type Channel, type Mood, type Niche, type Platform, type Post, type Style, type Video } from '../lib/api';
import { reducedMotion, useReveal } from '../lib/motion';

const PIPELINE = ['Writing hook & script', 'Fact-checking against sources', 'Painting scenes', 'Timing voiceover', 'Burning captions', 'Mixing music & rendering'];
const SUGGEST = ['everest', 'sleep', 'moon', 'bees', 'inflation', 'egypt'];
const STYLES: { v: Style; bg: string }[] = [
  { v: 'candy', bg: 'linear-gradient(135deg,#FFB4D6,#B7A6FF)' },
  { v: 'neon', bg: 'linear-gradient(135deg,#0E0B1A,#3B1E8C)' },
  { v: 'paper', bg: 'linear-gradient(135deg,#FFF6EC,#FFD19A)' },
  { v: 'cosmic', bg: 'linear-gradient(135deg,#0B1030,#4B2A9E)' },
];

export default function Studio() {
  const [niches, setNiches] = useState<Niche[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [niche, setNiche] = useState('space');
  const [topic, setTopic] = useState('');
  const [length, setLength] = useState(30);
  const [style, setStyle] = useState<Style>('candy');
  const [music, setMusic] = useState<Mood>('upbeat');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voice, setVoice] = useState('');
  const [step, setStep] = useState(-1);
  const [video, setVideo] = useState<Video | null>(null);
  const [error, setError] = useState('');
  const [platforms, setPlatforms] = useState<Platform[]>(['youtube', 'tiktok']);
  const [when, setWhen] = useState('');
  const [posts, setPosts] = useState<Post[]>([]);
  const [posting, setPosting] = useState(false);
  useReveal([niches.length, video]);

  useEffect(() => {
    api.niches().then(setNiches).catch((e) => setError(e.message));
    api.channels().then(setChannels).catch(() => undefined);
    if ('speechSynthesis' in window) {
      const load = () => setVoices(window.speechSynthesis.getVoices().filter((v) => v.lang.startsWith('en')));
      load();
      window.speechSynthesis.onvoiceschanged = load;
    }
  }, []);

  const generate = async () => {
    setError(''); setVideo(null); setPosts([]);
    setStep(0);
    const fast = reducedMotion();
    try {
      const req = api.generate({ niche, topic: topic.trim() || undefined, length, style, music, voice: voice || undefined });
      for (let i = 1; i <= PIPELINE.length; i++) {
        await new Promise((r) => setTimeout(r, fast ? 60 : 380));
        setStep(i);
      }
      const v = await req;
      setVideo(v);
      setTimeout(() => document.getElementById('result')?.scrollIntoView({ behavior: fast ? 'auto' : 'smooth', block: 'start' }), 60);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setStep(-1);
    }
  };

  const publish = async () => {
    if (!video || !platforms.length) return;
    setPosting(true); setError('');
    try {
      const res = await api.post({ videoId: video.id, platforms, scheduledAt: when ? new Date(when).toISOString() : undefined });
      setPosts(res);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPosting(false);
    }
  };

  const busy = step >= 0;
  const connected = (p: Platform) => channels.find((c) => c.platform === p)?.connected;

  return (
    <section className="page">
      <header className="page-head" data-reveal>
        <p className="mono eyebrow">STUDIO · NEW SHORT</p>
        <h1 className="display h1">Cook up a <span className="serif">short.</span></h1>
        <p className="lede">Choose a niche and a vibe. The script, visuals, voice, captions and music are generated in seconds.</p>
      </header>

      <div className="studio">
        <form className="panel form" onSubmit={(e) => { e.preventDefault(); generate(); }} data-reveal>
          <fieldset>
            <legend>1 · Niche</legend>
            <div className="niche-grid">
              {niches.map((n) => (
                <button type="button" key={n.id} className={`niche ${niche === n.id ? 'on' : ''}`} style={{ ['--c' as string]: n.color }} aria-pressed={niche === n.id} onClick={() => setNiche(n.id)}>
                  <span className="niche-emoji" aria-hidden>{n.emoji}</span>
                  <span>{n.label}</span>
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend><label htmlFor="topic">2 · Topic (optional)</label></legend>
            <input id="topic" className="input" placeholder='e.g. "everest" or "sleep"' value={topic} maxLength={80} onChange={(e) => setTopic(e.target.value)} />
            <div className="row gap-s wrap">
              {SUGGEST.map((s) => <button type="button" key={s} className="chip" onClick={() => setTopic(s)}>{s}</button>)}
            </div>
          </fieldset>
          <fieldset>
            <legend>3 · Length</legend>
            <PillToggle label="Length" value={length} onChange={setLength} options={[{ value: 30, label: '30s' }, { value: 45, label: '45s' }, { value: 60, label: '60s' }]} />
          </fieldset>
          <fieldset>
            <legend>4 · Look</legend>
            <div className="row gap-s wrap">
              {STYLES.map((s) => (
                <button type="button" key={s.v} className={`swatch ${style === s.v ? 'on' : ''}`} aria-pressed={style === s.v} onClick={() => setStyle(s.v)}>
                  <span style={{ background: s.bg }} aria-hidden />{s.v}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>5 · Music & voice</legend>
            <PillToggle label="Music mood" value={music} onChange={setMusic} options={[{ value: 'upbeat', label: 'Upbeat' }, { value: 'chill', label: 'Chill' }, { value: 'epic', label: 'Epic' }]} />
            <label className="sr-only" htmlFor="voice">Voice</label>
            <select id="voice" className="input" value={voice} onChange={(e) => setVoice(e.target.value)}>
              <option value="">Default browser voice</option>
              {voices.map((v) => <option key={v.name} value={v.name}>{v.name}</option>)}
            </select>
          </fieldset>
          <button className="pill lime big full" disabled={busy || !niches.length}>{busy ? 'Generating…' : 'Generate short ✦'}</button>
          {error && <p className="error" role="alert">{error}</p>}
        </form>

        <div className="panel pipeline" aria-live="polite" data-reveal>
          <p className="mono eyebrow">RENDER PIPELINE</p>
          <ol>
            {PIPELINE.map((p, i) => {
              const state = busy ? (i < step ? 'done' : i === step ? 'run' : '') : video ? 'done' : '';
              return <li key={p} className={state}><span className="dot" aria-hidden />{p}{state === 'done' && <b> ✓</b>}</li>;
            })}
          </ol>
          {!video && !busy && <p className="muted small">Hit generate to watch the pipeline run. Your shorts save to the <Link to="/library" viewTransition>library</Link>.</p>}
        </div>
      </div>

      {video && (
        <div id="result" className="result">
          <div data-reveal>
            <Player script={video.script} style={video.style} music={video.music} voiceName={video.voice} title={video.title} />
          </div>
          <div className="result-side">
            <div className="panel" data-reveal>
              <p className="mono eyebrow">SCRIPT · {video.script.duration.toFixed(0)}s · {video.script.wordCount} WORDS</p>
              <h2 className="h3">{video.title}</h2>
              <ol className="script">
                {video.script.scenes.map((s) => (
                  <li key={s.index}>
                    <span className="mono tiny">{s.start.toFixed(1)}s · {s.kind.toUpperCase()}</span>
                    <p>{s.emoji} {s.text}</p>
                    {s.source && <span className="src">✓ {s.source}</span>}
                  </li>
                ))}
              </ol>
              <p className="mono tiny muted">{video.script.hashtags.join(' ')}</p>
            </div>
            <div className="panel" data-reveal>
              <p className="mono eyebrow">PUBLISH</p>
              <div className="row gap-s wrap">
                {(Object.keys(PLATFORM_META) as Platform[]).map((p) => (
                  <label key={p} className={`check ${platforms.includes(p) ? 'on' : ''}`} style={{ ['--c' as string]: PLATFORM_META[p].color }}>
                    <input type="checkbox" checked={platforms.includes(p)} onChange={(e) => setPlatforms((cur) => (e.target.checked ? [...cur, p] : cur.filter((x) => x !== p)))} />
                    {PLATFORM_META[p].label}{connected(p) === false && <em> (not connected)</em>}
                  </label>
                ))}
              </div>
              <label className="small" htmlFor="when">Schedule for later (leave empty to post now)</label>
              <input id="when" type="datetime-local" className="input" value={when} onChange={(e) => setWhen(e.target.value)} />
              <button className="pill dark full" onClick={publish} disabled={posting || !platforms.length}>{posting ? 'Posting…' : when ? 'Schedule post' : 'Post now'}</button>
              {posts.length > 0 && (
                <ul className="post-results">
                  {posts.map((p) => (
                    <li key={p.id} className={p.status}>
                      <b>{PLATFORM_META[p.platform].label}</b> · {p.status === 'posted' ? 'Live (simulated)' : p.status === 'failed' ? 'Failed: connect this channel in Autopilot' : `Scheduled ${fmtTime(p.scheduledAt)}`}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
