# 04 — Database Schema (Supabase PostgreSQL)

## Entity Relationship

```mermaid
erDiagram
  profiles ||--o{ campaign_members : joins
  campaigns ||--o{ campaign_members : has
  profiles ||--o{ campaigns : gm_creates
  campaigns ||--o{ maps : contains
  maps ||--o{ map_tokens : has
  campaigns ||--o{ characters : has
  characters ||--o{ pokemon_instances : owns
  campaigns ||--o{ battles : has
  battles ||--o{ battle_log : logs
  campaigns ||--o{ messages : has
  profiles ||--o{ roguelike_runs : plays
```

## Tables

### profiles
Extends `auth.users`.

```sql
CREATE TABLE profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username    TEXT UNIQUE NOT NULL,
  avatar_config JSONB DEFAULT '{}',
  locale      TEXT DEFAULT 'it' CHECK (locale IN ('it', 'en')),
  created_at  TIMESTAMPTZ DEFAULT now()
);
```

### campaigns

```sql
CREATE TABLE campaigns (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  invite_code   TEXT UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(6), 'hex'),
  gm_id         UUID NOT NULL REFERENCES profiles(id),
  settings_json JSONB DEFAULT '{}',
  created_at    TIMESTAMPTZ DEFAULT now()
);
```

`settings_json` example:
```json
{
  "officialRules": true,
  "lethalDamage": false,
  "maxPlayers": 5
}
```

### campaign_members

```sql
CREATE TABLE campaign_members (
  campaign_id UUID REFERENCES campaigns(id) ON DELETE CASCADE,
  user_id     UUID REFERENCES profiles(id) ON DELETE CASCADE,
  role        TEXT NOT NULL CHECK (role IN ('gm', 'player')),
  joined_at   TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (campaign_id, user_id)
);
```

### maps

```sql
CREATE TABLE maps (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id     UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  grid_data_json  JSONB NOT NULL DEFAULT '{"width":20,"height":20,"cellSize":32}',
  image_url       TEXT,
  is_active       BOOLEAN DEFAULT false,
  created_at      TIMESTAMPTZ DEFAULT now()
);
```

### map_tokens

```sql
CREATE TABLE map_tokens (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  map_id      UUID NOT NULL REFERENCES maps(id) ON DELETE CASCADE,
  owner_id    UUID REFERENCES profiles(id),
  type        TEXT NOT NULL CHECK (type IN ('trainer', 'pokemon', 'npc')),
  label       TEXT,
  sprite_url  TEXT,
  x           INTEGER NOT NULL DEFAULT 0,
  y           INTEGER NOT NULL DEFAULT 0,
  meta_json   JSONB DEFAULT '{}',
  created_at  TIMESTAMPTZ DEFAULT now()
);
```

### characters

```sql
CREATE TABLE characters (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES profiles(id),
  campaign_id  UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  sheet_json   JSONB NOT NULL DEFAULT '{}',
  updated_at   TIMESTAMPTZ DEFAULT now(),
  UNIQUE (user_id, campaign_id)
);
```

### pokemon_instances

```sql
CREATE TABLE pokemon_instances (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  character_id   UUID NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  species_id     TEXT NOT NULL,
  sheet_json     JSONB NOT NULL DEFAULT '{}',
  team_slot      INTEGER CHECK (team_slot BETWEEN 1 AND 6),
  box_slot       INTEGER,
  created_at     TIMESTAMPTZ DEFAULT now()
);
```

### battles

```sql
CREATE TABLE battles (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id  UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  map_id       UUID REFERENCES maps(id),
  state_json   JSONB NOT NULL DEFAULT '{}',
  background   TEXT DEFAULT 'field',
  status       TEXT DEFAULT 'setup' CHECK (status IN ('setup', 'active', 'paused', 'ended')),
  created_at   TIMESTAMPTZ DEFAULT now(),
  ended_at     TIMESTAMPTZ
);
```

### battle_log

```sql
CREATE TABLE battle_log (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  battle_id         UUID NOT NULL REFERENCES battles(id) ON DELETE CASCADE,
  actor_id          TEXT,
  action_type       TEXT NOT NULL,
  dice_result_json  JSONB,
  message           TEXT,
  created_at        TIMESTAMPTZ DEFAULT now()
);
```

### messages

```sql
CREATE TABLE messages (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id  UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  user_id      UUID REFERENCES profiles(id),
  content      TEXT NOT NULL,
  type         TEXT DEFAULT 'chat' CHECK (type IN ('chat', 'system', 'roll')),
  meta_json    JSONB DEFAULT '{}',
  created_at   TIMESTAMPTZ DEFAULT now()
);
```

### roguelike_runs

```sql
CREATE TABLE roguelike_runs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES profiles(id),
  seed        TEXT NOT NULL,
  state_json  JSONB NOT NULL DEFAULT '{}',
  status      TEXT DEFAULT 'active' CHECK (status IN ('active', 'won', 'lost', 'abandoned')),
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ DEFAULT now()
);
```

## Row Level Security (RLS)

### profiles
- `SELECT`: any authenticated user
- `UPDATE`: own row only

### campaigns
- `SELECT`: members only
- `INSERT`: authenticated (becomes GM)
- `UPDATE/DELETE`: GM only

### campaign_members
- `SELECT`: fellow members
- `INSERT`: self (join via invite) or GM (add player)
- `DELETE`: self or GM

### maps, map_tokens
- `SELECT`: campaign members
- `INSERT/UPDATE/DELETE`: GM only (players can update own trainer token position — separate policy)

### characters, pokemon_instances
- `SELECT`: campaign members
- `INSERT/UPDATE`: owner only
- GM can `SELECT` all in campaign

### battles, battle_log
- `SELECT`: campaign members
- `INSERT/UPDATE`: GM only (battle actions via Edge Function with service role)

### messages
- `SELECT`: campaign members
- `INSERT`: campaign members

### roguelike_runs
- Full CRUD: owner only

## Storage Buckets

| Bucket | Access | Content |
|--------|--------|---------|
| `map-images` | GM upload, members read | Campaign map backgrounds |
| `token-sprites` | Members upload own, all read | Custom token images |
| `avatars` | Owner write, public read | Trainer avatar sprites |

## Realtime Publications

Enable Realtime on:
- `map_tokens` (position sync)
- `messages` (chat)
- `battles` (state_json updates)
- `battle_log` (dice results)
- `campaign_members` (lobby)

## Indexes

```sql
CREATE INDEX idx_messages_campaign_created ON messages(campaign_id, created_at DESC);
CREATE INDEX idx_battle_log_battle_created ON battle_log(battle_id, created_at DESC);
CREATE INDEX idx_map_tokens_map ON map_tokens(map_id);
CREATE INDEX idx_campaigns_invite ON campaigns(invite_code);
```
