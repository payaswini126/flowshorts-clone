import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { getDb, insertPost, insertVideo, PLATFORMS, publishDue, queueSeries, statsFor, type Platform } from './db/index.js';
import { NICHES } from './services/facts.js';
import { createSync, type SyncDb } from './wsync.js';
import { LENGTHS, MUSIC_MOODS, VISUAL_STYLES, writeScript, type Script } from './services/script.js';

type VideoRow = { id: number; title: string; niche: string; topic: string | null; length: number; style: string; music: string; voice: string | null; script: string; series_id: number | null; created_at: string };
type PostRow = { id: number; video_id: number; platform: string; status: string; scheduled_at: string; posted_at: string | null; url: string | null };

const platformEnum = z.enum(PLATFORMS);
const generateSchema = z.object({
  niche: z.string().refine((n) => NICHES.some((x) => x.id === n), 'Unknown niche'),
  topic: z.string().max(80).optional().default(''),
  length: z.coerce.number().refine((l) => (LENGTHS as readonly number[]).includes(l), 'Length must be 30, 45 or 60').default(30),
  style: z.enum(VISUAL_STYLES).default('candy'),
  music: z.enum(MUSIC_MOODS).default('upbeat'),
  voice: z.string().max(80).optional(),
});
const postSchema = z.object({
  videoId: z.number().int().positive(),
  platforms: z.array(platformEnum).min(1),
  scheduledAt: z.string().datetime().optional(),
});
const seriesSchema = z.object({
  name: z.string().min(2).max(60),
  niche: z.string().refine((n) => NICHES.some((x) => x.id === n), 'Unknown niche'),
  postTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM'),
  length: z.coerce.number().refine((l) => (LENGTHS as readonly number[]).includes(l)).default(30),
  style: z.enum(VISUAL_STYLES).default('candy'),
  platforms: z.array(platformEnum).min(1),
  tzOffset: z.number().int().min(-840).max(840).default(-330),
});

function toVideo(v: VideoRow, posts: PostRow[] = []) {
  return {
    id: v.id,
    title: v.title,
    niche: v.niche,
    topic: v.topic,
    length: v.length,
    style: v.style,
    music: v.music,
    voice: v.voice,
    seriesId: v.series_id,
    createdAt: v.created_at,
    script: JSON.parse(v.script) as Script,
    posts: posts.map(toPost),
  };
}
function toPost(p: PostRow) {
  return { id: p.id, videoId: p.video_id, platform: p.platform, status: p.status, scheduledAt: p.scheduled_at, postedAt: p.posted_at, url: p.url, stats: statsFor(p.id, p.posted_at) };
}

const wrap = (fn: (req: Request, res: Response) => unknown) => (req: Request, res: Response, next: NextFunction) => {
  try {
    fn(req, res);
  } catch (e) {
    next(e);
  }
};

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors());
  // The demo studio is one shared dataset; wsync keeps each browser's copy consistent across
  // serverless instances (every instance has its own /tmp SQLite file; see wsync.ts).
  app.use(createSync({
    db: () => getDb() as unknown as SyncDb,
    wsOf: () => 'studio',
    tables: [{ name: 'channels' }, { name: 'series' }, { name: 'videos' }, { name: 'posts' }],
  }).middleware);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', wrap((_req, res) => {
    const d = getDb();
    const n = d.prepare('SELECT COUNT(*) AS n FROM videos').get() as { n: number };
    res.json({ status: 'ok', videos: n.n, db: 'sqlite (node:sqlite)' });
  }));

  app.get('/api/niches', (_req, res) => {
    res.json(NICHES.map(({ id, label, emoji, color, facts }) => ({ id, label, emoji, color, factCount: facts.length })));
  });

  app.post('/api/videos/generate', wrap((req, res) => {
    const body = generateSchema.parse(req.body ?? {});
    const script = writeScript({ niche: body.niche, topic: body.topic, length: body.length });
    const d = getDb();
    const id = insertVideo(d, { script, topic: body.topic || null, length: body.length, style: body.style, music: body.music, voice: body.voice ?? null });
    const row = d.prepare('SELECT * FROM videos WHERE id = ?').get(id) as VideoRow;
    res.status(201).json(toVideo(row));
  }));

  app.get('/api/videos', wrap((req, res) => {
    const d = getDb();
    publishDue(d);
    const niche = typeof req.query.niche === 'string' ? req.query.niche : null;
    const rows = (niche ? d.prepare('SELECT * FROM videos WHERE niche = ? ORDER BY created_at DESC').all(niche) : d.prepare('SELECT * FROM videos ORDER BY created_at DESC').all()) as VideoRow[];
    const posts = d.prepare('SELECT * FROM posts').all() as PostRow[];
    res.json(rows.map((v) => toVideo(v, posts.filter((p) => p.video_id === v.id))));
  }));

  app.get('/api/videos/:id', wrap((req, res) => {
    const d = getDb();
    publishDue(d);
    const row = d.prepare('SELECT * FROM videos WHERE id = ?').get(Number(req.params.id)) as VideoRow | undefined;
    if (!row) return res.status(404).json({ error: 'Video not found' });
    const posts = d.prepare('SELECT * FROM posts WHERE video_id = ?').all(row.id) as PostRow[];
    res.json(toVideo(row, posts));
  }));

  app.delete('/api/videos/:id', wrap((req, res) => {
    const d = getDb();
    const id = Number(req.params.id);
    d.prepare('DELETE FROM posts WHERE video_id = ?').run(id);
    const r = d.prepare('DELETE FROM videos WHERE id = ?').run(id);
    res.status(r.changes ? 204 : 404).end();
  }));

  app.get('/api/channels', wrap((_req, res) => {
    const rows = getDb().prepare('SELECT * FROM channels').all() as { platform: string; handle: string; connected: number }[];
    res.json(rows.map((c) => ({ ...c, connected: !!c.connected })));
  }));

  app.post('/api/channels/:platform/toggle', wrap((req, res) => {
    const platform = platformEnum.parse(req.params.platform);
    const d = getDb();
    d.prepare('UPDATE channels SET connected = 1 - connected WHERE platform = ?').run(platform);
    const c = d.prepare('SELECT * FROM channels WHERE platform = ?').get(platform) as { platform: string; handle: string; connected: number };
    res.json({ ...c, connected: !!c.connected });
  }));

  app.post('/api/posts', wrap((req, res) => {
    const body = postSchema.parse(req.body ?? {});
    const d = getDb();
    const video = d.prepare('SELECT id FROM videos WHERE id = ?').get(body.videoId);
    if (!video) return res.status(404).json({ error: 'Video not found' });
    const when = body.scheduledAt ?? new Date().toISOString();
    const ids = body.platforms.map((p: Platform) => insertPost(d, body.videoId, p, when));
    publishDue(d);
    const rows = d.prepare(`SELECT * FROM posts WHERE id IN (${ids.map(() => '?').join(',')})`).all(...ids) as PostRow[];
    res.status(201).json(rows.map(toPost));
  }));

  app.get('/api/posts', wrap((_req, res) => {
    const d = getDb();
    publishDue(d);
    const rows = d.prepare('SELECT p.*, v.title, v.niche FROM posts p JOIN videos v ON v.id = p.video_id ORDER BY p.scheduled_at DESC').all() as (PostRow & { title: string; niche: string })[];
    res.json(rows.map((r) => ({ ...toPost(r), title: r.title, niche: r.niche })));
  }));

  app.get('/api/series', wrap((_req, res) => {
    const rows = getDb().prepare('SELECT s.*, (SELECT COUNT(*) FROM videos v WHERE v.series_id = s.id) AS videos FROM series s ORDER BY created_at DESC').all() as Record<string, unknown>[];
    res.json(rows.map((s) => ({ id: s.id, name: s.name, niche: s.niche, postTime: s.post_time, length: s.length, style: s.style, platforms: JSON.parse(String(s.platforms)), active: !!s.active, videos: s.videos, createdAt: s.created_at })));
  }));

  app.post('/api/series', wrap((req, res) => {
    const b = seriesSchema.parse(req.body ?? {});
    const d = getDb();
    const r = d
      .prepare('INSERT INTO series (name, niche, post_time, length, style, platforms, tz_offset, active, created_at) VALUES (?,?,?,?,?,?,?,1,?)')
      .run(b.name, b.niche, b.postTime, b.length, b.style, JSON.stringify(b.platforms), b.tzOffset, new Date().toISOString());
    const id = Number(r.lastInsertRowid);
    const queued = queueSeries(d, id, 7);
    res.status(201).json({ id, queued });
  }));

  app.post('/api/series/:id/toggle', wrap((req, res) => {
    const d = getDb();
    const id = Number(req.params.id);
    d.prepare('UPDATE series SET active = 1 - active WHERE id = ?').run(id);
    const s = d.prepare('SELECT active FROM series WHERE id = ?').get(id) as { active: number } | undefined;
    if (!s) return res.status(404).json({ error: 'Series not found' });
    // Pausing a series cancels its queued posts; resuming queues a fresh week.
    if (!s.active) d.prepare("UPDATE posts SET status='cancelled' WHERE status='scheduled' AND video_id IN (SELECT id FROM videos WHERE series_id = ?)").run(id);
    else queueSeries(d, id, 7);
    res.json({ id, active: !!s.active });
  }));

  app.get('/api/stats', wrap((_req, res) => {
    const d = getDb();
    publishDue(d);
    const posts = d.prepare('SELECT * FROM posts').all() as PostRow[];
    const posted = posts.filter((p) => p.status === 'posted');
    const totals = posted.reduce((a, p) => { const s = statsFor(p.id, p.posted_at); a.views += s.views; a.likes += s.likes; a.shares += s.shares; return a; }, { views: 0, likes: 0, shares: 0 });
    const videos = (d.prepare('SELECT COUNT(*) AS n FROM videos').get() as { n: number }).n;
    const byPlatform = Object.fromEntries(PLATFORMS.map((pl) => [pl, posted.filter((p) => p.platform === pl).reduce((s, p) => s + statsFor(p.id, p.posted_at).views, 0)]));
    res.json({ videos, posted: posted.length, scheduled: posts.filter((p) => p.status === 'scheduled').length, ...totals, byPlatform });
  }));

  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof z.ZodError) return res.status(400).json({ error: 'Invalid request', issues: err.issues.map((i) => `${i.path.join('.')}: ${i.message}`) });
    console.error(err);
    res.status(500).json({ error: 'Something went wrong' });
  });
  return app;
}

/** The Express app is default-exported; api/index.ts (the Vercel Function) imports it. */
const app = createApp();
export default app;
