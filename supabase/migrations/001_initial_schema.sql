-- PokeroleDex VTT — Initial Schema
-- See doc/04-database-schema.md for full documentation
create extension if not exists "pgcrypto" with schema extensions;

  -- Force the creation of an alias for the function, so your code will work without modifications
CREATE OR REPLACE FUNCTION public.gen_random_bytes(integer) 
RETURNS bytea AS $$
  SELECT extensions.gen_random_bytes($1);
$$ LANGUAGE sql;

CREATE TABLE profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username    TEXT UNIQUE NOT NULL,
  avatar_config JSONB DEFAULT '{}',
  locale      TEXT DEFAULT 'it' CHECK (locale IN ('it', 'en')),
  created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE campaigns (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  invite_code TEXT UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(6), 'hex'),
  gm_id         UUID NOT NULL REFERENCES profiles(id),
  settings_json JSONB DEFAULT '{}',
  created_at    TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE campaign_members (
  campaign_id UUID REFERENCES campaigns(id) ON DELETE CASCADE,
  user_id     UUID REFERENCES profiles(id) ON DELETE CASCADE,
  role        TEXT NOT NULL CHECK (role IN ('gm', 'player')),
  joined_at   TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (campaign_id, user_id)
);

CREATE TABLE maps (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id     UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  grid_data_json  JSONB NOT NULL DEFAULT '{"width":20,"height":20,"cellSize":32}',
  image_url       TEXT,
  is_active       BOOLEAN DEFAULT false,
  created_at      TIMESTAMPTZ DEFAULT now()
);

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

CREATE TABLE characters (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES profiles(id),
  campaign_id  UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  sheet_json   JSONB NOT NULL DEFAULT '{}',
  updated_at   TIMESTAMPTZ DEFAULT now(),
  UNIQUE (user_id, campaign_id)
);

CREATE TABLE pokemon_instances (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  character_id   UUID NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  species_id     TEXT NOT NULL,
  sheet_json     JSONB NOT NULL DEFAULT '{}',
  team_slot      INTEGER CHECK (team_slot BETWEEN 1 AND 6),
  box_slot       INTEGER,
  created_at     TIMESTAMPTZ DEFAULT now()
);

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

CREATE TABLE battle_log (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  battle_id         UUID NOT NULL REFERENCES battles(id) ON DELETE CASCADE,
  actor_id          TEXT,
  action_type       TEXT NOT NULL,
  dice_result_json  JSONB,
  message           TEXT,
  created_at        TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE messages (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id  UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  user_id      UUID REFERENCES profiles(id),
  content      TEXT NOT NULL,
  type         TEXT DEFAULT 'chat' CHECK (type IN ('chat', 'system', 'roll')),
  meta_json    JSONB DEFAULT '{}',
  created_at   TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE roguelike_runs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES profiles(id),
  seed        TEXT NOT NULL,
  state_json  JSONB NOT NULL DEFAULT '{}',
  status      TEXT DEFAULT 'active' CHECK (status IN ('active', 'won', 'lost', 'abandoned')),
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX idx_messages_campaign_created ON messages(campaign_id, created_at DESC);
CREATE INDEX idx_battle_log_battle_created ON battle_log(battle_id, created_at DESC);
CREATE INDEX idx_map_tokens_map ON map_tokens(map_id);
CREATE INDEX idx_campaigns_invite ON campaigns(invite_code);

-- RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaign_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE maps ENABLE ROW LEVEL SECURITY;
ALTER TABLE map_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE characters ENABLE ROW LEVEL SECURITY;
ALTER TABLE pokemon_instances ENABLE ROW LEVEL SECURITY;
ALTER TABLE battles ENABLE ROW LEVEL SECURITY;
ALTER TABLE battle_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE roguelike_runs ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "profiles_select" ON profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, username)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
