import type { NodeDefinition } from '@pascal-app/core'
import { DEFAULT_PIER_FOOTPRINT, PIER_HEIGHT } from '../../math/constants'
import { buildPierFloorplan } from './floorplan'
import { buildPierGeometry, footprintBounds } from './geometry'
import { HsPierNode } from './schema'

type HsPierDefinition = NodeDefinition<typeof HsPierNode> & Record<string, unknown>

const defaultFootprint = DEFAULT_PIER_FOOTPRINT.map(
  ([x, z]) => [x, z] as [number, number],
)

const hsPierFloorPlacement = {
  footprint: (node: unknown) => {
    const pier = node as HsPierNode
    const b = footprintBounds(pier.footprint)
    const w = b.width + pier.impostSize
    const d = b.depth + pier.impostSize
    const h = pier.height + pier.impostThickness
    return {
      dimensions: [w, h, d] as [number, number, number],
      rotation: pier.rotation,
    }
  },
  collides: false,
}

/** Geometry-only great pier — ashlar shaft + impost cap. */
export const hsPierDefinition: HsPierDefinition = {
  kind: 'hagia-sophia:pier',
  schemaVersion: 1,
  schema: HsPierNode,
  category: 'structure',

  defaults: () => ({
    object: 'node',
    parentId: null,
    visible: true,
    metadata: {},
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    footprint: defaultFootprint.map(([x, z]) => [x, z] as [number, number]),
    height: PIER_HEIGHT,
    impostSize: 1.2,
    impostThickness: 1.0,
    batter: 0,
  }),

  capabilities: {
    movable: { axes: ['x', 'z'], gridSnap: true },
    rotatable: { axes: ['y'] },
    selectable: { hitVolume: 'bbox' },
    duplicable: true,
    deletable: true,
    snappable: {},
    floorPlaced: hsPierFloorPlacement,
  },

  geometry: (node) => buildPierGeometry(node),
  geometryKey: (n) =>
    `${n.height}|${n.impostSize}|${n.impostThickness}|${n.batter}|${n.footprint.map((p) => p.join(',')).join(';')}`,
  floorplan: buildPierFloorplan,

  presentation: {
    label: 'Great Pier',
    description:
      'Parametric great pier — extruded irregular footprint shaft with impost cap slab.',
    icon: { kind: 'iconify', name: 'lucide:box' },
    paletteSection: 'structure',
  },

  mcp: {
    description:
      'Great pier: footprint polygon, height to springing, impostSize/impostThickness cap. Base at y=0.',
  },
}
