# Postmortem: Scene loads but viewport appears empty (2D and 3D)

**Date:** 2026-09-03
**Environment:** `apps/editor` standalone app, Next.js 16.2.9 (Turbopack), dev server on :3002, Windows
**Scene:** `bbca88920109` ("hagia-sophia-ground-floor", 104 nodes — site → building → level → 101 `hagia-sophia:*` plugin nodes)

## Symptom

Scene list shows the scene with the correct node count, editor chrome renders (catalog, tabs, level badge), zero console errors — but the viewport shows only the orange site outline and ground plate. No geometry in 2D or 3D. Affected **both** the Hagia Sophia scene and simpler scenes (e.g. garden-house), though less visibly.

Three independent bugs stacked on top of each other produced this. All three had to be fixed before the model appeared.

---

## Bug 1 — Camera auto-framing was accidentally deleted

- **File:** `packages/editor/src/components/editor/index.tsx`
- **Introduced by:** commit `e688792c` "Refactor first-person and spawn selection handling" (Apr 29) — removed both the `useAutoFrame` import and the `useAutoFrame()` call.
- **Effect:** nothing emitted `camera-controls:fit-scene` when a scene loaded, so the camera stayed at the hardcoded first-load default `setLookAt(20, 20, 20, ...)` (`custom-camera-controls.tsx`). For any building larger than ~20 m the camera sits inside the footprint → "empty" view with zero errors.
- **Fix:** re-added the import and the `useAutoFrame()` call in the Editor component.

## Bug 2 — Level-follow effect clobbered the framing right after it ran

- **File:** `packages/editor/src/components/editor/custom-camera-controls.tsx` (level-follow effect)
- **Effect (proven with temporary `[cam-debug]` logs in the dev log):** on load the sequence was: auto-frame emit → `fit-scene` handled → camera framed correctly → *then* the level-follow effect ran for the first time (`currentLevelId: null → 'level_…'`) with `firstLoadWas: true` and executed `setLookAt(20,20,20,0,0,0)` + `moveTo(0, 0, 0)` — teleporting the camera back inside the building. On slow (direct URL) loads a later scene re-apply re-framed and masked the bug; on fast (client-side navigation from `/scenes`) loads nothing did.
- **Fix:** the first-load default pose now only applies when the scene store is empty (scene-less editor), and `moveTo` on level change only fires on a *real* level switch (`previousLevelId !== null && previousLevelId !== currentLevelId`) — the initial `null → level` transition is skipped.
- **Hardening:** added a last-word re-frame effect in `index.tsx` that emits `camera-controls:fit-scene` once the viewer signals scene-ready, so any load-driven camera effect that runs after auto-frame cannot win.

## Bug 3 — Scene's `installedPlugins` list excluded the Hagia Sophia plugin (the actual "nothing renders" cause)

- **Mechanism:** the scene graph stores an explicit `installedPlugins` array. `NodeRenderer` (`packages/viewer/src/components/renderers/node-renderer.tsx`) calls `isNodeKindEnabled(node.type, installedPlugins)` (`packages/core/src/registry/registry.ts`) and returns `null` for kinds whose plugin id is not in the list — in **both 2D and 3D**. This scene's list was `["pascal:trees", "pascal:streetscape"]` with no `"pascal:hagia-sophia"`, so all 101 hs-\* nodes rendered nothing despite `visible: true` and intact geometry definitions.
- **Why the list was stale:** `applySceneGraphToEditor` (`packages/editor/src/lib/scene.ts`) uses a scene's `installedPlugins` verbatim when present (`hasExplicitPluginInstallState: true`); default-installed plugins never apply. The list was frozen at an early save before the HS plugin existed, and explicitly-installed lists never pick up plugins added later.
- **Fix (data, not code):** added `"pascal:hagia-sophia"` to the scene's `installedPlugins` via `PUT /api/scenes/bbca88920109` (scene now v12, all 104 nodes intact). Verified headless: dome + colonnade render.

---

## Verification

Headless (patchright) fresh loads and the real user flow (`/scenes` → open scene): camera frames the colonnade, dome geometry visible in 3D. Confirmed by the user locally after hard refresh.

## Known issues discovered on the way (unfixed)

1. **`PUT /api/scenes/:id` returns 500 but commits.** Response: `{error: "internal_error", message: "cannot commit - no transaction is active"}` — yet each PUT bumps the version and persists. The failure is in a secondary transaction after the main save (likely the SSE event append) in `packages/mcp/src/storage/sqlite-scene-store.ts`. Editor autosaves go through the same endpoint: data lands, but users see spurious save errors. **Note:** the storage layer is under active refactor (sqljs/SQL.js driver work in the working tree) — validate against that branch first.
2. **Design flaw — plugin install state freezes.** Defaults are frozen into each scene as explicit state, so any plugin added *after* a scene was created never applies to it. Every pre-existing scene has this problem. Needs a migration (add newly-registered always-on plugins to existing scenes) or a policy change (fall back to registry defaults when the scene's list predates a plugin).
3. **Dev-global probes unreliable via `page.evaluate`** on this app (`window.__pascalCameraControls`, `window.__pascalNodeRegistry` read as undefined even when the setting code provably runs). Trust `[browser]`-prefixed dev-log lines and screenshots over in-page evaluate probes when debugging this app headlessly.

## Files changed (code fixes, uncommitted at time of writing)

- `packages/editor/src/components/editor/index.tsx` — restore `useAutoFrame` import + call; viewer-ready re-frame effect.
- `packages/editor/src/components/editor/custom-camera-controls.tsx` — level-follow clobber fix; dev-global gate removed (`process.env` is not statically replaced in source-aliased workspace packages under Turbopack, so the gate threw client-side).
- Scene data: `bbca88920109.installedPlugins += "pascal:hagia-sophia"`.
