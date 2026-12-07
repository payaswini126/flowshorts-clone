import { createRequire } from 'node:module';
import path from 'node:path';
import type { DatabaseSync as DatabaseSyncType } from 'node:sqlite';
import { writeScript, type Script } from '../services/script.js';

/**
 * SQLite through Node's built-in node:sqlite (no native add-on to compile).
 * On Vercel the only writable place is /tmp, so the file lives there and is
 * re-seeded whenever a fresh function instance starts with an empty /tmp.
 */
const file = process.env.LOOPSHORTS_DB ?? (process.env.VERCEL ? '/tmp/loopshorts.db' : path.resolve(process.cwd(), 'loopshorts.sqlite'));

// Loaded with require so bundlers (Vite/Vitest, Vercel) leave the built-in module alone.
const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite') as typeof import('node:sqlite');
type DatabaseSync = DatabaseSyncType;

let db: DatabaseSync | null = null;

export const PLATFORMS = ['youtube', 'tiktok', 'instagram'] as const;
export type Platform = (typeof PLATFORMS)[number];

export function getDb(): DatabaseSync {
  if (db) return db;
  db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = ${file === ':memory:' ? 'MEMORY' : 'WAL'};
    CREATE TABLE IF NOT EXISTS videos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      niche TEXT NOT NULL,
      topic TEXT,
      length INTEGER NOT NULL,
      style TEXT NOT NULL,
      music TEXT NOT NULL,
      voice TEXT,
      script TEXT NOT NULL,
      series_id INTEGER,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS channels (
      platform TEXT PRIMARY KEY,
      handle TEXT NOT NULL,
      connected INTEGER NOT NULL DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS series (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      niche TEXT NOT NULL,
      post_time TEXT NOT NULL,
      length INTEGER NOT NULL,
      style TEXT NOT NULL,
      platforms TEXT NOT NULL,
      tz_offset INTEGER NOT NULL DEFAULT -330,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id INTEGER NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
      platform TEXT NOT NULL,
      status TEXT NOT NULL,
      scheduled_at TEXT NOT NULL,
      posted_at TEXT,
      url TEXT
    );
  `);
  const count = db.prepare('SELECT COUNT(*) AS n FROM channels').get() as { n: number };
  if (count.n === 0) seed(db);
  return db;
}

export function insertVideo(d: DatabaseSync, v: { script: Script; topic?: string | null; length: number; style: string; music: string; voice?: string | null; seriesId?: number | null; createdAt?: string }) {
  const r = d
    .prepare('INSERT INTO videos (title, niche, topic, length, style, music, voice, script, series_id, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)')
    .run(v.script.title, v.script.niche, v.topic ?? null, v.length, v.style, v.music, v.voice ?? null, JSON.stringify(v.script), v.seriesId ?? null, v.createdAt ?? new Date().toISOString());
  return Number(r.lastInsertRowid);
}

export function insertPost(d: DatabaseSync, videoId: number, platform: Platform, scheduledAt: string) {
  const r = d.prepare("INSERT INTO posts (video_id, platform, status, scheduled_at) VALUES (?,?, 'scheduled', ?)").run(videoId, platform, scheduledAt);
  return Number(r.lastInsertRowid);
}

/**
 * Next `days` daily slots at HH:MM in the creator's time zone, after `from`.
 * tzOffset uses the JS getTimezoneOffset() convention (IST = -330).
 */
export function nextSlots(time: string, days: number, from = new Date(), tzOffset = -330): Date[] {
  const [h, m] = time.split(':').map(Number);
  const shift = -tzOffset * 60000;
  const local = new Date(from.getTime() + shift);
  local.setUTCHours(h, m, 0, 0);
  let first = local.getTime() - shift;
  if (first <= from.getTime()) first += 86400000;
  return Array.from({ length: days }, (_, i) => new Date(first + i * 86400000));
}

function seed(d: DatabaseSync) {
  const ch = d.prepare('INSERT INTO channels (platform, handle, connected) VALUES (?,?,?)');
  ch.run('youtube', '@loopfacts', 1);
  ch.run('tiktok', '@loopfacts', 1);
  ch.run('instagram', '@loop.facts', 0);

  const now = Date.now();
  const niches = ['space', 'ocean', 'animals', 'history', 'mind', 'money', 'space', 'animals'];
  const styles = ['candy', 'neon', 'paper', 'cosmic'];
  const moods = ['upbeat', 'chill', 'epic'];
  niches.forEach((niche, i) => {
    const length = [30, 45, 30, 60][i % 4];
    const created = new Date(now - (8 - i) * 86400000 - 3 * 3600000).toISOString();
    const script = writeScript({ niche, length, seed: 1000 + i * 37 });
    const id = insertVideo(d, { script, length, style: styles[i % 4], music: moods[i % 3], createdAt: created });
    const platforms: Platform[] = i % 2 ? ['youtube', 'tiktok'] : ['youtube'];
    for (const p of platforms) {
      const postedAt = new Date(new Date(created).getTime() + 2 * 3600000).toISOString();
      d.prepare("INSERT INTO posts (video_id, platform, status, scheduled_at, posted_at, url) VALUES (?,?, 'posted', ?, ?, ?)").run(id, p, postedAt, postedAt, mockUrl(p, id));
    }
  });

  // An always-on series that keeps a week of shorts queued.
  const sr = d
    .prepare('INSERT INTO series (name, niche, post_time, length, style, platforms, active, created_at) VALUES (?,?,?,?,?,?,1,?)')
    .run('Daily Space Oddities', 'space', '18:30', 30, 'cosmic', JSON.stringify(['youtube', 'tiktok']), new Date(now - 9 * 86400000).toISOString());
  queueSeries(d, Number(sr.lastInsertRowid), 5);
}

export function queueSeries(d: DatabaseSync, seriesId: number, days = 7) {
  const s = d.prepare('SELECT * FROM series WHERE id = ?').get(seriesId) as { id: number; niche: string; post_time: string; length: number; style: string; platforms: string; tz_offset: number } | undefined;
  if (!s) return 0;
  const platforms = JSON.parse(s.platforms) as Platform[];
  const slots = nextSlots(s.post_time, days, new Date(), s.tz_offset);
  slots.forEach((slot, i) => {
    const script = writeScript({ niche: s.niche, length: s.length, seed: slot.getTime() / 1000 + seriesId * 13 + i });
    const vid = insertVideo(d, { script, length: s.length, style: s.style, music: 'upbeat', seriesId });
    for (const p of platforms) insertPost(d, vid, p, slot.toISOString());
  });
  return slots.length;
}

export const mockUrl = (p: string, id: number) =>
  p === 'youtube' ? `https://youtube.com/shorts/demo-${id}` : p === 'tiktok' ? `https://tiktok.com/@loopfacts/video/demo-${id}` : `https://instagram.com/reel/demo-${id}`;

/** "Auto-poster": anything scheduled in the past goes live (simulated publish). */
export function publishDue(d: DatabaseSync, now = new Date()) {
  const due = d.prepare("SELECT p.id, p.video_id, p.platform, c.connected FROM posts p LEFT JOIN channels c ON c.platform = p.platform WHERE p.status = 'scheduled' AND p.scheduled_at <= ?").all(now.toISOString()) as { id: number; video_id: number; platform: string; connected: number | null }[];
  for (const p of due) {
    if (p.connected) d.prepare("UPDATE posts SET status='posted', posted_at=?, url=? WHERE id=?").run(now.toISOString(), mockUrl(p.platform, p.video_id), p.id);
    else d.prepare("UPDATE posts SET status='failed' WHERE id=?").run(p.id);
  }
  return due.length;
}

/** Deterministic, growing demo analytics so the dashboard feels alive without a real API. */
export function statsFor(postId: number, postedAt: string | null, now = Date.now()) {
  if (!postedAt) return { views: 0, likes: 0, shares: 0 };
  const hours = Math.max(0, (now - new Date(postedAt).getTime()) / 3600000);
  const base = 400 + ((postId * 7919) % 2600);
  const views = Math.round(base * Math.log2(2 + hours) * (1 + (postId % 5) * 0.35));
  return { views, likes: Math.round(views * (0.04 + (postId % 3) * 0.012)), shares: Math.round(views * 0.006) };
}

export function resetForTests() {
  db?.close();
  db = null;
}
