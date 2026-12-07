import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Player } from '../components/Player';
import { api, fmt, fmtTime, PLATFORM_META, type Video } from '../lib/api';
import { useReveal } from '../lib/motion';

export default function VideoPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const [video, setVideo] = useState<Video | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api.video(Number(id)).then(setVideo).catch((e) => setError(e.message)); }, [id]);
  useReveal([video]);

  if (error) return <section className="page narrow center"><p className="error">{error}</p><Link className="pill dark" to="/library">Back to library</Link></section>;
  if (!video) return <section className="page"><div className="phone skeleton" /></section>;

  const remove = async () => {
    if (!confirm('Delete this short and its posts?')) return;
    await api.deleteVideo(video.id);
    nav('/library', { viewTransition: true });
  };

  return (
    <section className="page">
      <Link to="/library" viewTransition className="back mono">← LIBRARY</Link>
      <div className="result">
        <div data-reveal><Player script={video.script} style={video.style} music={video.music} voiceName={video.voice} title={video.title} /></div>
        <div className="result-side">
          <div className="panel" data-reveal>
            <p className="mono eyebrow">{video.script.nicheLabel.toUpperCase()} · {video.style.toUpperCase()} · {video.music.toUpperCase()}</p>
            <h1 className="h3">{video.title}</h1>
            <ol className="script">
              {video.script.scenes.map((s) => (
                <li key={s.index}>
                  <span className="mono tiny">{s.start.toFixed(1)}s · {s.kind.toUpperCase()}</span>
                  <p>{s.emoji} {s.text}</p>
                  {s.source && <span className="src">✓ {s.source}</span>}
                </li>
              ))}
            </ol>
          </div>
          <div className="panel" data-reveal>
            <p className="mono eyebrow">DISTRIBUTION</p>
            {video.posts.length === 0 && <p className="muted">Not posted yet. Post it from the <Link to="/studio">studio</Link> next time.</p>}
            <ul className="post-results">
              {video.posts.map((p) => (
                <li key={p.id} className={p.status}>
                  <b style={{ color: PLATFORM_META[p.platform].color }}>●</b> <b>{PLATFORM_META[p.platform].label}</b> · {p.status}
                  {p.status === 'posted' ? ` · ${fmt(p.stats.views)} views · ${fmt(p.stats.likes)} likes` : ` · ${fmtTime(p.scheduledAt)}`}
                </li>
              ))}
            </ul>
            <button className="pill ghost-dark" onClick={remove}>Delete short</button>
          </div>
        </div>
      </div>
    </section>
  );
}
