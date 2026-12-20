# SaveState — GitHub Pages & Supabase Deployment Guide

SaveState is deployed as a static frontend on **GitHub Pages** at:

`https://Patatatat.github.io/SaveState/`

with **Supabase** providing PostgreSQL (RLS), Authentication (PKCE), Private Storage, and the secure **Catch Me Up** AI Edge Function.

---

## 1. Set Up Supabase (Database, RLS, Storage & Auth)

1. Create a Supabase project at [supabase.com](https://supabase.com/).
2. Run the three SQL migrations in order via **Supabase Dashboard → SQL Editor** or the Supabase CLI (`supabase db push`):
   - `supabase/migrations/202612200001_initial_schema.sql`
   - `supabase/migrations/202612200002_rls_and_storage.sql`
   - `supabase/migrations/202612200003_search_indexes.sql`
3. Configure **Supabase Auth Redirect URLs** in **Supabase Dashboard → Authentication → URL Configuration**:
   - **Site URL**:
     ```
     https://patatatat.github.io/SaveState/
     ```
   - **Redirect URLs**:
     ```
     https://patatatat.github.io/SaveState/
     https://patatatat.github.io/SaveState/**
     http://localhost:5173/
     ```
   *(Note: Browsers normalize DNS hostnames to lowercase (`patatatat.github.io`) while keeping the repository path `/SaveState/` case-sensitive. SaveState uses Supabase PKCE auth with HashRouter, so verification links return to `https://patatatat.github.io/SaveState/?code=...`, exchange the code for a session, and navigate cleanly into `#/dashboard`.)*

---

## 2. Deploy the `catch-me-up` Supabase Edge Function (AI Backend)

OpenAI credentials are **never** placed in GitHub Pages or frontend code. Set them strictly as Supabase Edge Function secrets:

```bash
# 1. Link your local repository to your Supabase project
supabase link --project-ref <your-project-ref>

# 2. Set the OpenAI API key as a server-only Supabase Edge Function secret
supabase secrets set OPENAI_API_KEY=sk-your-openai-api-key
supabase secrets set OPENAI_MODEL=gpt-4o-mini
supabase secrets set AI_PROVIDER=openai

# 3. Deploy the catch-me-up Edge Function
supabase functions deploy catch-me-up
```

Verify the Edge Function has JWT verification enabled (`supabase/config.toml` sets `verify_jwt = true`).

---

## 3. Configure GitHub Repository Variables & Pages

In your GitHub repository (`Patatatat/SaveState`):

1. Go to **Settings → Pages**:
   - Under **Build and deployment → Source**, select **GitHub Actions**.
2. Go to **Settings → Secrets and variables → Actions**:
   - Under the **Variables** tab (or **Secrets** tab), add:
     - `VITE_SUPABASE_URL`: `https://<your-project-ref>.supabase.co`
     - `VITE_SUPABASE_ANON_KEY`: your Supabase publishable/anon key
   - **Do NOT add `OPENAI_API_KEY` to GitHub Pages / Vite variables.**
3. Push to the `main` branch (or trigger **Actions → Deploy SaveState to GitHub Pages → Run workflow**).

GitHub Actions (`.github/workflows/deploy-pages.yml`) will automatically:
- Run `npm run typecheck`, `npm run lint`, and `npm run test`
- Build the static bundle with `VITE_BASE_PATH=/SaveState/`
- Publish `./dist` to `https://Patatatat.github.io/SaveState/`

---

## 4. Production Smoke Test Checklist

Once deployed to `https://Patatatat.github.io/SaveState/`:

1. Open `https://Patatatat.github.io/SaveState/` and verify assets, fonts, and dark-first styling load cleanly under `/SaveState/` with zero 404s.
2. Click **Start your journal** (`#/signup`), create an account, confirm the email link redirects back to `https://Patatatat.github.io/SaveState/` and signs you into `#/dashboard`.
3. Refresh the browser on nested routes (e.g., `#/library`, `#/playthroughs`, `#/journal`, `#/settings`) and verify there are no GitHub Pages 404 errors.
4. Add a game with a cover image, create a playthrough, log two sessions with captioned screenshots, and verify private signed URLs load thumbnails and the full-size lightbox.
5. Click **Catch Me Up** on the playthrough page and verify the Supabase Edge Function returns a structured 7-section recap citing exact session IDs.
6. Verify in DevTools Network/Sources that `OPENAI_API_KEY` is completely absent from the frontend bundle.
