# Rubik's Cube solver — make.fun bounty entry

Entry for make.fun's **"Build the best Rubik's Cube solver, 29 November 2026"**
(`rubiks-cube-solver-01-run-20261129`, $175 in USDC).

## What it does

`main.ts` (Node 22, no dependencies) reads one scrambled 3×3×3 cube per instance from
`/input/<id>/cube.txt` (54-letter Kociemba facelet string) and writes a solving move
string to `/output/<id>/solution.txt`. A set of 10 cubes is solved in one run.

## How it beats the house baseline

The house baseline (make.fun's own two-phase 1.0.0) stops at the **first** solution of at
most 22 moves. This entry uses the same two-phase algorithm but searches much harder:

1. **Deep two-phase search** — each cube gets a fixed budget of 30,000,000 search nodes
   (`solve(..., { maxLength: 22, nodes: 30_000_000, first: false })`); the search keeps
   going for shorter solutions until the budget is spent instead of stopping at the first
   one it finds.
2. **Window-shortcut polish** — every window of 4–9 consecutive moves in the solution is
   re-solved on its own; if a shorter sequence realises exactly the same transformation,
   it is spliced in. Each splice is verified twice (same transformation, whole cube
   still solved) before it is kept.

Both stages are budgeted by **counted work, never by the wall clock**, so two runs on the
same set produce byte-identical output (the competition requires determinism).

## Results on the kit's practice set

| | mean solution length | score (of 1,000,000) |
|---|---|---|
| House baseline (two-phase 1.0.0, first ≤ 22) | 21.8 | 565,000 |
| This entry | 19.5 | 662,000 |

Practice-set solution lengths: 16, 21, 19, 21, 19, 20, 20, 19, 20, 20
(par 14–16; every cube solved). Local run time for the whole set ≈ 16 s of the 60 s wall
budget; the repository is ≈ 30 KB of the 1 MiB cap.

## Files

- `main.ts` — driver: deep search + polish, deterministic by node budget.
- `cube.mjs` — the kit's cubie model (make.fun / cubejs 1.3.2, MIT; see `NOTICE`).
- `twophase.mjs` — the kit's two-phase solver (Kociemba's algorithm as cubejs 1.3.2
  implements it, MIT; see `NOTICE`). Used as the search engine, with the search
  strategy above — the difference from the baseline is how long it searches, not the
  tables.
- `LICENSE` — MIT. `NOTICE` — upstream licences and copyright lines.

## Run locally

```sh
mkdir -p out && MAKEFUN_INPUT_DIR=<kit>/practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```
