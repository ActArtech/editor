import { createBoxBlockTopology } from '@pascal-app/core'
import {
  COLUMN_SPECS,
  DOME_AXIS_CONSTANTS,
  type HsColumnVariant,
} from './math/constants'
import { solveGroundFloorLayout } from './math/layout'
import { HsColumnNode } from './schema'
import type { HsPendentiveQuadrant } from './kinds/hs-pendentive/schema'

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

export type DomeAxisParams = {
  /** Side of the central pier square (m). Default DOME_AXIS_CONSTANTS.PIER_SQUARE. */
  pierSquare?: number
  /** Great-pier height to arch springing (m). Default SPRINGING_H. */
  springingHeight?: number
  /** Main dome radius (m). Default DOME_RADIUS. */
  domeRadius?: number
}

/** Heterogeneous plain node specs for the dome-axis assembly (not Zod-parsed). */
export type DomeAxisNodeSpec = {
  object: 'node'
  id: string
  type: string
  name?: string
  parentId: null
  visible: true
  metadata: Record<string, never>
  position: [number, number, number]
  [key: string]: unknown
}

const PIER_QUADRANTS = [
  { key: 'ne', sx: 1, sz: 1 },
  { key: 'nw', sx: -1, sz: 1 },
  { key: 'se', sx: 1, sz: -1 },
  { key: 'sw', sx: -1, sz: -1 },
] as const

const PENDENTIVE_QUADRANTS: readonly HsPendentiveQuadrant[] = ['ne', 'nw', 'se', 'sw']

/**
 * Deterministic dome-axis assembly: 4 great-pier placeholder blocks, 4 pendentives,
 * 1 main dome. Plain objects sorted by id — ready for apply_patch (not Zod-parsed).
 *
 * Pier ids use `block_hs-pier_*` so BlockNode objectId('block') validation passes.
 */
export function generateDomeAxis(params?: DomeAxisParams): DomeAxisNodeSpec[] {
  const pierSquare = params?.pierSquare ?? DOME_AXIS_CONSTANTS.PIER_SQUARE
  const springingHeight = params?.springingHeight ?? DOME_AXIS_CONSTANTS.SPRINGING_H
  const domeRadius = params?.domeRadius ?? DOME_AXIS_CONSTANTS.DOME_RADIUS
  const half = pierSquare / 2
  const footprint = DOME_AXIS_CONSTANTS.PIER_FOOTPRINT
  const domeY = springingHeight + DOME_AXIS_CONSTANTS.PENDENTIVE_RISE

  const nodes: DomeAxisNodeSpec[] = []

  for (const q of PIER_QUADRANTS) {
    nodes.push({
      object: 'node',
      id: `block_hs-pier_${q.key}`,
      type: 'block',
      name: `Great pier (${q.key.toUpperCase()})`,
      parentId: null,
      visible: true,
      metadata: {},
      position: [q.sx * half, 0, q.sz * half],
      rotation: 0,
      children: [],
      topology: createBoxBlockTopology(footprint, springingHeight, footprint),
      slots: {},
      slotNames: { body: 'Body' },
    })
  }

  for (const quadrant of PENDENTIVE_QUADRANTS) {
    nodes.push({
      object: 'node',
      id: `hs-pendentive_${quadrant}`,
      type: 'hagia-sophia:pendentive',
      name: `Pendentive (${quadrant.toUpperCase()})`,
      parentId: null,
      visible: true,
      metadata: {},
      position: [0, springingHeight, 0],
      rotation: [0, 0, 0],
      sphereRadius: domeRadius,
      quadrant,
    })
  }

  nodes.push({
    object: 'node',
    id: 'hs-dome_main',
    type: 'hagia-sophia:dome',
    name: 'Main dome',
    parentId: null,
    visible: true,
    metadata: {},
    position: [0, domeY, 0],
    rotation: [0, 0, 0],
    radius: domeRadius,
    windowCount: 40,
    drumHeight: 5.5,
  })

  nodes.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  return nodes
}
