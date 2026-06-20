import { supabase } from '../../lib/supabase';

export interface Campaign {
  id: string;
  name: string;
  invite_code: string;
  gm_id: string;
  created_at: string;
}

export interface CampaignMember {
  campaign_id: string;
  user_id: string;
  role: 'gm' | 'player';
  username?: string;
}

export interface MapRow {
  id: string;
  campaign_id: string;
  name: string;
  image_url: string | null;
  grid_data_json: { width: number; height: number; cellSize: number };
  is_active: boolean;
}

export interface MapToken {
  id: string;
  map_id: string;
  owner_id: string | null;
  type: 'trainer' | 'pokemon' | 'npc';
  label: string | null;
  sprite_url: string | null;
  x: number;
  y: number;
  meta_json: Record<string, unknown>;
}

export interface MessageRow {
  id: string;
  campaign_id: string;
  user_id: string | null;
  content: string;
  type: 'chat' | 'system' | 'roll';
  meta_json: Record<string, unknown>;
  created_at: string;
}

function client() {
  if (!supabase) throw new Error('supabase_not_configured');
  return supabase;
}

export async function listMyCampaigns(): Promise<Campaign[]> {
  const { data, error } = await client()
    .from('campaigns')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function createCampaign(name: string): Promise<Campaign> {
  const { data, error } = await client().rpc('create_campaign', { p_name: name });
  if (error) throw error;
  return data as Campaign;
}

export async function joinCampaignByCode(code: string): Promise<Campaign> {
  const { data, error } = await client().rpc('join_campaign_by_code', {
    p_code: code.trim().toLowerCase(),
  });
  if (error) throw error;
  return data as Campaign;
}

export async function getCampaign(id: string): Promise<Campaign> {
  const { data, error } = await client().from('campaigns').select('*').eq('id', id).single();
  if (error) throw error;
  return data as Campaign;
}

export async function getMembers(campaignId: string): Promise<CampaignMember[]> {
  const { data, error } = await client()
    .from('campaign_members')
    .select('campaign_id, user_id, role, profiles(username)')
    .eq('campaign_id', campaignId);
  if (error) throw error;
  return (data ?? []).map((m: Record<string, unknown>) => ({
    campaign_id: m.campaign_id as string,
    user_id: m.user_id as string,
    role: m.role as 'gm' | 'player',
    username: (m.profiles as { username?: string } | null)?.username,
  }));
}

export async function leaveCampaign(campaignId: string, userId: string): Promise<void> {
  const { error } = await client()
    .from('campaign_members')
    .delete()
    .eq('campaign_id', campaignId)
    .eq('user_id', userId);
  if (error) throw error;
}

// ---- Maps ----
export async function listMaps(campaignId: string): Promise<MapRow[]> {
  const { data, error } = await client()
    .from('maps')
    .select('*')
    .eq('campaign_id', campaignId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as MapRow[];
}

export async function uploadMapImage(campaignId: string, file: File): Promise<string> {
  const ext = file.name.split('.').pop() ?? 'png';
  const path = `${campaignId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await client().storage.from('map-images').upload(path, file, {
    cacheControl: '3600',
    upsert: false,
  });
  if (error) throw error;
  const { data } = client().storage.from('map-images').getPublicUrl(path);
  return data.publicUrl;
}

export async function createMap(
  campaignId: string,
  name: string,
  imageUrl: string,
): Promise<MapRow> {
  // Deactivate existing maps first, then insert this one active.
  await client().from('maps').update({ is_active: false }).eq('campaign_id', campaignId);
  const { data, error } = await client()
    .from('maps')
    .insert({ campaign_id: campaignId, name, image_url: imageUrl, is_active: true })
    .select()
    .single();
  if (error) throw error;
  return data as MapRow;
}

export async function setActiveMap(campaignId: string, mapId: string): Promise<void> {
  await client().from('maps').update({ is_active: false }).eq('campaign_id', campaignId);
  const { error } = await client().from('maps').update({ is_active: true }).eq('id', mapId);
  if (error) throw error;
}

// ---- Tokens ----
export async function listTokens(mapId: string): Promise<MapToken[]> {
  const { data, error } = await client().from('map_tokens').select('*').eq('map_id', mapId);
  if (error) throw error;
  return (data ?? []) as MapToken[];
}

export async function createToken(token: Partial<MapToken> & { map_id: string }): Promise<MapToken> {
  const { data, error } = await client().from('map_tokens').insert(token).select().single();
  if (error) throw error;
  return data as MapToken;
}

export async function updateTokenPosition(id: string, x: number, y: number): Promise<void> {
  const { error } = await client().from('map_tokens').update({ x, y }).eq('id', id);
  if (error) throw error;
}

export async function deleteToken(id: string): Promise<void> {
  const { error } = await client().from('map_tokens').delete().eq('id', id);
  if (error) throw error;
}

// ---- Chat ----
export async function listMessages(campaignId: string, limit = 100): Promise<MessageRow[]> {
  const { data, error } = await client()
    .from('messages')
    .select('*')
    .eq('campaign_id', campaignId)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return ((data ?? []) as MessageRow[]).reverse();
}

export async function sendMessage(
  campaignId: string,
  userId: string,
  content: string,
  type: MessageRow['type'] = 'chat',
  meta: Record<string, unknown> = {},
): Promise<void> {
  const { error } = await client().from('messages').insert({
    campaign_id: campaignId,
    user_id: userId,
    content,
    type,
    meta_json: meta,
  });
  if (error) throw error;
}
