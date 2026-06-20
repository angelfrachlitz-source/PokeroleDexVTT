# EXTERNAL_SETUP — Tasks Outside the IDE

> These steps must be performed manually in browser dashboards. The IDE cannot create cloud accounts or configure OAuth providers.

## 1. Supabase Project

### Create Project
1. Go to [https://supabase.com](https://supabase.com) and sign up / log in
2. Click **New Project**
3. Name: `pokeroledex-vtt`
4. Database password: generate strong password and **save it securely**
5. Region: choose closest to your players (e.g. `eu-west-1`)
6. Plan: **Free** tier
7. Wait for project provisioning (~2 minutes)

### Get API Keys
1. Go to **Project Settings → API**
2. Copy and save:
   - **Project URL** → `VITE_SUPABASE_URL` : https://tuirlygilqkwgukqfiib.supabase.co
   - **anon public key** → `VITE_SUPABASE_ANON_KEY`: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR1aXJseWdpbHFrd2d1a3FmaWliIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE5NzAwMzEsImV4cCI6MjA5NzU0NjAzMX0.QVyBAi47sJ2GgG-3i_vJUhvjUeZL9CSYVxMOZVrLQoA
   - **service_role key** → `SUPABASE_SERVICE_ROLE_KEY` (NEVER expose to frontend) : eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR1aXJseWdpbHFrd2d1a3FmaWliIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MTk3MDAzMSwiZXhwIjoyMDk3NTQ2MDMxfQ.eUhbwgDsXiVV_KScmuRJwZfbiQO_mlXzu4SrRxvVdWc

### Run Migrations
```bash
# Install Supabase CLI
npm install -g supabase

# Login
supabase login

# Link project (from repo root)
supabase link --project-ref YOUR_PROJECT_REF

# Apply migrations
supabase db push
```

Migration files are in `supabase/migrations/`.

### Enable Realtime
In Supabase Dashboard → **Database → Replication**:
Enable Realtime for tables:
- `map_tokens`
- `messages`
- `battles`
- `battle_log`
- `campaign_members`

---

## 2. Google OAuth

### Google Cloud Console
1. Go to [https://console.cloud.google.com](https://console.cloud.google.com)
2. Create project: `PokeroleDex VTT`
3. **APIs & Services → OAuth consent screen**
   - User type: External
   - App name: PokeroleDex VTT
   - Support email: your email
   - Scopes: `email`, `profile`, `openid`
4. **APIs & Services → Credentials → Create Credentials → OAuth 2.0 Client ID**
   - Application type: Web application
   - Authorized JavaScript origins:
     - `http://localhost:5173`
     - `https://your-app.vercel.app` (after Vercel deploy)
   - Authorized redirect URIs:
     - `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`
5. Copy **Client ID** and **Client Secret**

### Configure in Supabase
1. Supabase Dashboard → **Authentication → Providers → Google**
2. Enable Google provider
3. Paste Client ID and Client Secret
4. Save

### Site URL
Supabase Dashboard → **Authentication → URL Configuration**:
- Site URL: `http://localhost:5173` (change to Vercel URL after deploy)
- Redirect URLs: add `http://localhost:5173/**` and `https://your-app.vercel.app/**`

---

## 3. Supabase Storage Buckets

Create in **Storage** section:

| Bucket | Public | File size limit |
|--------|--------|----------------|
| `map-images` | No (RLS) | 10 MB |
| `token-sprites` | No (RLS) | 2 MB |
| `avatars` | Yes | 1 MB |

### Storage Policies (SQL Editor)

```sql
-- map-images: GM upload, members read
CREATE POLICY "GM upload maps" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'map-images' AND auth.role() = 'authenticated');

CREATE POLICY "Members read maps" ON storage.objects FOR SELECT
  USING (bucket_id = 'map-images' AND auth.role() = 'authenticated');

-- avatars: owner upload, public read
CREATE POLICY "Users upload avatar" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Public read avatars" ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');
```

---

## 4. Edge Functions

Deploy from repo root:

```bash
supabase functions deploy dice-roll
supabase functions deploy battle-action
```

### Dove trovare `SUPABASE_SERVICE_ROLE_KEY`

1. Apri [Supabase Dashboard](https://supabase.com/dashboard)
2. Seleziona il progetto **pokeroledex-vtt**
3. Vai su **Project Settings** (icona ingranaggio in basso a sinistra)
4. Menu **API**
5. Sotto **Project API keys** trovi:
   - `anon` `public` → va in `VITE_SUPABASE_ANON_KEY` (frontend)
   - `service_role` `secret` → clic **Reveal** e copia

**Importante:** la `service_role` key bypassa RLS. Non metterla mai nel frontend, GitHub o Vercel public env.

### Secrets: cosa serve davvero

**Non usare mai** `supabase secrets set SUPABASE_*` — la CLI risponde:

```text
Env name cannot start with SUPABASE_, skipping: SUPABASE_SERVICE_ROLE_KEY
```

Su **deploy cloud** (`supabase functions deploy`), queste variabili sono **già injectate** automaticamente:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

`supabase secrets set` serve **solo** per secret custom (senza prefisso `SUPABASE_`), es.:

```bash
supabase secrets set MY_EXTERNAL_API_KEY=abc123
```

Oppure da file (solo chiavi custom, niente `SUPABASE_*`):

```bash
supabase secrets set --env-file supabase/.env.secrets
```

### Sviluppo locale Edge Functions (richiede Docker)

`supabase functions serve` usa **Docker Desktop**. Su Windows senza Docker vedrai:

```text
open //./pipe/docker_engine: The system cannot find the file specified
Docker Desktop is a prerequisite for local development
```

**Opzione A — Installa Docker (solo se vuoi test locale):**
1. [Docker Desktop for Windows](https://docs.docker.com/desktop/setup/install/windows-install/)
2. Avvia Docker Desktop (icona whale in system tray)
3. Poi: `supabase functions serve`

**Opzione B — Senza Docker (consigliata): salta il locale, deploy cloud**

Non serve Docker per deploy. Dal repo root:

```bash
supabase functions deploy dice-roll
supabase functions deploy battle-action
```

Test diretto su cloud (PowerShell) — sostituisci `YOUR_ANON_KEY`:

```powershell
$headers = @{
  "Authorization" = "Bearer YOUR_ANON_KEY"
  "Content-Type"  = "application/json"
}
Invoke-RestMethod -Method POST `
  -Uri "https://tuirlygilqkwgukqfiib.supabase.co/functions/v1/dice-roll" `
  -Headers $headers `
  -Body '{"poolSize":5,"requiredSuccesses":2}'
```

URL pattern: `https://<project-ref>.supabase.co/functions/v1/<function-name>`

Il tuo project ref: `tuirlygilqkwgukqfiib`

**Prerequisito link** (già fatto se esiste `supabase/.temp/linked-project.json`):

```bash
supabase link --project-ref tuirlygilqkwgukqfiib
```

**Se usi Docker**, serve locale:

```bash
supabase functions serve
```

Le credenziali `SUPABASE_*` vengono lette dal progetto linkato in cloud.

**Non fare:**
```bash
# ❌ SBAGLIATO — SUPABASE_* ignorati + errore "No arguments found" se manca il valore
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=...
supabase secrets set --env-file supabase/.env.local
supabase functions serve --env-file supabase/.env.local
```

**Test locale dice-roll (solo con Docker + serve attivo):**
```powershell
Invoke-RestMethod -Method POST `
  -Uri "http://localhost:54321/functions/v1/dice-roll" `
  -ContentType "application/json" `
  -Body '{"poolSize":5,"requiredSuccesses":2}'
```

**Deploy produzione (no Docker):**
```bash
supabase functions deploy dice-roll
supabase functions deploy battle-action
```

### Funzioni disponibili

| Function | Path | Scopo |
|----------|------|-------|
| `dice-roll` | `supabase/functions/dice-roll/` | Tiri fuori battaglia (skill check, esplorazione) |
| `battle-action` | `supabase/functions/battle-action/` | Azioni battaglia server-side + persist su `battles` / `battle_log` |

`battle-action` richiede header `Authorization: Bearer <jwt>` e body:

```json
{
  "battleId": "uuid",
  "actorId": "combatant-id",
  "actionType": "end_round",
  "payload": {}
}
```

Action types supportati (v1): `end_round`, `roll_initiative`, `move`, `evade`, `clash`. Altri → 400 fino a Phase 4 completa.

---

## 5. Vercel Deployment

### Connect Repository
1. Push code to GitHub
2. Go to [https://vercel.com](https://vercel.com) and import the repository
3. Framework preset: **Vite**
4. Root directory: `apps/web`
5. Build command: `cd ../.. && pnpm run build --filter=web`
6. Output directory: `dist`

### Environment Variables (Vercel Dashboard)
```
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key
VITE_APP_URL=https://your-app.vercel.app
```

### Custom Domain (optional)
Vercel → Project Settings → Domains → add your domain

After deploy, update:
- Google OAuth authorized origins/redirects
- Supabase Site URL and Redirect URLs

---

## 6. Local Development `.env`

Create `apps/web/.env.local`:
```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR1aXJseWdpbHFrd2d1a3FmaWliIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE5NzAwMzEsImV4cCI6MjA5NzU0NjAzMX0.QVyBAi47sJ2GgG-3i_vJUhvjUeZL9CSYVxMOZVrLQoA
VITE_APP_URL=http://localhost:5173
```

**Never commit `.env.local` to git.**

---

## 7. PokeAPI Sprite Preload (optional, recommended)

After first clone, run locally:
```bash
pnpm run preload:pokeapi
```

This downloads Pokémon sprites to `apps/web/public/assets/pokemon/`. No external account needed.

---

## 8. GitHub Repository

1. Create repo on GitHub: `PokeroleDex`
2. Push local code:
```bash
git init
git add .
git commit -m "Initial scaffold"
git remote add origin https://github.com/YOUR_USER/PokeroleDex.git
git push -u origin main
```

---

## Checklist

- [ ] Supabase project created
- [ ] API keys saved securely
- [ ] Migrations applied (`supabase db push`)
- [ ] Realtime enabled on required tables
- [ ] Google OAuth configured (Google Console + Supabase)
- [ ] Storage buckets created with policies
- [ ] Edge Functions deployed
- [ ] `apps/web/.env.local` created
- [ ] GitHub repo created and pushed
- [ ] Vercel project connected and deployed
- [ ] Production URLs updated in OAuth and Supabase settings
- [ ] Sprite preload run locally

---

## Free Tier Limits to Monitor

| Service | Free Limit |
|---------|-----------|
| Supabase DB | 500 MB |
| Supabase Storage | 1 GB |
| Supabase Edge Functions | 500K invocations/month |
| Supabase Realtime | 200 concurrent connections |
| Vercel | 100 GB bandwidth/month |

For a small gaming group (2–10 players), free tiers are sufficient.

C:\Users\angel\OneDrive\Desktop\PokeroleDex>npm install
npm warn ERESOLVE overriding peer dependency
npm warn While resolving: typescript@5.9.3
npm warn Found: peer eslint@"^8.57.0 || ^9.0.0 || ^10.0.0" from @typescript-eslint/rule-tester@8.61.1
npm warn node_modules/.pnpm/typescript@5.9.3/node_modules/typescript/node_modules/@typescript-eslint/rule-tester
npm warn   dev @typescript-eslint/rule-tester@"^8.24.1" from typescript@5.9.3
npm warn   node_modules/.pnpm/typescript@5.9.3/node_modules/typescript
npm warn
npm warn Could not resolve dependency:
npm warn peer eslint@"^8.57.0 || ^9.0.0 || ^10.0.0" from @typescript-eslint/rule-tester@8.61.1
npm warn node_modules/.pnpm/typescript@5.9.3/node_modules/typescript/node_modules/@typescript-eslint/rule-tester
npm warn   dev @typescript-eslint/rule-tester@"^8.24.1" from typescript@5.9.3
npm warn   node_modules/.pnpm/typescript@5.9.3/node_modules/typescript
npm warn ERESOLVE overriding peer dependency
npm warn While resolving: typescript@5.9.3
npm warn Found: peer eslint@"^8.57.0 || ^9.0.0 || ^10.0.0" from @typescript-eslint/type-utils@8.61.1
npm warn node_modules/.pnpm/typescript@5.9.3/node_modules/typescript/node_modules/@typescript-eslint/type-utils
npm warn   dev @typescript-eslint/type-utils@"^8.24.1" from typescript@5.9.3
npm warn   node_modules/.pnpm/typescript@5.9.3/node_modules/typescript
npm warn
npm warn Could not resolve dependency:
npm warn peer eslint@"^8.57.0 || ^9.0.0 || ^10.0.0" from @typescript-eslint/type-utils@8.61.1
npm warn node_modules/.pnpm/typescript@5.9.3/node_modules/typescript/node_modules/@typescript-eslint/type-utils
npm warn   dev @typescript-eslint/type-utils@"^8.24.1" from typescript@5.9.3
npm warn   node_modules/.pnpm/typescript@5.9.3/node_modules/typescript
npm warn ERESOLVE overriding peer dependency
npm warn While resolving: typescript@5.9.3
npm warn Found: peer eslint@"^8.57.0 || ^9.0.0 || ^10.0.0" from @typescript-eslint/utils@8.61.1
npm warn node_modules/.pnpm/typescript@5.9.3/node_modules/typescript/node_modules/@typescript-eslint/utils
npm warn   dev @typescript-eslint/utils@"^8.24.1" from typescript@5.9.3
npm warn   node_modules/.pnpm/typescript@5.9.3/node_modules/typescript
npm warn   2 more (@typescript-eslint/rule-tester, @typescript-eslint/type-utils)
npm warn
npm warn Could not resolve dependency:
npm warn peer eslint@"^8.57.0 || ^9.0.0 || ^10.0.0" from @typescript-eslint/utils@8.61.1
npm warn node_modules/.pnpm/typescript@5.9.3/node_modules/typescript/node_modules/@typescript-eslint/utils
npm warn   dev @typescript-eslint/utils@"^8.24.1" from typescript@5.9.3
npm warn   node_modules/.pnpm/typescript@5.9.3/node_modules/typescript
npm warn   2 more (@typescript-eslint/rule-tester, @typescript-eslint/type-utils)
npm warn reify invalid or damaged lockfile detected
npm warn reify please re-try this operation once it completes
npm warn reify so that the damage can be corrected, or perform
npm warn reify a fresh install with no lockfile if the problem persists.
npm warn deprecated inflight@1.0.6: This module is not supported, and leaks memory. Do not use it. Check out lru-cache if you want a good and tested way to coalesce async requests by a key value, which is much more comprehensive and powerful.
npm warn deprecated glob@7.2.3: Old versions of glob are not supported, and contain widely publicized security vulnerabilities, which have been fixed in the current version. Please update. Support for old versions may be purchased (at exorbitant rates) by contacting i@izs.me
npm warn deprecated glob@7.2.3: Old versions of glob are not supported, and contain widely publicized security vulnerabilities, which have been fixed in the current version. Please update. Support for old versions may be purchased (at exorbitant rates) by contacting i@izs.me
npm warn deprecated rimraf@2.6.3: Rimraf versions prior to v4 are no longer supported
npm warn deprecated glob@8.1.0: Old versions of glob are not supported, and contain widely publicized security vulnerabilities, which have been fixed in the current version. Please update. Support for old versions may be purchased (at exorbitant rates) by contacting i@izs.me
npm warn deprecated circular-json@0.3.3: CircularJSON is in maintenance only, flatted is its successor.
npm warn deprecated glob@7.1.2: Old versions of glob are not supported, and contain widely publicized security vulnerabilities, which have been fixed in the current version. Please update. Support for old versions may be purchased (at exorbitant rates) by contacting i@izs.me
npm warn deprecated mkdirp@0.5.1: Legacy versions of mkdirp are no longer supported. Please update to mkdirp 1.x. (Note that the API surface has changed to use Promises in 1.x.)
npm warn deprecated glob@10.5.0: Old versions of glob are not supported, and contain widely publicized security vulnerabilities, which have been fixed in the current version. Please update. Support for old versions may be purchased (at exorbitant rates) by contacting i@izs.me
npm warn deprecated eslint@4.18.2: This version is no longer supported. Please see https://eslint.org/version-support for other options.
npm warn cleanup Failed to remove some directories [
npm warn cleanup   [
npm warn cleanup     '\\\\?\\C:\\Users\\angel\\OneDrive\\Desktop\\PokeroleDex\\node_modules\\.pnpm\\typescript@5.9.3\\node_modules\\typescript\\node_modules\\@typescript-eslint',
npm warn cleanup     [Error: EPERM: operation not permitted, rmdir 'C:\Users\angel\OneDrive\Desktop\PokeroleDex\node_modules\.pnpm\typescript@5.9.3\node_modules\typescript\node_modules\@typescript-eslint\utils\node_modules'] {
npm warn cleanup       errno: -4048,
npm warn cleanup       code: 'EPERM',
npm warn cleanup       syscall: 'rmdir',
npm warn cleanup       path: 'C:\\Users\\angel\\OneDrive\\Desktop\\PokeroleDex\\node_modules\\.pnpm\\typescript@5.9.3\\node_modules\\typescript\\node_modules\\@typescript-eslint\\utils\\node_modules'
npm warn cleanup     }
npm warn cleanup   ],
npm warn cleanup   [
npm warn cleanup     '\\\\?\\C:\\Users\\angel\\OneDrive\\Desktop\\PokeroleDex\\node_modules\\.pnpm\\typescript@5.9.3\\node_modules\\typescript\\node_modules\\@typescript-eslint\\type-utils\\node_modules',
npm warn cleanup     [Error: EPERM: operation not permitted, rmdir 'C:\Users\angel\OneDrive\Desktop\PokeroleDex\node_modules\.pnpm\typescript@5.9.3\node_modules\typescript\node_modules\@typescript-eslint\type-utils\node_modules\@typescript-eslint\typescript-estree'] {
npm warn cleanup       errno: -4048,
npm warn cleanup       code: 'EPERM',
npm warn cleanup       syscall: 'rmdir',
npm warn cleanup       path: 'C:\\Users\\angel\\OneDrive\\Desktop\\PokeroleDex\\node_modules\\.pnpm\\typescript@5.9.3\\node_modules\\typescript\\node_modules\\@typescript-eslint\\type-utils\\node_modules\\@typescript-eslint\\typescript-estree'
npm warn cleanup     }
npm warn cleanup   ],
npm warn cleanup   [
npm warn cleanup     '\\\\?\\C:\\Users\\angel\\OneDrive\\Desktop\\PokeroleDex\\node_modules\\.pnpm\\typescript@5.9.3\\node_modules\\typescript\\node_modules\\@typescript-eslint\\rule-tester',
npm warn cleanup     [Error: EPERM: operation not permitted, rmdir 'C:\Users\angel\OneDrive\Desktop\PokeroleDex\node_modules\.pnpm\typescript@5.9.3\node_modules\typescript\node_modules\@typescript-eslint\rule-tester\node_modules'] {
npm warn cleanup       errno: -4048,
npm warn cleanup       code: 'EPERM',
npm warn cleanup       syscall: 'rmdir',
npm warn cleanup       path: 'C:\\Users\\angel\\OneDrive\\Desktop\\PokeroleDex\\node_modules\\.pnpm\\typescript@5.9.3\\node_modules\\typescript\\node_modules\\@typescript-eslint\\rule-tester\\node_modules'
npm warn cleanup     }
npm warn cleanup   ]
npm warn cleanup ]
npm error Cannot destructure property 'package' of 'node.target' as it is null.
npm notice
npm notice New minor version of npm available! 11.11.0 -> 11.17.0
npm notice Changelog: https://github.com/npm/cli/releases/tag/v11.17.0
npm notice To update run: npm install -g npm@11.17.0
npm notice
npm error A complete log of this run can be found in: C:\Users\angel\AppData\Local\npm-cache\_logs\2026-06-20T18_59_49_971Z-debug-0.log


----------

C:\Users\angel\OneDrive\Desktop\PokeroleDex>pnpm run preload:pokeapi

> pokeroledex@ preload:pokeapi C:\Users\angel\OneDrive\Desktop\PokeroleDex
> tsx scripts/preload-pokeapi.ts

  50 sprites...
  100 sprites...
  150 sprites...
  200 sprites...
  250 sprites...
  300 sprites...
  350 sprites...
  400 sprites...
  450 sprites...
  500 sprites...
  550 sprites...
  600 sprites...
  650 sprites...
  700 sprites...
  750 sprites...
  800 sprites...
  850 sprites...
  900 sprites...
  950 sprites...
Done. Downloaded: 984, Failed: 216

-------

[warn]   - VITE_SUPABASE_URL 
[warn]   - VITE_APP_URL 
[warn]   - VITE_SUPABASE_ANON_KEY 
[warn] @pokeroledex/ui#build
[warn]   - VITE_SUPABASE_URL 
[warn]   - VITE_APP_URL 
[warn]   - VITE_SUPABASE_ANON_KEY 
  Tasks:    3 successful, 6 total
 Cached:    0 cached, 6 total
   Time:    6.099s 
Summary:    /vercel/path0/.turbo/runs/3FPsXtAKkWOEChP41fzHdyzYMQq.json
 Failed:    @pokeroledex/game-data#build
 ERROR  run failed: command  exited (2)
 ELIFECYCLE  Command failed with exit code 2.
Error: Command "pnpm run build" exited with 2