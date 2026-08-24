import {
  AISLE_COLUMN_COUNT_PER_ROW,
  ARCADE_COLUMNS_PER_ROW,
  DEFAULT_LAYOUT_PARAMS,
  type HsColumnVariant,
  type LayoutParams,
} from './constants'

export type LayoutColumn = {
  key: string
  variant: HsColumnVariant
  x: number
  z: number
}

/** Documentary ground-floor support count (RESEARCH §1). */
export const LAYOUT_TOTAL_COLUMNS = 40

function pad2(n: number): string {
  return n.toString().padStart(2, '0')
}

/**
 * Pure ground-floor layout solver.
 * Origin at building center; nave LENGTH along Z (+Z = apse); SPAN along X.
 */
export function solveGroundFloorLayout(params?: Partial<LayoutParams>): LayoutColumn[] {
  const p: LayoutParams = { ...DEFAULT_LAYOUT_PARAMS, ...params }
  const arcadeX = p.naveSpan / 2
  const outerX = arcadeX + p.aisleOffset
  const halfLength = p.naveLength / 2
  const baySpacing = p.naveLength / 5
  const aisleSpacing = p.naveLength / AISLE_COLUMN_COUNT_PER_ROW
  const columns: LayoutColumn[] = []

  // Nave arcade: 4 per side → keys nave_verde_n01..n08 (−X then +X)
  let n = 1
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < ARCADE_COLUMNS_PER_ROW; i++) {
      columns.push({
        key: `nave_verde_n${pad2(n)}`,
        variant: 'nave_verde',
        x: side * arcadeX,
        z: (i - 1.5) * baySpacing,
      })
      n++
    }
  }

  // Exedra porphyry: 4 per flank on 90° arc in the +Z half
  const zArcCenter = halfLength - p.exedraArcRadius
  const r = p.exedraArcRadius
  let e = 1
  // −X flank: sweep π/2 → π (arcade +Z toward outer −X)
  for (let i = 0; i < 4; i++) {
    const theta = Math.PI / 2 + ((i + 0.5) * Math.PI) / 2 / 4
    columns.push({
      key: `porphyry_exedra_e${pad2(e)}`,
      variant: 'porphyry_exedra',
      x: -arcadeX + r * Math.cos(theta),
      z: zArcCenter + r * Math.sin(theta),
    })
    e++
  }
  // +X flank: sweep π/2 → 0 (arcade +Z toward outer +X)
  for (let i = 0; i < 4; i++) {
    const theta = Math.PI / 2 - ((i + 0.5) * Math.PI) / 2 / 4
    columns.push({
      key: `porphyry_exedra_e${pad2(e)}`,
      variant: 'porphyry_exedra',
      x: arcadeX + r * Math.cos(theta),
      z: zArcCenter + r * Math.sin(theta),
    })
    e++
  }

  // Aisle verde: 8 per outer row
  let a = 1
  for (const side of [-1, 1] as const) {
    for (let j = 0; j < AISLE_COLUMN_COUNT_PER_ROW; j++) {
      columns.push({
        key: `aisle_verde_a${pad2(a)}`,
        variant: 'aisle_verde',
        x: side * outerX,
        z: (j - 3.5) * aisleSpacing,
      })
      a++
    }
  }

  // Aisle pillars at arcade/outer × ±half-length corners
  const pillarPositions: Array<{ x: number; z: number }> = [
    { x: -arcadeX, z: -halfLength },
    { x: arcadeX, z: -halfLength },
    { x: -outerX, z: -halfLength },
    { x: outerX, z: -halfLength },
    { x: -arcadeX, z: halfLength },
    { x: arcadeX, z: halfLength },
    { x: -outerX, z: halfLength },
    { x: outerX, z: halfLength },
  ]
  for (let i = 0; i < pillarPositions.length; i++) {
    const pos = pillarPositions[i]!
    columns.push({
      key: `aisle_pillar_p${pad2(i + 1)}`,
      variant: 'aisle_pillar',
      x: pos.x,
      z: pos.z,
    })
  }

  columns.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
  return columns
}
