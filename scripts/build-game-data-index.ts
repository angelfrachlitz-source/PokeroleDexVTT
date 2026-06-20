import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const DATA_DIR = join(ROOT, 'pokerole-data');
const OUT_DIR = join(ROOT, 'packages', 'game-data', 'src', 'generated');

interface IndexedEntity {
  _id: string;
  Name: string;
}

async function readJsonDir<T extends IndexedEntity>(folder: string): Promise<T[]> {
  const dir = join(DATA_DIR, folder);
  const files = await readdir(dir);
  const items: T[] = [];
  for (const file of files) {
    if (!file.endsWith('.json')) continue;
    const raw = await readFile(join(dir, file), 'utf-8');
    items.push(JSON.parse(raw) as T);
  }
  return items;
}

function toById<T extends IndexedEntity>(items: T[]): Record<string, T> {
  const map: Record<string, T> = {};
  for (const item of items) {
    if (item._id) map[item._id] = item;
  }
  return map;
}

function toByName<T extends { Name: string }>(items: T[]): Record<string, T> {
  const map: Record<string, T> = {};
  for (const item of items) {
    if (item.Name) map[item.Name] = item;
  }
  return map;
}

async function main() {
  console.log('Building game data index...');

  const [pokedex, moves, abilities, items, natures] = await Promise.all([
    readJsonDir(join('Pokedex')),
    readJsonDir(join('Moves')),
    readJsonDir(join('Abilities')),
    readJsonDir(join('Items')),
    readJsonDir(join('Natures')),
  ]);

  await mkdir(OUT_DIR, { recursive: true });

  const index = {
    version: '1.0.0',
    builtAt: new Date().toISOString(),
    counts: {
      pokedex: pokedex.length,
      moves: moves.length,
      abilities: abilities.length,
      items: items.length,
      natures: natures.length,
    },
  };

  const outputs: [string, unknown][] = [
    ['index.json', index],
    ['pokedex.by-id.json', toById(pokedex)],
    ['pokedex.by-name.json', toByName(pokedex)],
    ['moves.by-id.json', toById(moves)],
    ['moves.by-name.json', toByName(moves)],
    ['abilities.by-id.json', toById(abilities)],
    ['abilities.by-name.json', toByName(abilities)],
    ['items.by-id.json', toById(items)],
    ['items.by-name.json', toByName(items)],
    ['natures.by-id.json', toById(natures)],
  ];

  for (const [filename, data] of outputs) {
    const path = join(OUT_DIR, filename);
    await writeFile(path, JSON.stringify(data));
    console.log(`  ✓ ${filename}`);
  }

  // Validation: unresolved move refs
  let unresolvedMoves = 0;
  const moveNames = new Set(moves.map((m) => m.Name));
  for (const pokemon of pokedex) {
    for (const m of (pokemon as { Moves?: { Name: string }[] }).Moves ?? []) {
      if (!moveNames.has(m.Name)) unresolvedMoves++;
    }
  }
  if (unresolvedMoves > 0) {
    console.warn(`  ⚠ ${unresolvedMoves} unresolved move references`);
  }

  console.log(`Done. ${pokedex.length} Pokémon, ${moves.length} moves indexed.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
