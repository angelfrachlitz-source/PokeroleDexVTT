/**
 * Preload PokeAPI sprites for pokerole-data species.
 * Run: pnpm run preload:pokeapi
 *
 * Requires network. Downloads to apps/web/public/assets/pokemon/
 */
import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const POKEDEX_DIR = join(ROOT, 'pokerole-data', 'Pokedex');
const OUT_DIR = join(ROOT, 'apps', 'web', 'public', 'assets', 'pokemon');

const DELAY_MS = 100;

function slugify(id: string): string {
  return id.replace(/-/g, '-');
}

async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const files = await readdir(POKEDEX_DIR);
  const manifest: Record<string, string> = {};
  let downloaded = 0;
  let failed = 0;

  for (const file of files) {
    if (!file.endsWith('.json')) continue;
    const entry = JSON.parse(await readFile(join(POKEDEX_DIR, file), 'utf-8'));
    const slug = slugify(entry._id);
    const url = `https://pokeapi.co/api/v2/pokemon/${slug}`;

    try {
      const res = await fetch(url);
      if (!res.ok) {
        failed++;
        continue;
      }
      const data = await res.json() as { sprites: { front_default: string | null } };
      const spriteUrl = data.sprites?.front_default;
      if (!spriteUrl) {
        failed++;
        continue;
      }
      const imgRes = await fetch(spriteUrl);
      const buffer = Buffer.from(await imgRes.arrayBuffer());
      const outPath = join(OUT_DIR, `${slug}.png`);
      await writeFile(outPath, buffer);
      manifest[entry._id] = `/assets/pokemon/${slug}.png`;
      downloaded++;
      if (downloaded % 50 === 0) console.log(`  ${downloaded} sprites...`);
    } catch {
      failed++;
    }
    await sleep(DELAY_MS);
  }

  await writeFile(join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log(`Done. Downloaded: ${downloaded}, Failed: ${failed}`);
}

main().catch(console.error);
