# LoopShorts: faceless shorts on autopilot (FlowShorts educational clone)

> **Educational clone.** LoopShorts is a learning project inspired by **[FlowShorts](https://flowshorts.app)**, which I found on the **[TrustMRR listing](https://trustmrr.com/startup/flowshorts)** ([trustmrr.com](https://trustmrr.com/)). It is not affiliated with or endorsed by FlowShorts. All code, copy, visuals and the name are my own; no logos, images or text were copied. Posting to social platforms is **simulated**.

## What the original does
FlowShorts is an AI platform that creates faceless short videos and auto-posts them to YouTube Shorts, TikTok and Instagram Reels. You pick a niche or topic, and it writes a fact-checked script, generates visuals, voiceover, captions and music, renders the video and publishes it on a schedule.

## What this clone does (end to end)
- **Studio:** pick one of 6 niches (or type a topic like "everest"), a length (30, 45 or 60 s), a look (Candy, Neon, Paper, Cosmic), a music mood and a browser voice. The Express API writes a script with a hook, 3 to 5 facts and a call to action, paced to the chosen length with word-level caption timings.
- **Fact-checked scripts:** facts come from a hand-checked bank of 36 facts. Each one carries its public source (NASA, NOAA, Britannica, US CDC, Investor.gov, etc.), and the source is shown on the video and in the script.
- **Real video rendering in the browser:** a canvas renderer draws a 9:16 short with procedural motion scenes (orbs, stars, waves, synth grid, bubbles, sun rays), circular scene wipes, a bouncing emoji, kinetic 3-word captions with a highlight pill, a progress bar and a source chip. It adds a voiceover through the Web Speech API and generated music through WebAudio.
- **Export:** one click records the short to a `.webm` file (with music) using MediaRecorder.
- **Publish:** post now or schedule to YouTube Shorts, TikTok or Instagram Reels. Disconnected channels fail, just like a real integration would.
- **Autopilot series:** a series generates a fresh short for each of the next 7 days at your chosen time (in your time zone) and queues the posts. Pausing cancels the queue and resuming re-queues it. Due posts flip to live whenever the app checks in.
- **Library and analytics:** every short with a hover-to-play preview, niche filters, and per-post demo stats (views, likes, shares) that grow over time.
- **Seeded demo data:** 8 shorts, 3 channels and a running "Daily Space Oddities" series, so it works without signing up.

## Design and motion
- **Style:** Refero "Mobile app landing" with "Vibrant playful colour", plus "Monospace & terminal" HUD details. Cream base, ink, violet, hot pink, acid lime, tangerine, aqua and butter.
- **Hero (inspired by timq.xyz):** an interactive 3D ring of short-video cards drawn on canvas. Your cursor tilts it and makes nearby reels lean in, dragging spins it with inertia, and scrolling speeds it up and opens the ring. Mono HUD labels show live coordinates and orbit speed, alongside directions and a "Scroll to continue" cue.
- **Motion:** page-load stagger (fade, rise and blur), scroll reveals, clip-path wipes on the step cards, a scroll-linked statement that lights up word by word, a sticky live phone preview, marquee strips, count-up stats, a sliding pill toggle, magnetic buttons, spring hover tilts, a frosted nav that shrinks on scroll, View Transitions between pages and Lenis smooth scrolling.
- **Accessibility:** it respects `prefers-reduced-motion` (Lenis off, animations off, reveals shown), meets WCAG AA contrast, has keyboard focus rings and a skip link, and is mobile-first.

## Tech stack
- **Client:** React 18, TypeScript, Vite, React Router (view transitions), Lenis, Canvas 2D, Web Speech API, WebAudio, MediaRecorder.
- **Server:** Node 24, Express, Zod validation, SQLite via the built-in `node:sqlite` (no native add-on to compile).
- **Tests:** Vitest and Supertest (script writer, scheduling, API).
- **Deploy:** Vercel: static Vite client at `/`, Express as one Vercel Function at `/api` (`api/index.ts`).

## Run locally
```bash
npm install
npm run dev          # API on :4317, web on :5317 (proxying /api)
npm test             # server tests
npm run build        # production client build
```
Requires Node 22.13 or newer (Node 24 recommended). No environment variables are needed. See `.env.example` for the optional ones.

## API
| Method | Path | What it does |
|---|---|---|
| GET | `/api/health` | Health check and video count |
| GET | `/api/niches` | Niches and their fact counts |
| POST | `/api/videos/generate` | Write a new short `{ niche, topic?, length, style, music, voice? }` |
| GET / DELETE | `/api/videos`, `/api/videos/:id` | Library |
| POST / GET | `/api/posts` | Post now or schedule `{ videoId, platforms[], scheduledAt? }`; list posts |
| GET / POST | `/api/channels`, `/api/channels/:platform/toggle` | Connected channels (mock) |
| GET / POST | `/api/series`, `/api/series/:id/toggle` | Autopilot series |
| GET | `/api/stats` | Totals for the dashboard |

## Deploy on Vercel
1. Import `payaswini126/flowshorts-clone` in Vercel and name the project **flowshorts-clone**.
2. **Framework Preset:** Other (or whatever Vercel shows; `vercel.json` sets `"framework": null`). **Root Directory:** `./` (leave it empty; do not pick `client` or `server`). Leave the build, output and install overrides off.
3. **Environment variables:** none are required.
4. Deploy. `vercel.json` installs with `npm install`, builds only the client (`npm run build`) and serves `client/dist`. The Express app runs as one Vercel Function, `api/index.ts`, which imports `server/src/app.ts`. `/api/*` is rewritten to that function (Express still sees the `/api/...` path), and every other path falls back to `index.html`.

## Live demo
https://flowshorts-clone.vercel.app (to be imported on Vercel)

## Screenshots
| Home | Studio |
|---|---|
| ![Home](docs/screenshots/home.jpg) | ![Studio](docs/screenshots/studio.jpg) |
| **Library** | **Autopilot** |
| ![Library](docs/screenshots/library.jpg) | ![Autopilot](docs/screenshots/autopilot.jpg) |

Mobile: ![Mobile home](docs/screenshots/mobile-home.jpg)

## Honest notes
- The facts are real and cite public sources. Views and likes are generated demo numbers, and posting is simulated, with no real social APIs or tokens involved.
- The browser voiceover plays live but is not captured in the `.webm` export (browsers do not expose speech audio to MediaRecorder). The export includes the visuals and music.

Built by Payaswini N for learning. MIT licence.
