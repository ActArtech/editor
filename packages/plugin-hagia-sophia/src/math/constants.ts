/** Byzantine foot in metres. RESEARCH §3 — Hoffmann & Theocharis 2002. */
export const BYZANTINE_FOOT_M = 0.312

/** Central dome square side (= 100 BFT). RESEARCH §1/§3 — laser-verified plan. */
export const CENTRAL_SQUARE_SIDE_M = 31.2

/** Great pier height to arch springing (Phase 2). RESEARCH §1 — Mainstone-derived. */
export const PIER_SPRINGING_HEIGHT_M = 23.14

/**
 * Dome-axis assembly constants (Phase 2a).
 * RESEARCH §1 — central square 31.2 m (= 100 BFT); springing 23.14 m; dome R ≈ 15.55 m.
 * PENDENTIVE_RISE is a placement estimate (~7 m) so the drum base sits above springing.
 */
export const DOME_AXIS_CONSTANTS = {
  /** Central square side under the main dome (= CENTRAL_SQUARE_SIDE_M). */
  PIER_SQUARE: 31.2,
  /** Great pier height to arch springing. */
  SPRINGING_H: 23.14,
  /** Vertical offset from springing to dome drum base (placement estimate). */
  PENDENTIVE_RISE: 7,
  /** Main dome clear radius (m). */
  DOME_RADIUS: 15.55,
} as const

/** Great-pier shaft height — same as arch springing (Mainstone-derived). */
export const PIER_HEIGHT = DOME_AXIS_CONSTANTS.SPRINGING_H

/**
 * Default great-pier plan polygon (local XZ metres, CCW).
 * RESEARCH §1 — four piers ~100 m² irregular ashlar; exact Van Nice pl. 45–46
 * polygons unknown, so this is a 12×12 m square with two 2.5×2.2 m re-entrant
 * niches per side (shoelace ≈ 100 m²) until survey plates land.
 */
export const DEFAULT_PIER_FOOTPRINT: ReadonlyArray<readonly [number, number]> = [
  [-6, -6],
  [-4.5, -6],
  [-4.5, -3.8],
  [-2, -3.8],
  [-2, -6],
  [2, -6],
  [2, -3.8],
  [4.5, -3.8],
  [4.5, -6],
  [6, -6],
  [6, -4.5],
  [3.8, -4.5],
  [3.8, -2],
  [6, -2],
  [6, 2],
  [3.8, 2],
  [3.8, 4.5],
  [6, 4.5],
  [6, 6],
  [4.5, 6],
  [4.5, 3.8],
  [2, 3.8],
  [2, 6],
  [-2, 6],
  [-2, 3.8],
  [-4.5, 3.8],
  [-4.5, 6],
  [-6, 6],
  [-6, 4.5],
  [-3.8, 4.5],
  [-3.8, 2],
  [-6, 2],
  [-6, -2],
  [-3.8, -2],
  [-3.8, -4.5],
  [-6, -4.5],
]

/** Colonnade-to-colonnade nave span. RESEARCH §1 — Van Nice/Mainstone. */
export const NAVE_SPAN_M = 30.48

/** Nave length along the building axis. RESEARCH §1 — Van Nice/Mainstone. */
export const NAVE_LENGTH_M = 76.2

/** Arcade columns per row → 5 bays. RESEARCH §1 — Justinianic 5-bay rhythm. */
export const ARCADE_COLUMNS_PER_ROW = 4

/** Aisle verde columns per outer row (16 total both aisles). RESEARCH §1. */
export const AISLE_COLUMN_COUNT_PER_ROW = 8

/** Exedra quarter-circle radius from arcade line (half aisle width). TBD Van Nice. */
export const EXEDRA_ARC_RADIUS_M = 7.62

/** Outer aisle row offset beyond arcade line. TBD Van Nice. */
export const AISLE_OFFSET_M = 7.62

/** THREE.LOD level distances (m): L0 detailed, L1 mid, L2 low. DESIGN §2. */
export const LOD_DISTANCES = [0, 45, 110] as const

export type HsColumnVariant = 'nave_verde' | 'porphyry_exedra' | 'aisle_verde' | 'aisle_pillar'

export const COLUMN_SPECS: Record<
  HsColumnVariant,
  {
    count: number
    shaftHeight: number
    capitalHeight: number
    shaftRadius: number
    color: string
    label: string
  }
> = {
  // RESEARCH §1 — shaft 8.53 m, total 10.36 m; Ø~0.9 TBD Van Nice pl.9–11
  nave_verde: {
    count: 8,
    shaftHeight: 8.53,
    capitalHeight: 1.83,
    shaftRadius: 0.45,
    color: '#3d5c45',
    label: 'Nave verde antico',
  },
  // RESEARCH §1 — shaft 7.54 m, total 9.45 m; Ø0.94
  porphyry_exedra: {
    count: 8,
    shaftHeight: 7.54,
    capitalHeight: 1.91,
    shaftRadius: 0.47,
    color: '#6e2b3c',
    label: 'Exedra porphyry',
  },
  // RESEARCH §1 — heights unpublished — assume nave values TBD
  aisle_verde: {
    count: 16,
    shaftHeight: 8.53,
    capitalHeight: 1.83,
    shaftRadius: 0.45,
    color: '#3d5c45',
    label: 'Aisle verde antico',
  },
  // RESEARCH §1 — rectangular Proconnesian modeled as column, TBD
  aisle_pillar: {
    count: 8,
    shaftHeight: 8.53,
    capitalHeight: 1.83,
    shaftRadius: 0.55,
    color: '#b8b2a6',
    label: 'Aisle pillar',
  },
}

export type LayoutParams = {
  naveSpan: number
  naveLength: number
  exedraArcRadius: number
  aisleOffset: number
}

export const DEFAULT_LAYOUT_PARAMS: LayoutParams = {
  naveSpan: NAVE_SPAN_M,
  naveLength: NAVE_LENGTH_M,
  exedraArcRadius: EXEDRA_ARC_RADIUS_M,
  aisleOffset: AISLE_OFFSET_M,
}
