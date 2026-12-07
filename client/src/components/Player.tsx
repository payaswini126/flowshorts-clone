import { useCallback, useEffect, useRef, useState } from 'react';
import type { Mood, Script, Style } from '../lib/api';
import { Music } from '../lib/audio';
import { drawFrame, sceneAt } from '../lib/render';

interface Props {
  script: Script;
  style: Style;
  music?: Mood;
  voiceName?: string | null;
  autoPlay?: boolean;
  compact?: boolean;
  title?: string;
}

const W = 360, H = 640;

/** Plays a script as a 9:16 short with optional browser voiceover and generated music, and can export it as WebM. */
export function Player({ script, style, music = 'upbeat', voiceName, autoPlay = false, compact = false, title }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [voiceOn, setVoiceOn] = useState(!compact);
  const [musicOn, setMusicOn] = useState(!compact);
  const [recording, setRecording] = useState(false);
  const tRef = useRef(0);
  const lastScene = useRef(-1);
  const musicRef = useRef<Music | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);

  const draw = useCallback((time: number) => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (ctx) drawFrame(ctx, script, style, time, W * 2, H * 2);
  }, [script, style]);

  // Reset when the script changes.
  useEffect(() => { tRef.current = 0; setT(0); lastScene.current = -1; draw(0.8); }, [script, draw]);
  useEffect(() => { document.fonts?.ready.then(() => draw(tRef.current || 0.8)); }, [draw]);

  const speak = useCallback((text: string, dur: number) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const voice = window.speechSynthesis.getVoices().find((v) => v.name === voiceName);
    if (voice) u.voice = voice;
    const words = text.split(/\s+/).length;
    u.rate = Math.min(1.5, Math.max(0.85, words / dur / 2.5));
    window.speechSynthesis.speak(u);
  }, [voiceName]);

  const stopAudio = useCallback(() => {
    musicRef.current?.stop();
    musicRef.current = null;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }, []);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let prev = performance.now();
    if (musicOn && !musicRef.current) {
      try { musicRef.current = new Music(music); musicRef.current.start(); } catch { /* audio unavailable */ }
    }
    const loop = (now: number) => {
      const dt = (now - prev) / 1000;
      prev = now;
      let nt = tRef.current + dt;
      if (nt >= script.duration) {
        if (recRef.current) { recRef.current.stop(); nt = script.duration - 0.01; tRef.current = nt; draw(nt); setPlaying(false); return; }
        nt = compact ? 0 : script.duration - 0.01;
        if (!compact) { tRef.current = nt; draw(nt); setT(nt); setPlaying(false); return; }
        lastScene.current = -1;
      }
      tRef.current = nt;
      const sc = sceneAt(script, nt);
      if (sc.index !== lastScene.current) {
        lastScene.current = sc.index;
        if (voiceOn && !recRef.current) speak(sc.text, sc.duration);
      }
      draw(nt);
      setT(nt);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); stopAudio(); };
  }, [playing, script, draw, voiceOn, musicOn, music, speak, stopAudio, compact]);

  useEffect(() => { if (autoPlay) setPlaying(true); }, [autoPlay]);
  useEffect(() => () => stopAudio(), [stopAudio]);

  const toggle = () => {
    if (!playing && tRef.current >= script.duration - 0.05) { tRef.current = 0; lastScene.current = -1; }
    setPlaying((p) => !p);
  };
  const seek = (v: number) => { tRef.current = v; lastScene.current = -1; setT(v); draw(v); if ('speechSynthesis' in window) window.speechSynthesis.cancel(); };

  const exportVideo = () => {
    const c = canvas.current;
    if (!c || !('MediaRecorder' in window)) return alert('Video export needs a browser with MediaRecorder (Chrome, Edge, Firefox).');
    const stream = c.captureStream(30);
    let m: Music | null = null;
    if (musicOn) {
      try {
        m = new Music(music);
        const dest = m.ctx.createMediaStreamDestination();
        m.out.connect(dest);
        dest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
      } catch { m = null; }
    }
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4_000_000 });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = () => {
      m?.stop();
      recRef.current = null;
      setRecording(false);
      const url = URL.createObjectURL(new Blob(chunks, { type: 'video/webm' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${script.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.webm`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    };
    stopAudio();
    recRef.current = rec;
    tRef.current = 0; lastScene.current = -1;
    rec.start(250);
    m?.start();
    setRecording(true);
    setPlaying(true);
  };

  const scene = sceneAt(script, t);
  return (
    <div className={`player ${compact ? 'compact' : ''}`}>
      <div className="phone">
        <div className="phone-notch" aria-hidden />
        <canvas ref={canvas} width={W * 2} height={H * 2} role="img" aria-label={`Short video preview: ${title ?? script.title}. Current caption: ${scene.text}`} onClick={toggle} />
        {!playing && (
          <button className="big-play" onClick={toggle} aria-label="Play short">▶</button>
        )}
        {recording && <span className="rec-badge">● REC {t.toFixed(1)}s</span>}
      </div>
      {!compact && (
        <div className="controls">
          <button className="pill dark" onClick={toggle} disabled={recording}>{playing ? '❚❚ Pause' : '▶ Play'}</button>
          <input type="range" min={0} max={script.duration} step={0.05} value={t} onChange={(e) => seek(Number(e.target.value))} aria-label="Seek" disabled={recording} />
          <span className="mono small">{t.toFixed(1)} / {script.duration.toFixed(0)}s</span>
          <div className="row gap-s wrap">
            <button className={`chip ${voiceOn ? 'on' : ''}`} aria-pressed={voiceOn} onClick={() => setVoiceOn((v) => !v)}>🎙 Voice</button>
            <button className={`chip ${musicOn ? 'on' : ''}`} aria-pressed={musicOn} onClick={() => setMusicOn((v) => !v)}>🎵 Music</button>
            <button className="chip lime" onClick={exportVideo} disabled={recording}>{recording ? 'Rendering…' : '⬇ Export .webm'}</button>
          </div>
        </div>
      )}
    </div>
  );
}
