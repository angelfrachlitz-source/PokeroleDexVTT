// PokéRole 3.0 type matchups. Mirrors the standard Pokémon chart, expressed as
// additive dice modifiers per the manual: Super Effective => +1 die, Not Very
// Effective => -1 die, Immune => attack does no damage.

type Relations = {
  superEffective: string[];
  notVeryEffective: string[];
  noEffect: string[];
};

export const TYPE_CHART: Record<string, Relations> = {
  Normal: { superEffective: [], notVeryEffective: ['Rock', 'Steel'], noEffect: ['Ghost'] },
  Fire: {
    superEffective: ['Grass', 'Ice', 'Bug', 'Steel'],
    notVeryEffective: ['Fire', 'Water', 'Rock', 'Dragon'],
    noEffect: [],
  },
  Water: {
    superEffective: ['Fire', 'Ground', 'Rock'],
    notVeryEffective: ['Water', 'Grass', 'Dragon'],
    noEffect: [],
  },
  Electric: {
    superEffective: ['Water', 'Flying'],
    notVeryEffective: ['Electric', 'Grass', 'Dragon'],
    noEffect: ['Ground'],
  },
  Grass: {
    superEffective: ['Water', 'Ground', 'Rock'],
    notVeryEffective: ['Fire', 'Grass', 'Poison', 'Flying', 'Bug', 'Dragon', 'Steel'],
    noEffect: [],
  },
  Ice: {
    superEffective: ['Grass', 'Ground', 'Flying', 'Dragon'],
    notVeryEffective: ['Fire', 'Water', 'Ice', 'Steel'],
    noEffect: [],
  },
  Fighting: {
    superEffective: ['Normal', 'Ice', 'Rock', 'Dark', 'Steel'],
    notVeryEffective: ['Poison', 'Flying', 'Psychic', 'Bug', 'Fairy'],
    noEffect: ['Ghost'],
  },
  Poison: {
    superEffective: ['Grass', 'Fairy'],
    notVeryEffective: ['Poison', 'Ground', 'Rock', 'Ghost'],
    noEffect: ['Steel'],
  },
  Ground: {
    superEffective: ['Fire', 'Electric', 'Poison', 'Rock', 'Steel'],
    notVeryEffective: ['Grass', 'Bug'],
    noEffect: ['Flying'],
  },
  Flying: {
    superEffective: ['Grass', 'Fighting', 'Bug'],
    notVeryEffective: ['Electric', 'Rock', 'Steel'],
    noEffect: [],
  },
  Psychic: {
    superEffective: ['Fighting', 'Poison'],
    notVeryEffective: ['Psychic', 'Steel'],
    noEffect: ['Dark'],
  },
  Bug: {
    superEffective: ['Grass', 'Psychic', 'Dark'],
    notVeryEffective: ['Fire', 'Fighting', 'Poison', 'Flying', 'Ghost', 'Steel', 'Fairy'],
    noEffect: [],
  },
  Rock: {
    superEffective: ['Fire', 'Ice', 'Flying', 'Bug'],
    notVeryEffective: ['Fighting', 'Ground', 'Steel'],
    noEffect: [],
  },
  Ghost: {
    superEffective: ['Psychic', 'Ghost'],
    notVeryEffective: ['Dark'],
    noEffect: ['Normal'],
  },
  Dragon: { superEffective: ['Dragon'], notVeryEffective: ['Steel'], noEffect: ['Fairy'] },
  Dark: {
    superEffective: ['Psychic', 'Ghost'],
    notVeryEffective: ['Fighting', 'Dark', 'Fairy'],
    noEffect: [],
  },
  Steel: {
    superEffective: ['Ice', 'Rock', 'Fairy'],
    notVeryEffective: ['Fire', 'Water', 'Electric', 'Steel'],
    noEffect: [],
  },
  Fairy: {
    superEffective: ['Fighting', 'Dragon', 'Dark'],
    notVeryEffective: ['Fire', 'Poison', 'Steel'],
    noEffect: [],
  },
};

export interface TypeEffectiveness {
  modifier: number;
  immune: boolean;
}

/**
 * Returns the additive damage modifier for an attack type against a (possibly
 * dual-type) defender. Immunity on any defender type makes the attack do nothing.
 */
export function getTypeEffectiveness(
  attackType: string,
  defenderTypes: string[],
): TypeEffectiveness {
  const relations = TYPE_CHART[attackType];
  if (!relations) return { modifier: 0, immune: false };

  let modifier = 0;
  for (const def of defenderTypes) {
    if (!def) continue;
    if (relations.noEffect.includes(def)) return { modifier: 0, immune: true };
    if (relations.superEffective.includes(def)) modifier += 1;
    else if (relations.notVeryEffective.includes(def)) modifier -= 1;
  }
  return { modifier, immune: false };
}
