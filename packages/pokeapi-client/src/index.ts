const POKEAPI_BASE = 'https://pokeapi.co/api/v2';
const memoryCache = new Map<string, unknown>();

export interface CachedPokemon {
  id: number;
  name: string;
  sprites: {
    front_default: string | null;
    back_default: string | null;
  };
}

export interface PokeApiClient {
  getPokemon(nameOrId: string): Promise<CachedPokemon>;
  getPokemonSprite(speciesId: string): Promise<string>;
  clearCache(): void;
}

async function fetchJson<T>(url: string): Promise<T> {
  if (memoryCache.has(url)) return memoryCache.get(url) as T;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`PokeAPI error: ${res.status} ${url}`);
  const data = await res.json() as T;
  memoryCache.set(url, data);
  return data;
}

export function createPokeApiClient(): PokeApiClient {
  return {
    async getPokemon(nameOrId) {
      return fetchJson<CachedPokemon>(`${POKEAPI_BASE}/pokemon/${nameOrId.toLowerCase()}`);
    },

    async getPokemonSprite(speciesId) {
      const localPath = `/assets/pokemon/${speciesId}.png`;
      try {
        const pokemon = await this.getPokemon(speciesId);
        return pokemon.sprites.front_default ?? localPath;
      } catch {
        return localPath;
      }
    },

    clearCache() {
      memoryCache.clear();
    },
  };
}
