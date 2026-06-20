import type {
  PokedexEntry,
  Move,
  Ability,
  Item,
  Nature,
  GameDataIndex,
  Rank,
} from '@pokeroledex/types';

import indexMeta from './generated/index.json' with { type: 'json' };
import pokedexById from './generated/pokedex.by-id.json' with { type: 'json' };
import pokedexByName from './generated/pokedex.by-name.json' with { type: 'json' };
import movesById from './generated/moves.by-id.json' with { type: 'json' };
import movesByName from './generated/moves.by-name.json' with { type: 'json' };
import abilitiesById from './generated/abilities.by-id.json' with { type: 'json' };
import abilitiesByName from './generated/abilities.by-name.json' with { type: 'json' };
import itemsById from './generated/items.by-id.json' with { type: 'json' };
import itemsByName from './generated/items.by-name.json' with { type: 'json' };
import naturesById from './generated/natures.by-id.json' with { type: 'json' };

const RANK_ORDER: Rank[] = ['Starter', 'Rookie', 'Standard', 'Advanced', 'Expert', 'Ace', 'Master', 'Champion'];

export interface GameData {
  getMeta(): GameDataIndex;
  getPokemonById(id: string): PokedexEntry | undefined;
  getPokemonByName(name: string): PokedexEntry | undefined;
  getAllPokemon(): PokedexEntry[];
  getMoveById(id: string): Move | undefined;
  getMoveByName(name: string): Move | undefined;
  getAbilityById(id: string): Ability | undefined;
  getAbilityByName(name: string): Ability | undefined;
  getItemById(id: string): Item | undefined;
  getItemByName(name: string): Item | undefined;
  getNatureById(id: string): Nature | undefined;
  getMovesForRank(pokemon: PokedexEntry, rank: Rank): Move[];
  getStarters(): PokedexEntry[];
}

export function createGameData(): GameData {
  const pokedexIdMap = pokedexById as Record<string, PokedexEntry>;
  const pokedexNameMap = pokedexByName as Record<string, PokedexEntry>;
  const movesIdMap = movesById as unknown as Record<string, Move>;
  const movesNameMap = movesByName as unknown as Record<string, Move>;
  const abilitiesIdMap = abilitiesById as Record<string, Ability>;
  const abilitiesNameMap = abilitiesByName as Record<string, Ability>;
  const itemsIdMap = itemsById as unknown as Record<string, Item>;
  const itemsNameMap = itemsByName as unknown as Record<string, Item>;
  const naturesIdMap = naturesById as Record<string, Nature>;

  return {
    getMeta: () => indexMeta as GameDataIndex,

    getPokemonById: (id) => pokedexIdMap[id],
    getPokemonByName: (name) => pokedexNameMap[name],
    getAllPokemon: () => Object.values(pokedexIdMap),

    getMoveById: (id) => movesIdMap[id],
    getMoveByName: (name) => movesNameMap[name],

    getAbilityById: (id) => abilitiesIdMap[id],
    getAbilityByName: (name) => abilitiesNameMap[name],

    getItemById: (id) => itemsIdMap[id],
    getItemByName: (name) => itemsNameMap[name],

    getNatureById: (id) => naturesIdMap[id],

    getMovesForRank(pokemon, rank) {
      const maxIdx = RANK_ORDER.indexOf(rank);
      return pokemon.Moves.filter((m) => RANK_ORDER.indexOf(m.Learned) <= maxIdx)
        .map((m) => movesNameMap[m.Name])
        .filter((m): m is Move => m !== undefined);
    },

    getStarters: () =>
      Object.values(pokedexIdMap).filter((p) => p.GoodStarter && !p.Legendary),
  };
}

export { RANK_ORDER };
