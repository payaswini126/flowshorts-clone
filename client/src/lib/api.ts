import { syncFetch } from './wsync';
export interface CaptionWord { w: string; t: number }
export interface Scene {
  index: number;
  kind: 'hook' | 'fact' | 'cta';
  text: string;
  emoji: string;
  motif: 'orbs' | 'stars' | 'waves' | 'grid' | 'bubbles' | 'rays';
  start: number;
  duration: number;
  words: CaptionWord[];
  source?: string;
}
export interface Script {
  title: string;
  niche: string;
  nicheLabel: string;
  color: string;
  duration: number;
  scenes: Scene[];
  hashtags: string[];
  sources: string[];
  wordCount: number;
}
export type Platform = 'youtube' | 'tiktok' | 'instagram';
export interface Post {
  id: number;
  videoId: number;
  platform: Platform;
  status: 'scheduled' | 'posted' | 'failed' | 'cancelled';
  scheduledAt: string;
  postedAt: string | null;
  url: string | null;
  stats: { views: number; likes: number; shares: number };
  title?: string;
  niche?: string;
}
export interface Video {
  id: number;
  title: string;
  niche: string;
  topic: string | null;
  length: number;
  style: Style;
  music: Mood;
  voice: string | null;
  seriesId: number | null;
  createdAt: string;
  script: Script;
  posts: Post[];
}
export type Style = 'candy' | 'neon' | 'paper' | 'cosmic';
export type Mood = 'upbeat' | 'chill' | 'epic';
export interface Niche { id: string; label: string; emoji: string; color: string; factCount: number }
export interface Channel { platform: Platform; handle: string; connected: boolean }
export interface Series { id: number; name: string; niche: string; postTime: string; length: number; style: Style; platforms: Platform[]; active: boolean; videos: number; createdAt: string }
export interface Stats { videos: number; posted: number; scheduled: number; views: number; likes: number; shares: number; byPlatform: Record<Platform, number> }

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await syncFetch(`/api${path}`, { headers: { 'Content-Type': 'application/json' }, ...init });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.issues?.join(', ') || body.error || `Request failed (${res.status})`);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

export const api = {
  niches: () => req<Niche[]>('/niches'),
  videos: () => req<Video[]>('/videos'),
  video: (id: number) => req<Video>(`/videos/${id}`),
  deleteVideo: (id: number) => req<void>(`/videos/${id}`, { method: 'DELETE' }),
  generate: (body: { niche: string; topic?: string; length: number; style: Style; music: Mood; voice?: string }) =>
    req<Video>('/videos/generate', { method: 'POST', body: JSON.stringify(body) }),
  post: (body: { videoId: number; platforms: Platform[]; scheduledAt?: string }) => req<Post[]>('/posts', { method: 'POST', body: JSON.stringify(body) }),
  posts: () => req<Post[]>('/posts'),
  channels: () => req<Channel[]>('/channels'),
  toggleChannel: (p: Platform) => req<Channel>(`/channels/${p}/toggle`, { method: 'POST' }),
  series: () => req<Series[]>('/series'),
  createSeries: (body: { name: string; niche: string; postTime: string; length: number; style: Style; platforms: Platform[]; tzOffset: number }) =>
    req<{ id: number; queued: number }>('/series', { method: 'POST', body: JSON.stringify(body) }),
  toggleSeries: (id: number) => req<{ id: number; active: boolean }>(`/series/${id}/toggle`, { method: 'POST' }),
  stats: () => req<Stats>('/stats'),
};

export const PLATFORM_META: Record<Platform, { label: string; color: string; short: string }> = {
  youtube: { label: 'YouTube Shorts', color: '#FF4F4F', short: 'YT' },
  tiktok: { label: 'TikTok', color: '#2FD3C4', short: 'TT' },
  instagram: { label: 'Instagram Reels', color: '#FF4F9A', short: 'IG' },
};

export const fmt = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}k` : String(n));
export const fmtTime = (iso: string) =>
  new Date(iso).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
