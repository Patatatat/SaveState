# SaveState — Architecture & Technical Design

## 1. System Overview

SaveState is a dark-first, static SPA hosted on **GitHub Pages** (`https://Patatatat.github.io/SaveState/`) powered by **Vite + React + TypeScript + Tailwind CSS + shadcn/ui** and backed by **Supabase** (PostgreSQL with RLS, Auth with PKCE, Private Storage, and Deno Edge Functions for OpenAI).

```text
GitHub Pages (Static SPA at https://Patatatat.github.io/SaveState/)
  ├─► React Router (HashRouter -> #/dashboard, #/library, #/playthroughs/:id, ...)
  ├─► Supabase Auth (PKCE flow -> ?code=... exchanged cleanly before # hash)
  ├─► Supabase PostgreSQL (Direct browser queries strictly enforced by RLS)
  ├─► Supabase Private Storage (game-covers & session-screenshots via signed URLs)
  └─► Supabase Edge Function: `catch-me-up`
        ├─► Verifies user JWT & RLS ownership
        ├─► Loads ONLY the authenticated user's selected playthrough sessions
        ├─► Calls OpenAI Structured Outputs using Edge Function secret `OPENAI_API_KEY`
        ├─► Validates JSON with Zod & strips invalid session citations
        └─► Persists verified recap into `public.ai_recaps`
```

No persistent Node.js server, Next.js API routes, or Server Actions are required.

## 2. Project Structure

```text
SaveState/
├── .github/workflows/
│   └── deploy-pages.yml          # Auto build & deploy to GitHub Pages on push to main
├── docs/
│   ├── ARCHITECTURE.md           # System architecture & ADRs
│   └── DEPLOYMENT.md             # GitHub Pages + Supabase setup & deployment guide
├── supabase/
│   ├── config.toml               # Edge Function JWT verification config
│   ├── migrations/
│   │   ├── 202612200001_initial_schema.sql
│   │   ├── 202612200002_rls_and_storage.sql
│   │   └── 202612200003_search_indexes.sql
│   └── functions/
│       ├── _shared/cors.ts       # CORS policy allowing GitHub Pages & local dev
│       └── catch-me-up/          # Secure AI Edge Function (Deno + Zod + OpenAI)
├── src/
│   ├── main.tsx                  # Vite SPA entrypoint
│   ├── App.tsx                   # HashRouter route table & AuthProvider
│   ├── index.css                 # Dark-first Tailwind CSS v4 design tokens
│   ├── context/auth-context.tsx  # Supabase PKCE session & profile state
│   ├── pages/                    # Route pages (Landing, Login, Signup, Dashboard, Library, Playthroughs, Journal, Search, Settings)
│   ├── components/               # Reusable shadcn/ui primitives & feature modules
│   ├── services/                 # Modular Supabase data access & Edge Function clients
│   ├── lib/                      # Env, URL/redirect helpers, Zod schemas, storage utils
│   └── types/database.ts         # Domain TypeScript types
├── vite.config.ts                # Vite build configured with `/SaveState/` base path
└── README.md
```

## 3. Key Architectural Decisions (ADRs)

### ADR-01: Static SPA on GitHub Pages with HashRouter + PKCE Auth
- **Decision**: Build with Vite (`base: "/SaveState/"` in production) and route with `HashRouter`, pairing it with Supabase Auth configured with `flowType: "pkce"`.
- **Rationale**: GitHub Pages only serves static files and returns 404 on deep browser-history paths. `HashRouter` ensures direct URLs and browser refreshes always work under `/SaveState/`. Using PKCE causes Supabase email verification links to append `?code=...` in the query string rather than `#access_token=...` in the hash fragment, avoiding any collision with `HashRouter`.

### ADR-02: Zero Exposed AI Credentials via Supabase Edge Functions
- **Decision**: Remove the OpenAI SDK from the frontend `package.json` entirely and execute all OpenAI requests inside the `supabase/functions/catch-me-up/` Deno Edge Function using `Deno.env.get("OPENAI_API_KEY")`.
- **Rationale**: A static site on GitHub Pages ships all frontend environment variables to the browser. Isolating AI execution in a JWT-authenticated Supabase Edge Function guarantees `OPENAI_API_KEY` is never exposed.

### ADR-03: Database & Private Storage Isolation via RLS
- **Decision**: Every table (`profiles`, `games`, `playthroughs`, `sessions`, `attachments`, `ai_recaps`) enforces PostgreSQL Row Level Security checking `auth.uid() = user_id` and parent record ownership. Storage buckets (`game-covers`, `session-screenshots`) are private (`public = false`) with folder-prefix RLS (`<user_id>/...`) and accessed exclusively via short-lived signed URLs.

### ADR-04: Grounded, Provider-Agnostic Catch Me Up AI
- **Decision**: Define a `RecapProvider` interface (`supabase/functions/catch-me-up/provider.ts`) with an OpenAI Structured Outputs adapter, Zod validation, and deterministic citation verification (`sanitizeRecapCitations`) that strips any session ID not present in the selected playthrough's journal.
