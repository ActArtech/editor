# Learning Versions — Workflow

**Purpose:** make the Hagia Sophia reconstruction a documented, open-source learning journey. Every iteration of the model is a **version**: a scene snapshot produced through the Pascal MCP, plus a wiki page explaining what changed, why, and what was learned. PRs stack so each step is reviewable in isolation.

**Spec:** [hagia-sophia-modeling-standard.md](./hagia-sophia-modeling-standard.md)
**Postmortem:** [empty-viewport-postmortem.md](./empty-viewport-postmortem.md)

---

## 1. What a learning version is

| Artifact | Where |
|---|---|
| Scene snapshot (versioned save) | scene store, via Pascal MCP |
| Geometry export | `export-json` output archived in `wiki/versions/assets/` (optional) |
| Screenshot | `wiki/versions/assets/<version>.png` |
| Version page | `wiki/versions/<version>.md` |
| Code changes | one PR in the stack (if code changed) |

## 2. Workflow (via the Pascal MCP)

The MCP server (`packages/mcp`, stdio or HTTP transport) exposes the scene tools used below. Every version is created **through the MCP**, never by editing the DB directly:

1. `list-scenes` — locate the working scene (e.g. `hagia-sophia-ground-floor`).
2. `get-scene` / `scene-query` / `find-nodes` — read current graph state.
3. `apply-patch` / `place-item` / `create-level` / geometry kinds — make the iteration's change.
4. `save-scene` — persist; the store bumps the scene version (this is the version marker).
5. Verify headless (fresh load of the scene URL, screenshot) — record console errors as evidence of a clean run.
6. Write `wiki/versions/<version>.md`: goal, graph delta (nodes added/changed with counts), spec sections exercised, interpretation decisions (§2/§7 of the standard), screenshot reference, MCP commands used.
7. If code changed to enable the version, that change lands as its own PR in the stack; the version page links the PR.

**Naming:** `hs-v<N>-<slug>` (e.g. `hs-v1-massing`, `hs-v2-colonnade`, `hs-v3-dome`). Scene save metadata records the same label in the scene name suffix.

## 3. PR stack

Each PR builds on the previous branch; merge order = stack order. No PR mixes docs + code unless the code exists only to serve the doc.

| # | Branch | Type | Contents |
|---|---|---|---|
| 1 | `docs/hs-standard` | docs | postmortem + modeling standard + this workflow doc |
| 2 | `fix/camera-framing` | fix | restore `useAutoFrame`; level-follow clobber fix; viewer-ready re-frame |
| 3 | `fix/scene-put-transaction` | fix(mcp) | PUT `/api/scenes/:id` 500-but-commits (secondary transaction) |
| 4 | `fix/installed-plugins-migration` | feat(editor) | stale `installedPlugins` fallback/migration for pre-existing scenes |
| 5+ | `feat/hs-<version>` | feat(plugin) | kinds/features needed by learning versions (e.g. `hagia-sophia:disc`, `hagia-sophia:medallion`) |

## 4. Version log

| Version | Scene version | Goal | Doc |
|---|---|---|---|
| (baseline) | bbca88920109 v12 | colonnade + dome mass, renders correctly | — |
| hs-v1-massing | planned | site + level + massing boxes to spec grid | _pending_ |
| hs-v2-colonnade | — | 6 groups × 6 columns on module | _pending_ |
| hs-v3-dome | — | dome + pendentives on 60-unit ring | _pending_ |

## 5. Rules for contributors

- One version = one purpose = one doc page. No "misc improvements" versions.
- Every dimension in a version traces to the standard's scaling table; anything else is flagged in the version doc, not hidden.
- Never edit scene data outside the MCP tools (the API path silently 500s post-commit until the transaction fix lands — see postmortem §1).
- Screenshots are evidence: include the viewport after a clean fresh load, with console error count.