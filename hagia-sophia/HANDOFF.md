# HANDOFF — Resume Point After Restart

Read this first, then `README.md` (project charter) and `RESEARCH.md` (full sourced research).
This file records the exact state at the end of the 2026-08-24 session.

## ⚠️ Environment Gotcha (applies to EVERY new shell after restart)

The **C: drive is full** (~1.9 GB free). Bun's default cache/temp live on C:, so a plain
`bun install` fails with `ENOSPC extracting tarball`. Use this instead:

```powershell
$env:BUN_INSTALL_CACHE_DIR='E:\.bun-cache'
$env:TEMP='E:\temp-bun'; $env:TMP='E:\temp-bun'
bun install
```

Cache was purged from C: and redirected to `E:\.bun-cache`. Last install: **EXIT 0**, 341 packages,
~7 min (E: is slow — "Slow filesystem detected" warning is expected, harmless).

## Git State

- Branch: **`main` @ `dd3585f9`**, synced with `origin/main` (pascalorg/editor). This pulled +120 commits:
  new packages (`capture-protocol/`, `capture-viewer/`, `cli/`), new `block` node kind,
  wall-batch-system, MCP `door-clearance`/`layout-clearance` tools.
- Remotes: `origin` = pascalorg/editor (upstream), `fork` = ActArtech/editor (user's fork).
- User's old branch `feat/core-plan-footprint` exists only on the fork — **not merged upstream**.
- Untracked (intentionally not committed yet): `hagia-sophia/`, `pr-study/`, `.omo/`.

## Todo State

| # | Task | Status |
|---|---|---|
| 1 | Parallel research (columns / math / assets / repo integration) | ✅ done |
| 2 | Synthesize into `hagia-sophia/RESEARCH.md` | ✅ done |
| 3 | Project folder + README/docs skeleton | ✅ done |
| 4 | Design component architecture (hs-column kinds, arch/pier/bay logic, LOD strategy) | ⬜ NEXT |
| 5 | Implement generator function — ground floor colonnade, real dimensions | ⬜ pending |
| 6 | Implement refine function | ⬜ pending |
| 7 | Validate locally (bun test + render QA in editor) | ⬜ pending |
| 8 | Local commits; PR only after validation **and user approval** | ⬜ pending |

## Next Steps (in order)

1. Read `wiki/architecture/node-schemas.md`, `node-definitions.md`, `scene-registry.md`,
   `renderers.md` before writing any code (repo rule for architecture-sensitive changes).
2. Design phase (todo 4): decide node kinds & schema fields, bay/pier placement model, LOD approach.
3. Implement generator (todo 5) using constants from `RESEARCH.md §3`.
4. Implement refine (todo 6), validate (todo 7), commit locally (todo 8).

## Repo Integration Cheat-Sheet (from completed scout)

- Node schemas (zod): `packages/core/src/schema/nodes/*.ts`
- Node definitions: `packages/nodes/src/<kind>/definition.ts` — geometry builder precedent:
  `packages/nodes/src/turbine-vent/geometry.ts`; renderer variant: `packages/nodes/src/column/definition.ts`
- Registration: append to `nodes[]` in `packages/nodes/src/index.ts` (`builtinPlugin`, id `pascal:core`)
- Registry: `packages/core/src/registry/registry.ts` `registerNode()`
- Procedural scene-building precedent: `packages/mcp/src/templates/garden-house.ts` (+ two-bedroom, empty-studio)
- MCP tools entry: `packages/mcp/src/tools/index.ts` `registerTools()`
- Tests: `bun test`, co-located `*.test.ts`; **no LOD support exists anywhere** — must be custom

## Key Constants (full tables in RESEARCH.md)

`BFT=0.312m · CENTRAL_SQUARE=31.2m · ANALEMMA_RATIO=100/106 · SQRT2_RATIONAL={99,140} ·
APSE_HEPTAGON_ANGLE=360/7 · PIER_SPRINGING_H=23.14m · NAVE_SPAN=30.48m · NAVE_LENGTH=76.2m`

Ground-floor columns: nave verde shaft 8.53 m / total 10.36 m / Ø~0.9 m ×8;
porphyry exedra shaft 7.54 m / total 9.45 m / Ø0.94 m ×8; aisle verde ×16 (heights TBD);
aisle pillars ×8. 4 cols → 5 bays per arcade.

## Open Questions (blocked on Van Nice plates, Dumbarton Oaks)

- Verde antico column diameter (verify pl. 9–11)
- Aisle verde heights (unpublished → currently assume nave values)
- Great pier irregular footprint polygons (~100 m² each)
