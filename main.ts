// Rubik's Cube solver for make.fun's "Build the best Rubik's Cube solver, 29 November 2026".
//
// Strategy: Kociemba two-phase search (twophase.mjs, the kit's own solver), but instead of
// stopping at the first solution of at most 22 moves (the house baseline's behaviour), each
// cube gets a large fixed node budget (20,000,000 search nodes) and the search keeps going
// for shorter solutions until that budget is spent. A window-shortcut polish then tries to
// replace every short window of the solution (lengths 9 down to 4) with a shorter equivalent
// sequence, found by solving the window's own transformation. Both stages are budgeted by
// counted work, never by the wall clock, so two runs on the same set are byte-identical.
//
// Input:  /input/<id>/cube.txt (or $MAKEFUN_INPUT_DIR) — one 54-letter facelet string per cube.
// Output: /output/<id>/solution.txt (or $MAKEFUN_OUTPUT_DIR) — moves separated by spaces.
//
// Runs as `node main.ts` on Node 22 (erasable TypeScript syntax only, no dependencies).
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

// Fixed work budgets (node counts, not time): the run is deterministic by construction.
const NODES_PER_CUBE = 20_000_000;
const POLISH_NODES = 300_000;
const MAX_LENGTH = 22;

const invertMove = (m) => {
  const face = (m / 3) | 0;
  const power = m % 3;
  return face * 3 + (power === 0 ? 2 : power === 2 ? 0 : 1);
};
const invertSequence = (moves) => moves.map(invertMove).reverse();

/** Try to shorten `moves` by replacing short windows with shorter equivalent sequences. */
function polish(moves, original) {
  let current = moves.slice();
  let improved = true;
  let passes = 0;
  while (improved && passes < 6) {
    improved = false;
    passes += 1;
    for (let w = 9; w >= 4 && !improved; w--) {
      for (let i = 0; i + w <= current.length; i++) {
        const window = current.slice(i, i + w);
        // The transformation the window applies, as a cube state from solved.
        const target = new Cube().apply(window);
        const { moves: short } = solve(target, { maxLength: w - 1, nodes: POLISH_NODES, first: false });
        if (!short || short.length >= w) continue;
        const replacement = invertSequence(short);
        // The replacement must realise exactly the same transformation as the window.
        if (new Cube().apply(replacement).toFacelets() !== target.toFacelets()) continue;
        const candidate = [...current.slice(0, i), ...replacement, ...current.slice(i + w)];
        // And the whole solution must still solve the original cube.
        if (!Cube.fromFacelets(original).apply(candidate).isSolved()) continue;
        current = candidate;
        improved = true;
        break;
      }
    }
  }
  return current;
}

function solveCube(facelets) {
  const cube = Cube.fromFacelets(facelets);
  if (cube === null) throw new Error('cube.txt names no cube');
  let { moves } = solve(cube, { maxLength: MAX_LENGTH, nodes: NODES_PER_CUBE, first: false });
  if (moves === null) {
    // Fallback: the baseline's own behaviour — first solution of at most 22 moves.
    ({ moves } = solve(cube, { maxLength: MAX_LENGTH, first: true }));
  }
  if (moves === null) return [];
  const polished = polish(moves, facelets);
  return polished.length <= moves.length ? polished : moves;
}

const INPUT = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const OUTPUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

initTables();
for (const id of readdirSync(INPUT).sort()) {
  const facelets = readFileSync(join(INPUT, id, 'cube.txt'), 'utf8').trim();
  const moves = solveCube(facelets);
  mkdirSync(join(OUTPUT, id), { recursive: true });
  writeFileSync(join(OUTPUT, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}
