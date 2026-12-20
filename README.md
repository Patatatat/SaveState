# SaveState — Personal Gaming Memory

SaveState is a responsive, dark-first web application that helps players remember their progress across video games on any platform. Register games, maintain isolated playthroughs, record quick gaming sessions with private screenshots, and use **Catch Me Up** — a journal-grounded AI memory assistant — whenever you return to a game days, weeks, or months later.

**Live GitHub Pages Target**: `https://Patatatat.github.io/SaveState/`

---

## Key Features

- **Private Accounts & Persistent Sessions**: Supabase Auth (PKCE flow compatible with `HashRouter`) and PostgreSQL Row Level Security (RLS) on every table.
- **Cross-Platform Game Library**: Add, edit, and remove games across PC, consoles, handhelds, or retro platforms with custom private cover art and status tracking (`Backlog`, `Currently Playing`, `Paused`, `Completed`, `Abandoned`).
- **Playthrough Manager**: Track multiple independent runs per game with difficulty, start/completion dates, current chapter, location, objective, and archive support.
- **Frictionless Gaming Journal & Private Screenshot Gallery**: Log quick sessions without forced boilerplate fields, attach captioned screenshots to private Supabase Storage buckets, inspect full-size images in a lightbox, edit captions, and browse chronological timelines.
- **Catch Me Up (AI Game Memory)**: Executed exclusively inside a JWT-authenticated **Supabase Edge Function** (`supabase/functions/catch-me-up/`) using OpenAI Structured Outputs and Zod validation to produce:
  1. General playthrough recap
  2. Last recorded progress
  3. Important events & decisions
  4. Unresolved objectives
  5. Mentioned characters, items, and locations
  6. Suggested next steps (clearly labeled as recommendations)
  7. Missing or uncertain information
  - Strictly grounded in the selected playthrough's journal entries, with deterministic citation verification linking factual claims to clickable session IDs.
- **Archive Search**: Search across game titles, playthroughs, session notes, and recorded objectives.

---

## Technology Stack

- **Frontend**: Vite, React 19, TypeScript, React Router (`HashRouter`)
- **Styling**: Tailwind CSS v4 + shadcn/ui (Radix UI primitives, Lucide icons)
- **Hosting & CI/CD**: GitHub Pages (`/SaveState/` base path) via GitHub Actions (`.github/workflows/deploy-pages.yml`)
- **Database, Auth & Storage**: Supabase (PostgreSQL with RLS, Supabase Auth PKCE, Private Storage Buckets)
- **Backend Logic & AI**: Supabase Edge Functions (Deno) + OpenAI Structured Outputs (provider-abstracted, API key stored strictly as a Supabase secret)

See [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) for architecture details and [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md) for the full deployment walkthrough.

---

## Local Development

### Prerequisites

- Node.js 20+ (Node 22 recommended)
- npm 10+
- A [Supabase](https://supabase.com/) project
- [Supabase CLI](https://supabase.com/docs/guides/cli) + an OpenAI API key for deploying the `catch-me-up` Edge Function

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Frontend Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Set your public Supabase project values in `.env.local`:

| Variable | Required | Scope | Description |
|---|---|---|---|
| `VITE_SUPABASE_URL` | Yes | Frontend | Your Supabase project URL (`https://<ref>.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | Yes | Frontend | Your Supabase publishable/anon key (protected by RLS) |
| `VITE_APP_URL` | Optional | Frontend | Auth redirect base URL (`http://localhost:5173/` locally; `https://Patatatat.github.io/SaveState/` on GitHub Pages) |

> **Security**: Never add `OPENAI_API_KEY` to `.env.local` or any `VITE_*` variable. Store it exclusively as a Supabase Edge Function secret (`supabase secrets set OPENAI_API_KEY=...`).

### 3. Apply Supabase Database Migrations & Deploy Edge Function

Run the three SQL migrations in `supabase/migrations/` (`202612200001_initial_schema.sql`, `202612200002_rls_and_storage.sql`, `202612200003_search_indexes.sql`), then deploy the AI Edge Function:

```bash
supabase link --project-ref <your-project-ref>
supabase db push
supabase secrets set OPENAI_API_KEY=sk-your-openai-api-key OPENAI_MODEL=gpt-4o-mini AI_PROVIDER=openai
supabase functions deploy catch-me-up
```

### 4. Start Local Development Server

```bash
npm run dev
```

---

## Scripts

```bash
npm run dev        # Start local Vite dev server
npm run typecheck  # Run TypeScript compiler check
npm run lint       # Run ESLint
npm run test       # Run Vitest unit tests
npm run build      # Build static production bundle for /SaveState/
npm run preview    # Preview built static site locally
```

---

## Publishing to GitHub Pages

1. In GitHub **Settings → Pages**, set **Source** to **GitHub Actions**.
2. In GitHub **Settings → Secrets and variables → Actions**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. In Supabase **Authentication → URL Configuration**, set **Site URL** to `https://Patatatat.github.io/SaveState/` and allow `https://Patatatat.github.io/SaveState/` and `https://Patatatat.github.io/SaveState/**` in **Redirect URLs**.
4. Push to `main` — `.github/workflows/deploy-pages.yml` automatically tests, builds with `/SaveState/`, and deploys to `https://Patatatat.github.io/SaveState/`.

See [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md) for the complete step-by-step checklist.
