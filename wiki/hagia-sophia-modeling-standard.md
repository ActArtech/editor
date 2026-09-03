# Hagia Sophia — Geometric Modeling Standard (Symmetria Spec)

**Status:** Project modeling standard for the `plugin-hagia-sophia` reconstruction
**Applies to:** `packages/editor`, `packages/mcp` (scene tools), `plugin-hagia-sophia`
**Companion doc:** [learning-versions.md](./learning-versions.md) — how each version of the model is produced and documented
**Postmortem for the session that produced this standard:** [empty-viewport-postmortem.md](./empty-viewport-postmortem.md)

---

## 0. Scope and historicity

This document defines the **parametric design spec used by this project's reconstruction** — it is the convention contributors must follow so every version of the model is built the same way.

Claims fall into two classes and are labeled accordingly throughout:

- **[H]** Historical (mainstream scholarship): construction 532–537 CE; architects Anthemius of Tralles and Isidore of Miletus; great dome ≈ 31 m diameter; nave arcades in six divisions per side; imperial monograms of Justinian and Theodora as marble roundels.
- **[S] Spec convention** (this project's design system, not established historical fact): the monogram-diameter module, the 6 → 10 → 16 → 60 → 360 number progression, the π-bearing latitude reference, the Lyra/Vega celestial mapping, and the 123.6° entrance heading. These govern **how we generate the model**, not what we claim about the building.

---

## 1. Design philosophy: symmetria

Every element is an integer multiple of one module, so the whole model is generated from a single number [S]. In the parametric pipeline this is enforced literally: no dimension may appear in code that is not `n × D` for an integer `n` from the approved set `{6, 10, 16, 36, 60, 360}`.

## 2. The module: monogram diameter `D`

- **[H]** The imperial monograms of Justinian and Theodora (carved in marble within white marble rings) are the symbolic reference.
- **[S]** Their diameter `D` is the fundamental unit of the reconstruction.
- **Derived scale:** the great dome ≈ 31 m [H] is 60 units [S] → **D ≈ 0.517 m**. All scene coordinates are meters computed from this.
- **Open question (flagged, unresolved):** 360 D for the entrance→apse nave length gives ≈ 186 m, which exceeds the historical footprint. Either the multiplier applies to a different span (nave *width* system, full nave + atrium) or the count is not a length. Do not silently "fix" this — versions must record their interpretation in the version doc.

## 3. Modular scaling table

| Multiplier | Dimension in units | Element |
|---|---|---|
| ×1 | 1.0 | Monogram diameter — primary reference circle |
| ×6 | 6.0 | Column capital height |
| ×6 | 6.0 | Queen's circle (Theodora's position) diameter |
| ×16 | 16.0 | Coronation central disc diameter |
| ×36 | 36.0 (6×6) | Emperor's entrance height |
| ×60 | ≈31 m | Great dome diameter (also the divine/star unit ×10 reference) |
| ×360 | — | Nave length, imperial entrance → apse (**unresolved**, see §2) |

**Number progression:** 6 → 10 → 16 → 60 → 360 [S]. Ratios 6:10, 10:16, 16:60, 60:360. Pythagorean rationale: 6 perfect (1+2+3 = 6, 1×2×3 = 6); 10 tetractys/divine; 16 = 4² material completion; 60 = 6 × 10; 360 full circle.

## 4. Circle network

1. **Primary [H/S]:** monogram roundels — marble with white ring banding; above the imperial entrance, at Theodora's honor position, at the coronation site.
2. **Secondary [H/S]:** the great dome (~31 m) with its white fenestration ring; six arcade openings per nave side; six groups of six columns.
3. **Tertiary [S]:** ceremonial floor discs — 16 banded (white marble band) + 16 unbanded; coronation central disc (16 D); queen's circle (6 D).

All circular geometry is generated from radius and π; each circle's C/d is exactly π by construction, and tolerance checks below verify the built model honours that.

## 5. Coordinate system for the model

- **Origin:** the imperial entrance threshold.
- **+X** = east (along the 28.9800° E longitude axis) [S]; **+Z** = north (toward 41.0085° N, the π-bearing latitude reference) [S]; **+Y** = up.
- **Entrance heading:** 123.6° clockwise from true north defines the nave axis [S]. Convert to the editor's Y-rotation convention when placing oriented kinds.
- **Grid unit:** `D ≈ 0.517 m`. Snap positions to multiples of D/2 where subdivision is needed.

## 6. Mapping to pascal node kinds

| Element | Kind | Status |
|---|---|---|
| Columns (6 groups × 6) | `hagia-sophia:column` | exists (colonnade scenes) |
| Arches / arcades | `hagia-sophia:arch` | exists |
| Great dome + semi-domes | `hagia-sophia:dome` | exists |
| Pendentives | `hagia-sophia:pendentive` | exists |
| Piers | `hagia-sophia:pier` | exists |
| Floor discs (32) | `hagia-sophia:disc` (variant: banded/unbanded) | **proposed** |
| Monogram roundels (wall) | `hagia-sophia:medallion` | **proposed** |

Geometry-only kinds (per `wiki/architecture/node-definitions.md`): `def.geometry` + `GeometrySystem` own the mount; no custom renderer/system/tool unless interaction demands it.

## 7. Model validation checklist (per version)

These are **checks on the generated model** (headless screenshots + scene queries via MCP), reproducible in CI or a verify script:

1. All multiples are integer multiples of D (spot-check capital heights = 6 D, queen's circle = 6 D, coronation disc = 16 D, entrance height = 36 D).
2. Every circular kind's geometry uses radius×π paths (no polygonal approximations above 0.5% chord error).
3. Counts match the spec: 6 groups of 6 columns; 6 arcade divisions per side; 16 + 16 floor discs.
4. Mirror symmetry about the nave axis: paired element positions differ by < 1% of span.
5. Entrance heading applied: nave axis at 123.6° from north (compare against site outline).
6. Version doc records any interpretation decisions (esp. the ×360 tension in §2).

## 8. Glossary

| Term | Meaning |
|---|---|
| Symmetria | Balance/harmony of all elements through numerical ratios [S] |
| `D` | Monogram diameter — the module (≈ 0.517 m derived) [S] |
| Tetractys | Pythagorean 1-2-3-4-10 divine number [S] |
| Vega / Lyra | Celestial counterpart to the entrance / aligned constellation [S] |
| Ring Nebula (M57) | Ringed celestial object paralleling the circle motif [S] |
| Banded disc | Floor disc with white marble ring (one of 16) [S] |
