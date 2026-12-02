// STAR SALVAGE — the hand-in program. Node 22, standard library only.
// It copies game/ and screenshots/ from beside itself into the output
// directory and writes dossier.json there with buildDossier from the kit's
// library. Two runs write the same bytes: the copy is a plain file copy and
// the dossier is a deterministic function of the files.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function main(): void {
  const repoDir = dirname(fileURLToPath(import.meta.url));
  const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
  const gameDir = join(repoDir, 'game');
  const shotsDir = join(repoDir, 'screenshots');

  if (!existsSync(gameDir)) throw new Error(`main: no game/ beside ${repoDir}`);
  if (!existsSync(shotsDir)) throw new Error(`main: no screenshots/ beside ${repoDir}`);
  if (outDir === '/' || outDir === repoDir) {
    throw new Error(`main: refusing to write the output into ${outDir}`);
  }

  // Start clean so a second run cannot leave a stale file behind. Clear only
  // the entries inside the output directory: the directory itself is a mount
  // point owned by root in the grader, so removing it fails.
  mkdirSync(outDir, { recursive: true });
  for (const name of readdirSync(outDir)) {
    rmSync(join(outDir, name), { recursive: true, force: true });
  }

  cpSync(gameDir, join(outDir, 'game'), { recursive: true });
  cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });

  const dossier = buildDossier(outDir, CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
}

main();
