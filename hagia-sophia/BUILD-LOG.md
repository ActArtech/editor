# Hagia Sophia — Build Log

**Date:** 2026-08-24 · **Repo:** `pascalorg/editor` @ `main` = `dd3585f9` · **Status:** Phase 1 implemented, validated locally, **not yet committed**

Companion docs: [README.md](./README.md) (charter) · [RESEARCH.md](./RESEARCH.md) (measured data) · [DESIGN.md](./DESIGN.md) (architecture) · [HANDOFF.md](./HANDOFF.md) (resume guide)

---

## 1. What exists now

### New package: `packages/plugin-hagia-sophia` (14 files)

`@pascal-app/plugin-hagia-sophia` — first-party Pascal plugin, source-direct consumption (same shape as `plugin-trees`). Plugin id `pascal:hagia-sophia`, one node kind **`hagia-sophia:column`** (`hs-column_*` ids).

```
packages/plugin-hagia-sophia/
├── package.json          peers: core/viewer/three/zod (>=0.9.1 <2); scripts: check-types, test
├── tsconfig.json         extends ../typescript-config/base.json, Bundler resolution
└── src/
    ├── index.ts            hagiaSophiaPlugin manifest (+ re-exports def/generate/refine/schema)
    ├── schema.ts           HsColumnNode = BaseNode.extend: position/rotation, variant enum,
    │                       shaftHeight/capitalHeight/shaftRadius/flutes(0–32)/entasis(0–0.05)
    ├── definition.ts       geometry-only kind; movable(x/z) rotatable(y) selectable(bbox)
    │                       duplicable deletable; floorPlaced footprint (collides:false)
    ├── geometry.ts         buildColumnGeometry → THREE.LOD:
    │                         L0 lathe shaft r(t)=R(1−0.28t+entasis·sin πt), 32 seg
    │                           + concave bowl capital (t² flare →1.9R) + abacus + plinth
    │                         L1 16 seg · L2 8-seg simple cylinders
    │                         distances [0,45,110]; shared MeshStandardMaterial per variant
    │                         named meshes hs-shaft/hs-capital/hs-abacus/hs-plinth;
    │                         local-space only (renderer owns transform)
    ├── floorplan.ts        pure (node,ctx)=>FloorplanGeometry: dashed ring + center dot
    ├── math/constants.ts   BFT=0.312, CENTRAL_SQUARE=31.2, PIER_SPRINGING=23.14,
    │                       NAVE_SPAN=30.48, NAVE_LENGTH=76.2, EXEDRA_ARC_RADIUS=7.62,
    │                       AISLE_OFFSET=7.62, LOD_DISTANCES, COLUMN_SPECS ×4 variants
    │                       (nave_verde ×8 8.53m #3d5c45 · porphyry_exedra ×8 7.54m #6e2b3c ·
    │                        aisle_verde ×16 · aisle_pillar ×8)
    ├── math/layout.ts      solveGroundFloorLayout(): pure placement solver → LayoutColumn[]
    │                       {key,variant,x,z}; deterministic pad2 keys, sorted; 40 supports
    ├── math/layout.test.ts
    ├── generate.ts         generateGroundFloor(params) → HsColumnNode[] (parse-validated,
    │                       stable ids hs-column_<key>)
    ├── generate.test.ts
    ├── refine.ts           planRefine(target,current)→SceneOps{create,update,remove} +
    │                       applyRefine(ops,store) — idempotent upsert via deterministic ids
    └── refine.test.ts
```

### App wiring (3 files edited)

| File | Change |
|---|---|
| `apps/editor/package.json` | + `"@pascal-app/plugin-hagia-sophia": "*"` |
| `apps/editor/next.config.ts` | + transpilePackages entry |
| `apps/editor/lib/bootstrap.ts` | + import & `extendPluginDiscovery(async () => [hagiaSophiaPlugin])` (no host panel yet) |

### Project docs at repo root: `hagia-sophia/`

README · RESEARCH · DESIGN · HANDOFF · this BUILD-LOG.

---

## 2. Validation evidence

| Check | Command | Result |
|---|---|---|
| Install/link | `bun install`¹ | EXIT 0; symlink at root `node_modules/@pascal-app/plugin-hagia-sophia` |
| Package tests | `bun test src` (pkg dir) | **19 pass / 0 fail**, 210 expects, 3 files |
| Package typecheck | `bunx tsc --noEmit` (pkg dir) | **exit 0** |
| App typecheck | `bunx tsc --noEmit` (apps/editor) | 74 errors — **all pre-existing on `main`**, none reference our files² |

¹ Requires env vars set each shell: `$env:BUN_INSTALL_CACHE_DIR='E:\.bun-cache'; $env:TEMP='E:\temp-bun'; $env:TMP='E:\temp-bun'` (C: was full).
² Errors are version drift between workspace pkgs on current `main` (`paletteGroup`, `blockFaceId`, `faceHost`, `SNAPSHOT_*`, `sceneApi`, …) in files we never touched.

## 3. Not yet done

- **Render QA**: dev server was booted once for a registry-log smoke test, then **stopped at user request before verification completed**. A stray `next dev` worker may still hold a port (kill via Task Manager or `Get-Process node` filter by start time). Re-run later: `bun run dev` in `apps/editor`, open `/editor`, expect console `[pascal:registry] … pascal:hagia-sophia`, then run `generateGroundFloor()` to place the 40 columns.
- **Scene integration UX**: generator/refine are exported library functions; nothing calls them from UI/MCP yet.
- **Git**: nothing committed. Planned branch `feat/hagia-sophia-ground-floor` (package + 3 wiring edits + docs). **PR only after validation + explicit approval.**
