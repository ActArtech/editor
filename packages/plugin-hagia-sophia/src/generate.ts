import { COLUMN_SPECS, type HsColumnVariant } from './math/constants'
import { solveGroundFloorLayout } from './math/layout'
import { HsColumnNode } from './schema'

export type GeneratorParams = {
  /** Multiplies all linear dimensions (shaft, capital, radius, positions). */
  bftScale?: number
  /** When a variant is false, omit it from the output. Missing keys default true. */
  includeVariants?: Partial<Record<HsColumnVariant, boolean>>
  /** Override default flute count. */
  fluteCount?: number
  /** Override default entasis fraction. */
  entasis?: number
}

/**
 * Deterministic ground-floor column nodes from measured layout + COLUMN_SPECS.
 * Every returned value has passed HsColumnNode.parse.
 */
export function generateGroundFloor(params?: Partial<GeneratorParams>): HsColumnNode[] {
  const scale = params?.bftScale ?? 1
  const fluteCount = params?.fluteCount ?? 0
  const entasis = params?.entasis ?? 0.03
  const include = params?.includeVariants

  const layout = solveGroundFloorLayout()
  const nodes: HsColumnNode[] = []

  for (const col of layout) {
    if (include?.[col.variant] === false) continue
    const spec = COLUMN_SPECS[col.variant]
    const raw = {
      object: 'node' as const,
      id: `hs-column_${col.key}`,
      type: 'hagia-sophia:column' as const,
      name: `${spec.label} (${col.key})`,
      parentId: null,
      visible: true,
      metadata: {},
      position: [col.x * scale, 0, col.z * scale] as [number, number, number],
      rotation: [0, 0, 0] as [number, number, number],
      variant: col.variant,
      shaftHeight: spec.shaftHeight * scale,
      capitalHeight: spec.capitalHeight * scale,
      shaftRadius: spec.shaftRadius * scale,
      flutes: fluteCount,
      entasis,
    }
    nodes.push(HsColumnNode.parse(raw))
  }

  nodes.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  return nodes
}
