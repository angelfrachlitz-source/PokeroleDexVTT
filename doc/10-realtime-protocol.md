# 10 — Realtime Protocol

## Transport

Supabase Realtime (PostgreSQL changes + Broadcast channels).

## Channel Naming

```
campaign:{campaignId}          — general campaign events
campaign:{campaignId}:map    — token position updates
campaign:{campaignId}:battle — battle state sync
campaign:{campaignId}:chat   — chat messages (also via DB insert)
```

## Database-Driven Events (postgres_changes)

Subscribe to INSERT/UPDATE on tables; payload = row data.

### map_tokens
```typescript
// Event: token moved
{
  event: 'UPDATE',
  table: 'map_tokens',
  new: { id, x, y, map_id, ... }
}
```
- **Publisher**: GM (any token) or player (own trainer token only)
- **Subscriber**: all campaign members on active map

### messages
```typescript
// Event: new chat message or dice log entry
{
  event: 'INSERT',
  table: 'messages',
  new: { id, user_id, content, type, meta_json, ... }
}
```
- `type: 'chat'` — player message
- `type: 'roll'` — dice result with `meta_json: { faces, successes, pool }`
- `type: 'system'` — GM announcements

### battles
```typescript
// Event: battle state changed
{
  event: 'UPDATE',
  table: 'battles',
  new: { id, state_json, status, background, ... }
}
```
- **Publisher**: Edge Function only (after battle-action)
- **Subscriber**: all campaign members

### battle_log
```typescript
// Event: battle action logged
{
  event: 'INSERT',
  table: 'battle_log',
  new: { battle_id, actor_id, action_type, dice_result_json, message }
}
```

## Broadcast Events (ephemeral)

For low-latency cursor/preview actions that don't need persistence:

```typescript
// Channel: campaign:{id}:map
supabase.channel(`campaign:${id}:map`).send({
  type: 'broadcast',
  event: 'token_drag_preview',
  payload: { tokenId, x, y, userId }
});
```

| Event | Payload | Purpose |
|-------|---------|---------|
| `token_drag_preview` | `{ tokenId, x, y }` | Live drag ghost |
| `player_cursor` | `{ userId, x, y }` | Map cursor position |
| `battle_reaction_prompt` | `{ battleId, targetId, windowEnd }` | Open reaction UI |
| `gm_pointer` | `{ x, y }` | GM points at map cell |

## Edge Function: battle-action

```typescript
// POST /functions/v1/battle-action
interface BattleActionRequest {
  battleId: string;
  actorId: string;
  actionType: 'move' | 'evade' | 'clash' | 'switch' | 'item' | 'command' | 'end_round';
  payload: Record<string, unknown>; // action-specific data
}

interface BattleActionResponse {
  success: boolean;
  newState: BattleState;
  logEntry: BattleLogEntry;
  error?: string;
}
```

Flow:
1. Validate JWT + campaign membership
2. Load current `battles.state_json`
3. `rulesEngine.processAction(state, request)`
4. Server-side dice rolls via `@pokeroledex/dice`
5. Update `battles.state_json`
6. Insert `battle_log` row
7. Return new state (Realtime broadcasts to subscribers)

## Edge Function: dice-roll

For non-battle rolls (skill checks, exploration):

```typescript
// POST /functions/v1/dice-roll
interface DiceRollRequest {
  campaignId: string;
  poolSize: number;
  requiredSuccesses: number;
  label: string;        // "Athletic check"
  context?: string;
}

interface DiceRollResponse {
  faces: number[];      // [3, 5, 6, 2, 4]
  successes: number;    // 3
  criticalFail: boolean;
  criticalHit: boolean;  // for accuracy rolls
}
```

Result also inserted as `messages` row with `type: 'roll'`.

## Client Subscription Pattern

```typescript
// apps/web/src/features/campaign/hooks/useCampaignRealtime.ts
const channel = supabase
  .channel(`campaign:${campaignId}`)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'map_tokens', filter: `map_id=eq.${mapId}` }, handleTokenChange)
  .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `campaign_id=eq.${campaignId}` }, handleMessage)
  .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'battles', filter: `campaign_id=eq.${campaignId}` }, handleBattleUpdate)
  .subscribe();
```

## Conflict Resolution

| Scenario | Resolution |
|----------|------------|
| Two players move same token | GM token wins; player tokens scoped to owner |
| Battle action while state updating | Edge Function uses optimistic lock on `state_json` version |
| Chat message ordering | `created_at` timestamp ordering |
| Reconnect mid-battle | Full state fetch from `battles.state_json` on subscribe |

## Presence (optional v1.1)

```typescript
channel.on('presence', { event: 'sync' }, () => {
  const state = channel.presenceState();
  // Show online players in campaign
});
```

## Rate Limiting

- Battle actions: max 1 per second per user (client-side throttle + server validation)
- Chat: max 10 messages per 10 seconds
- Dice rolls: max 5 per 10 seconds outside battle
