-- PokeroleDex VTT — RLS policies, helper functions, storage & realtime
-- Depends on 001_initial_schema.sql
-- See doc/04-database-schema.md and doc/10-realtime-protocol.md

-- ---------------------------------------------------------------------------
-- Helper functions (SECURITY DEFINER to avoid recursive RLS evaluation)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_campaign_member(cid UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM campaign_members m
    WHERE m.campaign_id = cid AND m.user_id = auth.uid()
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_campaign_gm(cid UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM campaigns c
    WHERE c.id = cid AND c.gm_id = auth.uid()
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_map_member(mid UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM maps mp
    JOIN campaign_members m ON m.campaign_id = mp.campaign_id
    WHERE mp.id = mid AND m.user_id = auth.uid()
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_map_gm(mid UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM maps mp
    JOIN campaigns c ON c.id = mp.campaign_id
    WHERE mp.id = mid AND c.gm_id = auth.uid()
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ---------------------------------------------------------------------------
-- RPCs for membership (bypass the SELECT chicken-and-egg via SECURITY DEFINER)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_campaign(p_name TEXT)
RETURNS campaigns AS $$
DECLARE
  new_campaign campaigns;
BEGIN
  INSERT INTO campaigns (name, gm_id)
  VALUES (p_name, auth.uid())
  RETURNING * INTO new_campaign;

  INSERT INTO campaign_members (campaign_id, user_id, role)
  VALUES (new_campaign.id, auth.uid(), 'gm');

  RETURN new_campaign;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.join_campaign_by_code(p_code TEXT)
RETURNS campaigns AS $$
DECLARE
  target campaigns;
BEGIN
  SELECT * INTO target FROM campaigns WHERE invite_code = lower(p_code);
  IF target IS NULL THEN
    RAISE EXCEPTION 'invalid_invite_code';
  END IF;

  INSERT INTO campaign_members (campaign_id, user_id, role)
  VALUES (target.id, auth.uid(), 'player')
  ON CONFLICT (campaign_id, user_id) DO NOTHING;

  RETURN target;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ---------------------------------------------------------------------------
-- Campaigns
-- ---------------------------------------------------------------------------
CREATE POLICY "campaigns_select" ON campaigns FOR SELECT TO authenticated
  USING (gm_id = auth.uid() OR public.is_campaign_member(id));
CREATE POLICY "campaigns_insert" ON campaigns FOR INSERT TO authenticated
  WITH CHECK (gm_id = auth.uid());
CREATE POLICY "campaigns_update_gm" ON campaigns FOR UPDATE TO authenticated
  USING (gm_id = auth.uid());
CREATE POLICY "campaigns_delete_gm" ON campaigns FOR DELETE TO authenticated
  USING (gm_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Campaign members
-- ---------------------------------------------------------------------------
CREATE POLICY "members_select" ON campaign_members FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_campaign_member(campaign_id));
CREATE POLICY "members_insert_self" ON campaign_members FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());
CREATE POLICY "members_delete_self_or_gm" ON campaign_members FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR public.is_campaign_gm(campaign_id));

-- ---------------------------------------------------------------------------
-- Maps
-- ---------------------------------------------------------------------------
CREATE POLICY "maps_select" ON maps FOR SELECT TO authenticated
  USING (public.is_campaign_member(campaign_id));
CREATE POLICY "maps_write_gm" ON maps FOR ALL TO authenticated
  USING (public.is_campaign_gm(campaign_id))
  WITH CHECK (public.is_campaign_gm(campaign_id));

-- ---------------------------------------------------------------------------
-- Map tokens
-- ---------------------------------------------------------------------------
CREATE POLICY "tokens_select" ON map_tokens FOR SELECT TO authenticated
  USING (public.is_map_member(map_id));
CREATE POLICY "tokens_insert" ON map_tokens FOR INSERT TO authenticated
  WITH CHECK (public.is_map_gm(map_id) OR owner_id = auth.uid());
CREATE POLICY "tokens_update" ON map_tokens FOR UPDATE TO authenticated
  USING (public.is_map_gm(map_id) OR owner_id = auth.uid())
  WITH CHECK (public.is_map_gm(map_id) OR owner_id = auth.uid());
CREATE POLICY "tokens_delete" ON map_tokens FOR DELETE TO authenticated
  USING (public.is_map_gm(map_id) OR owner_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Messages
-- ---------------------------------------------------------------------------
CREATE POLICY "messages_select" ON messages FOR SELECT TO authenticated
  USING (public.is_campaign_member(campaign_id));
CREATE POLICY "messages_insert" ON messages FOR INSERT TO authenticated
  WITH CHECK (public.is_campaign_member(campaign_id) AND (user_id = auth.uid() OR user_id IS NULL));

-- ---------------------------------------------------------------------------
-- Battles & battle log
-- ---------------------------------------------------------------------------
CREATE POLICY "battles_select" ON battles FOR SELECT TO authenticated
  USING (public.is_campaign_member(campaign_id));
CREATE POLICY "battles_write_gm" ON battles FOR ALL TO authenticated
  USING (public.is_campaign_gm(campaign_id))
  WITH CHECK (public.is_campaign_gm(campaign_id));

CREATE POLICY "battle_log_select" ON battle_log FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM battles b
    WHERE b.id = battle_log.battle_id AND public.is_campaign_member(b.campaign_id)
  ));

-- ---------------------------------------------------------------------------
-- Characters & pokemon instances
-- ---------------------------------------------------------------------------
CREATE POLICY "characters_select" ON characters FOR SELECT TO authenticated
  USING (public.is_campaign_member(campaign_id));
CREATE POLICY "characters_write_own" ON characters FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid() AND public.is_campaign_member(campaign_id));

CREATE POLICY "pokemon_select" ON pokemon_instances FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM characters c
    WHERE c.id = pokemon_instances.character_id AND public.is_campaign_member(c.campaign_id)
  ));
CREATE POLICY "pokemon_write_own" ON pokemon_instances FOR ALL TO authenticated
  USING (EXISTS (
    SELECT 1 FROM characters c
    WHERE c.id = pokemon_instances.character_id AND c.user_id = auth.uid()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM characters c
    WHERE c.id = pokemon_instances.character_id AND c.user_id = auth.uid()
  ));

-- ---------------------------------------------------------------------------
-- Roguelike runs (owner only)
-- ---------------------------------------------------------------------------
CREATE POLICY "runs_own" ON roguelike_runs FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Realtime publication
-- ---------------------------------------------------------------------------
ALTER PUBLICATION supabase_realtime ADD TABLE map_tokens;
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
ALTER PUBLICATION supabase_realtime ADD TABLE battles;
ALTER PUBLICATION supabase_realtime ADD TABLE maps;

-- ---------------------------------------------------------------------------
-- Storage bucket for GM-uploaded map images
-- ---------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('map-images', 'map-images', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "map_images_read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'map-images');
CREATE POLICY "map_images_write" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'map-images');
CREATE POLICY "map_images_update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'map-images');
