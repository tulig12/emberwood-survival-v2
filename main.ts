// Emberwood v2 — the hand-in program: copies game/ and screenshots/ into the output
// directory and writes /output/dossier.json with buildDossier. Node 22 stdlib only.
// Deterministic: two runs write byte-identical output (sorted file order inside
// buildDossier, no timestamps anywhere in the output). The output directory is
// created only when it is missing and is never deleted, nor is its parent.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const root = process.cwd();

if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });
cpSync(join(root, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(root, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

// buildDossier RETURNS the dossier bytes — it does not write the file itself,
// so write them to /output/dossier.json here.
writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
}));
