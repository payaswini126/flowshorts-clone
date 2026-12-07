import { NICHES, nicheById, type Fact, type Niche } from './facts.js';

export const VISUAL_STYLES = ['candy', 'neon', 'paper', 'cosmic'] as const;
export const MUSIC_MOODS = ['upbeat', 'chill', 'epic'] as const;
export const LENGTHS = [30, 45, 60] as const;
export type VisualStyle = (typeof VISUAL_STYLES)[number];
export type MusicMood = (typeof MUSIC_MOODS)[number];
const MOTIFS = ['orbs', 'stars', 'waves', 'grid', 'bubbles', 'rays'] as const;

export interface CaptionWord { w: string; t: number }
export interface Scene {
  index: number;
  kind: 'hook' | 'fact' | 'cta';
  text: string;
  emoji: string;
  motif: (typeof MOTIFS)[number];
  start: number;
  duration: number;
  words: CaptionWord[];
  source?: string;
  factId?: string;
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
export interface ScriptInput {
  niche: string;
  topic?: string;
  length?: number;
  seed?: number;
}

const WORDS_PER_SECOND = 2.6;

/** Small deterministic PRNG so the same seed always writes the same short (handy for tests). */
export function rng(seed: number) {
  // mulberry32 with an integer hash of the seed, so neighbouring seeds diverge fast.
  let a = Math.imul((Math.floor(seed) ^ 0x9e3779b9) >>> 0, 0x85ebca6b) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Scores facts against a free-text topic; facts from every niche can match. */
export function pickFacts(niche: Niche, topic: string | undefined, count: number, rand: () => number): Fact[] {
  const terms = (topic ?? '').toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length > 2);
  const pool = terms.length ? NICHES.flatMap((n) => n.facts) : niche.facts;
  const scored = shuffle(pool, rand).map((f) => {
    const hay = (f.text + ' ' + f.keywords.join(' ')).toLowerCase();
    const score = terms.reduce((s, t) => s + (f.keywords.some((k) => k.startsWith(t) || t.startsWith(k)) ? 3 : hay.includes(t) ? 1 : 0), 0);
    const home = niche.facts.includes(f) ? 0.5 : 0;
    return { f, score: score + home };
  });
  scored.sort((a, b) => b.score - a.score);
  const picked = scored.slice(0, count).map((s) => s.f);
  // Top up from the chosen niche if the topic matched only a few facts.
  for (const f of shuffle(niche.facts, rand)) {
    if (picked.length >= count) break;
    if (!picked.includes(f)) picked.push(f);
  }
  return picked.slice(0, count);
}

function timeWords(text: string, start: number, duration: number): CaptionWord[] {
  const words = text.split(/\s+/).filter(Boolean);
  const step = duration / words.length;
  return words.map((w, i) => ({ w, t: +(start + i * step).toFixed(2) }));
}

function titleFor(niche: Niche, facts: Fact[], topic?: string) {
  const n = facts.length;
  if (topic && topic.trim()) {
    const t = topic.trim().replace(/\s+/g, ' ');
    return `${t.charAt(0).toUpperCase() + t.slice(1)} & more: ${n} facts you won't believe`;
  }
  const kw = facts[0].keywords[0];
  const Kw = kw.charAt(0).toUpperCase() + kw.slice(1);
  const templates = [`${Kw} and ${n - 1} more ${niche.label.toLowerCase()} facts that sound fake`, `${niche.label}: ${n} facts in under a minute`, `Wait, the ${kw} fact is actually TRUE?`, `${n} ${niche.label.toLowerCase()} facts, starting with ${kw}`];
  return templates[facts.reduce((s, f) => s + f.id.charCodeAt(f.id.length - 1), 0) % templates.length];
}

export function writeScript(input: ScriptInput): Script {
  const niche = nicheById(input.niche);
  if (!niche) throw new Error(`Unknown niche: ${input.niche}`);
  const length = LENGTHS.includes(input.length as 30) ? (input.length as number) : 30;
  const rand = rng(input.seed ?? Date.now());
  const factCount = length === 30 ? 3 : length === 45 ? 4 : 5;
  const facts = pickFacts(niche, input.topic, factCount, rand);
  const hook = niche.hooks[Math.floor(rand() * niche.hooks.length)];
  const cta = 'Follow for one more mind-blowing fact tomorrow.';

  const raw: Omit<Scene, 'start' | 'duration' | 'words' | 'index'>[] = [
    { kind: 'hook', text: hook, emoji: niche.emoji, motif: 'rays' },
    ...facts.map((f, i) => ({ kind: 'fact' as const, text: f.text, emoji: f.emoji, motif: MOTIFS[(i + Math.floor(rand() * 6)) % MOTIFS.length], source: f.source, factId: f.id })),
    { kind: 'cta', text: cta, emoji: '🔔', motif: 'bubbles' },
  ];
  const totalWords = raw.reduce((s, r) => s + r.text.split(/\s+/).length, 0);
  // Pace to fit the chosen length, but never faster than natural speech allows.
  const natural = totalWords / WORDS_PER_SECOND;
  const scale = Math.max(1, length / natural);
  let t = 0;
  const scenes: Scene[] = raw.map((r, index) => {
    const words = r.text.split(/\s+/).length;
    const duration = +((words / WORDS_PER_SECOND) * scale + 0.4).toFixed(2);
    const scene: Scene = { ...r, index, start: +t.toFixed(2), duration, words: timeWords(r.text, t + 0.2, duration - 0.4) };
    t += duration;
    return scene;
  });

  return {
    title: titleFor(niche, facts, input.topic),
    niche: niche.id,
    nicheLabel: niche.label,
    color: niche.color,
    duration: +t.toFixed(2),
    scenes,
    hashtags: ['#shorts', `#${niche.id}`, '#facts', '#didyouknow', ...facts.slice(0, 2).map((f) => `#${f.keywords[0]}`)],
    sources: facts.map((f) => f.source),
    wordCount: totalWords,
  };
}
