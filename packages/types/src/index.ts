// PokéRole ranks
export type Rank =
  | 'Starter'
  | 'Rookie'
  | 'Standard'
  | 'Advanced'
  | 'Expert'
  | 'Ace'
  | 'Master'
  | 'Champion';

export type PokemonType =
  | 'Normal' | 'Fire' | 'Water' | 'Electric' | 'Grass' | 'Ice'
  | 'Fighting' | 'Poison' | 'Ground' | 'Flying' | 'Psychic' | 'Bug'
  | 'Rock' | 'Ghost' | 'Dragon' | 'Dark' | 'Steel' | 'Fairy';

export type MoveCategory = 'Physical' | 'Special' | 'Support' | string;

export type EvolutionKind = 'Stat' | 'Stone' | 'Level' | 'Trade' | 'Mega' | 'Form' | 'Special';

export interface HeightWeight {
  Meters?: number;
  Feet?: number;
  Kilograms?: number;
  Pounds?: number;
}

export interface Evolution {
  From?: string;
  To?: string;
  Kind: EvolutionKind;
  Stat?: string;
  Value?: number;
  Item?: string;
  Region?: string;
  Special?: string;
}

export interface LearnedMove {
  Learned: Rank;
  Name: string;
}

export interface PokedexEntry {
  Number: number;
  DexID: string;
  Name: string;
  _id: string;
  Type1: string;
  Type2: string;
  BaseHP: number;
  Strength: number;
  MaxStrength: number;
  Dexterity: number;
  MaxDexterity: number;
  Vitality: number;
  MaxVitality: number;
  Special: number;
  MaxSpecial: number;
  Insight: number;
  MaxInsight: number;
  Ability1: string;
  Ability2: string;
  HiddenAbility: string;
  EventAbilities: string;
  RecommendedRank: Rank;
  Legendary: boolean;
  GoodStarter: boolean;
  GenderType: string;
  DexCategory: string;
  DexDescription: string;
  Height: { Meters: number; Feet: number };
  Weight: { Kilograms: number; Pounds: number };
  Image: string;
  Evolutions: Evolution[];
  Moves: LearnedMove[];
}

export interface MoveAilment {
  Type: string;
  Affects: string;
  ChanceDice?: number;
}

export interface MoveStatChange {
  Stats: string[];
  Stages: number;
  Affects: string;
  ChanceDice?: number;
}

export interface MoveAddedEffects {
  Ailments?: MoveAilment[];
  StatChanges?: MoveStatChange[];
  Heal?: { Type: string; Percentage: number; Target: string };
}

export interface Move {
  Name: string;
  _id: string;
  Type: string;
  Category: MoveCategory;
  Power: number | string;
  Damage1: string;
  Damage2: string;
  Accuracy1: string;
  Accuracy2: string;
  Target: string;
  Effect: string;
  Description: string;
  Attributes: Record<string, unknown>;
  AddedEffects?: MoveAddedEffects;
}

export interface Ability {
  Name: string;
  _id: string;
  Effect: string;
  Description: string;
}

export interface Item {
  Name: string;
  _id: string;
  Source: string;
  PMD: boolean;
  Pocket: string;
  Category: string;
  Description: string;
  OneUse: boolean;
  TrainerPrice: number | string;
  Image: string;
  ForPokemon?: string;
  ForTypes?: string[];
  Boost?: string;
  Value?: number;
  HealthRestored?: number;
  Cures?: string[];
  MaxMovePower?: number;
}

export interface Nature {
  Name: string;
  Nature: string;
  Confidence: number;
  Keywords: string;
  Description: string;
  _id: string;
}

// Character sheets
export interface Attributes {
  strength: number;
  dexterity: number;
  vitality: number;
  special?: number;
  insight: number;
}

export interface HpWill {
  current: number;
  max: number;
}

export interface InventoryItem {
  itemId: string;
  name: string;
  quantity: number;
  pocket: string;
}

export interface AilmentInstance {
  type: string;
  degree: number;
}

export interface TrainerSheet {
  name: string;
  rank: Rank;
  attributes: Omit<Attributes, 'special'>;
  skills: Record<string, number>;
  hp: HpWill;
  will: HpWill;
  inventory: InventoryItem[];
}

export interface PokemonSheet {
  speciesId: string;
  nickname?: string;
  rank: Rank;
  attributes: Required<Attributes>;
  hp: HpWill;
  will: HpWill;
  alert: number;
  natureId: string;
  moves: string[];
  heldItemId?: string;
  ailments: AilmentInstance[];
  happiness: number;
  loyalty: number;
  abilityId?: string;
}

// Campaign
export type CampaignRole = 'gm' | 'player';
export type TokenType = 'trainer' | 'pokemon' | 'npc';

export interface CampaignSettings {
  officialRules?: boolean;
  lethalDamage?: boolean;
  maxPlayers?: number;
}

export interface Campaign {
  id: string;
  name: string;
  inviteCode: string;
  gmId: string;
  settings: CampaignSettings;
  createdAt: string;
}

export interface MapToken {
  id: string;
  mapId: string;
  ownerId?: string;
  type: TokenType;
  label?: string;
  spriteUrl?: string;
  x: number;
  y: number;
  meta: Record<string, unknown>;
}

export interface GridData {
  width: number;
  height: number;
  cellSize: number;
}

// Battle
export type BattleStatus = 'setup' | 'active' | 'paused' | 'ended';
export type BattlePhase = 'initiative' | 'action' | 'reaction' | 'damage' | 'resolution' | 'end_round';
export type WeatherType = 'sun' | 'rain' | 'sandstorm' | 'snow' | 'hail' | 'fog' | null;

export type CombatantType = 'pokemon' | 'trainer' | 'npc';

export interface Combatant {
  id: string;
  type: CombatantType;
  name: string;
  ownerId?: string;
  side: 'ally' | 'enemy';
  spriteUrl?: string;
  moves?: string[];
  rank: Rank;
  types: string[];
  hp: HpWill;
  attributes: Attributes;
  alert: number;
  initiativeScore: number;
  initiativeRoll: number;
  actionsUsed: number;
  movesUsedThisRound: string[];
  ailments: AilmentInstance[];
  buffs: Record<string, number>;
  debuffs: Record<string, number>;
  heldItemId?: string;
  coverLevel: number;
  outOfRange: boolean;
  isFainted: boolean;
  isDisoriented: boolean;
  isInFray: boolean;
  activeMoves: string[];
  speciesId?: string;
}

export interface FieldEffect {
  id: string;
  type: string;
  source: string;
  duration?: number;
  data: Record<string, unknown>;
}

export interface BattleSettings {
  officialRules: boolean;
  lethalDamage: boolean;
  maxStatusesPerPokemon: number;
}

export interface BattleState {
  round: number;
  status: BattleStatus;
  background: string;
  weather: WeatherType;
  fieldEffects: FieldEffect[];
  combatants: Combatant[];
  initiativeQueue: string[];
  activeCombatantId: string | null;
  phase: BattlePhase;
  settings: BattleSettings;
  version: number;
  reactionTargetId?: string;
  pendingAction?: Record<string, unknown>;
}

export interface DiceRollResult {
  faces: number[];
  poolSize: number;
  successes: number;
  requiredSuccesses: number;
  isSuccess: boolean;
  isCriticalFail: boolean;
  isCriticalHit: boolean;
}

export interface BattleLogEntry {
  id?: string;
  battleId: string;
  actorId: string;
  actionType: string;
  diceResult?: DiceRollResult;
  message: string;
  timestamp?: string;
}

// Roguelike
export type NodeType = 'wild' | 'trainer' | 'treasure' | 'event' | 'rest' | 'elite' | 'boss' | 'start';

export interface RoguelikeNode {
  id: string;
  type: NodeType;
  completed: boolean;
  data?: Record<string, unknown>;
}

export interface RoguelikeRun {
  id: string;
  userId: string;
  seed: string;
  status: 'active' | 'won' | 'lost' | 'abandoned';
  floor: number;
  party: PokemonSheet[];
  inventory: InventoryItem[];
  map: RoguelikeNode[][];
  currentNodeId?: string;
}

// Game data index metadata
export interface GameDataIndex {
  version: string;
  builtAt: string;
  counts: {
    pokedex: number;
    moves: number;
    abilities: number;
    items: number;
    natures: number;
  };
}
