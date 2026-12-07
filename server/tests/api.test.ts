import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { nextSlots } from '../src/db/index.js';
import { writeScript } from '../src/services/script.js';

describe('script writer', () => {
  it('is deterministic for a seed and fits the chosen length', () => {
    const a = writeScript({ niche: 'space', length: 30, seed: 42 });
    const b = writeScript({ niche: 'space', length: 30, seed: 42 });
    expect(a).toEqual(b);
    expect(a.scenes[0].kind).toBe('hook');
    expect(a.scenes.at(-1)?.kind).toBe('cta');
    expect(a.scenes.filter((s) => s.kind === 'fact')).toHaveLength(3);
    expect(a.duration).toBeGreaterThanOrEqual(30);
    expect(a.sources).toHaveLength(3);
  });
  it('steers facts toward a topic across niches', () => {
    const s = writeScript({ niche: 'history', topic: 'everest', length: 30, seed: 7 });
    const texts = s.scenes.map((x) => x.text.toLowerCase()).join(' ');
    expect(texts).toContain('everest');
  });
  it('gives caption words increasing timestamps', () => {
    const s = writeScript({ niche: 'ocean', length: 45, seed: 3 });
    const times = s.scenes.flatMap((x) => x.words.map((w) => w.t));
    expect([...times].sort((x, y) => x - y)).toEqual(times);
  });
});

describe('scheduling', () => {
  it('computes IST daily slots', () => {
    const from = new Date('2026-12-07T10:00:00Z'); // 15:30 IST
    const [first, second] = nextSlots('18:30', 2, from, -330);
    expect(first.toISOString()).toBe('2026-12-07T13:00:00.000Z');
    expect(second.toISOString()).toBe('2026-12-08T13:00:00.000Z');
  });
});

describe('API', () => {
  it('serves seeded data', async () => {
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.videos).toBeGreaterThan(5);
    const videos = await request(app).get('/api/videos');
    expect(videos.body[0].script.scenes.length).toBeGreaterThan(3);
  });
  it('generates, posts and schedules a short', async () => {
    const gen = await request(app).post('/api/videos/generate').send({ niche: 'animals', length: 45, style: 'neon' });
    expect(gen.status).toBe(201);
    expect(gen.body.script.scenes.filter((s: { kind: string }) => s.kind === 'fact')).toHaveLength(4);
    const post = await request(app).post('/api/posts').send({ videoId: gen.body.id, platforms: ['youtube', 'instagram'] });
    expect(post.status).toBe(201);
    const statuses = Object.fromEntries(post.body.map((p: { platform: string; status: string }) => [p.platform, p.status]));
    expect(statuses).toEqual({ youtube: 'posted', instagram: 'failed' }); // Instagram is seeded as disconnected
  });
  it('rejects bad input', async () => {
    const r = await request(app).post('/api/videos/generate').send({ niche: 'nope' });
    expect(r.status).toBe(400);
  });
  it('creates and pauses a series', async () => {
    const r = await request(app).post('/api/series').send({ name: 'Ocean week', niche: 'ocean', postTime: '09:00', platforms: ['tiktok'] });
    expect(r.status).toBe(201);
    expect(r.body.queued).toBe(7);
    const t = await request(app).post(`/api/series/${r.body.id}/toggle`);
    expect(t.body.active).toBe(false);
  });
});
