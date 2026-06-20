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
   - **Project URL** → `VITE_SUPABASE_URL` (es. `https://tuirlygilqkwgukqfiib.supabase.co`)
   - **anon public key** → `VITE_SUPABASE_ANON_KEY`
   - **service_role key** → solo backend Supabase, **mai** nel frontend o su GitHub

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
3. **Root Directory:** lascia **vuoto** (repo root) — usa [`vercel.json`](../vercel.json)
4. Framework preset: **Other** (monorepo, non solo Vite)
5. `vercel.json` imposta già install/build/output corretti

### Environment Variables (Vercel Dashboard → Settings → Environment Variables)

Per **Production**, **Preview**, **Development**:

| Name | Value |
|------|-------|
| `VITE_SUPABASE_URL` | `https://tuirlygilqkwgukqfiib.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | anon key da Supabase Dashboard |
| `VITE_APP_URL` | URL del deploy Vercel |

Warning `[warn] VITE_*` in turbo = env mancanti in build. Su Vercel devono essere impostate.

**Non** aggiungere `service_role` su Vercel.

### Custom Domain (optional)
Vercel → Project Settings → Domains → add your domain

After deploy, update:
- Google OAuth authorized origins/redirects
- Supabase Site URL and Redirect URLs

---

## 6. Local Development `.env`

Create `apps/web/.env.local`:
```env
VITE_SUPABASE_URL=https://tuirlygilqkwgukqfiib.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key_here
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

---

## Troubleshooting

### 1. `npm install` fallisce (lockfile corrotto, EPERM)

**Causa:** questo repo usa **pnpm**, non npm. `npm install` su un monorepo pnpm corrompe `node_modules`.

**Fix (PowerShell):**
```powershell
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
Remove-Item package-lock.json -ErrorAction SilentlyContinue
corepack enable
pnpm install
```

**Usa sempre `pnpm`**, mai `npm install`.

---

### 2. Vercel build: `@pokeroledex/game-data#build` failed

**Causa:** i file `packages/game-data/src/generated/` non sono su git (generati a build time).

**Fix:** il `vercel.json` e lo script root `build` eseguono `build:game-data` prima di turbo. Assicurati che:
- Root Directory su Vercel sia **vuoto** (repo root)
- Push includa `vercel.json` aggiornato
- Redeploy

Test locale:
```bash
pnpm run build:game-data
pnpm run build
```

---

### 3. `preload:pokeapi` — Failed: 216

**Normale.** Mega form, regionali e slug non mappati su PokeAPI falliscono. 984/1200 sprite è OK. L'app usa fallback `/assets/pokemon/unknown.png` per quelli mancanti.

---

### 4. Warning `VITE_SUPABASE_*` in turbo build

**Su Vercel:** aggiungi le 3 env vars in Dashboard (sezione 5).

**In locale:** copia `apps/web/.env.example` → `apps/web/.env.local` e compila i valori.

---

### 5. `supabase functions serve` — Docker error

Vedi sezione 4: usa **deploy cloud** senza Docker, oppure installa Docker Desktop.
