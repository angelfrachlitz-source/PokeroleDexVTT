import type { Combatant, PokedexEntry, Rank } from '@pokeroledex/types';
import { createGameData, RANK_ORDER } from '@pokeroledex/game-data';
import { secureRandomInt } from '@pokeroledex/dice';

const gameData = createGameData();

export function spriteForDexNumber(num: number): string {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${num}.png`;
}

interface AttrSet {
  strength: number;
  dexterity: number;
  vitality: number;
  special: number;
  insight: number;
}

function rankPoints(rank: Rank): number {
  // Extra attribute points granted as rank climbs (approximation of PokéRole growth).
  return RANK_ORDER.indexOf(rank) * 2;
}

function buildAttributes(entry: PokedexEntry, rank: Rank): AttrSet {
  const attrs: AttrSet = {
    strength: entry.Strength,
    dexterity: entry.Dexterity,
    vitality: entry.Vitality,
    special: entry.Special,
    insight: entry.Insight,
  };
  const max: AttrSet = {
    strength: entry.MaxStrength,
    dexterity: entry.MaxDexterity,
    vitality: entry.MaxVitality,
    special: entry.MaxSpecial,
    insight: entry.MaxInsight,
  };
  const keys: (keyof AttrSet)[] = ['strength', 'dexterity', 'vitality', 'special', 'insight'];
  let points = rankPoints(rank);
  let guard = 0;
  while (points > 0 && guard < 100) {
    guard++;
    const room = keys.filter((k) => attrs[k] < max[k]);
    if (room.length === 0) break;
    const pick = room[secureRandomInt(room.length) - 1];
    attrs[pick] += 1;
    points--;
  }
  return attrs;
}

export interface GeneratedCombatant {
  combatant: Combatant;
  spriteUrl: string;
}

export function buildCombatant(
  entry: PokedexEntry,
  rank: Rank,
  side: 'ally' | 'enemy',
  ownerId?: string,
): GeneratedCombatant {
  const attributes = buildAttributes(entry, rank);
  const alert = 1;
  const hpMax = entry.BaseHP + attributes.vitality;
  const moves = gameData
    .getMovesForRank(entry, rank)
    .slice(0, 6)
    .map((m) => m.Name);
  const spriteUrl = spriteForDexNumber(entry.Number);

  const combatant: Combatant = {
    id: crypto.randomUUID(),
    type: 'pokemon',
    name: entry.Name,
    side,
    ownerId,
    spriteUrl,
    moves,
    rank,
    types: [entry.Type1, entry.Type2].filter(Boolean),
    hp: { current: hpMax, max: hpMax },
    attributes,
    alert,
    initiativeScore: attributes.dexterity + alert,
    initiativeRoll: 0,
    actionsUsed: 0,
    movesUsedThisRound: [],
    ailments: [],
    buffs: {},
    debuffs: {},
    coverLevel: 0,
    outOfRange: false,
    isFainted: false,
    isDisoriented: false,
    isInFray: false,
    activeMoves: [],
    speciesId: entry.DexID,
  };
  return { combatant, spriteUrl };
}

export function generateRandomCombatant(
  rank: Rank,
  side: 'ally' | 'enemy',
  ownerId?: string,
): GeneratedCombatant {
  const pool = gameData.getAllPokemon().filter((p) => !p.Legendary && p.Moves.length > 0);
  const entry = pool[secureRandomInt(pool.length) - 1];
  return buildCombatant(entry, rank, side, ownerId);
}

export function searchSpecies(query: string, limit = 20): PokedexEntry[] {
  const q = query.trim().toLowerCase();
  const all = gameData.getAllPokemon();
  if (!q) return all.slice(0, limit);
  return all.filter((p) => p.Name.toLowerCase().includes(q)).slice(0, limit);
}

export function getMoveSpecsForCombatant(moveNames: string[]) {
  return moveNames
    .map((name) => gameData.getMoveByName(name))
    .filter((m): m is NonNullable<typeof m> => Boolean(m));
}

export { gameData };
