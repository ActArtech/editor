import type { NodeDefinition } from '@pascal-app/core'
import { buildArchFloorplan } from './floorplan'
import { buildArchGeometry } from './geometry'
import { HsArchNode } from './schema'

type HsArchDefinition = NodeDefinition<typeof HsArchNode> & Record<string, unknown>

const hsArchFloorPlacement = {
  footprint: (node: unknown) => {
    const arch = node as HsArchNode
    return {
      dimensions: [arch.span, arch.rise, arch.depth] as [number, number, number],
      rotation: arch.rotation,
    }
  },
  collides: false,
}

/** Geometry-only arch — framework GeometrySystem + parametric renderer own the mount. */
export const hsArchDefinition: HsArchDefinition = {
  kind: 'hagia-sophia:arch',
  schemaVersion: 1,
  schema: HsArchNode,
  category: 'structure',

  defaults: () => ({
    object: 'node',
    parentId: null,
    visible: true,
    metadata: {},
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    span: 7.62,
    rise: 3.81,
    depth: 1.2,
    profileType: 'round',
    thickness: 0.6,
  }),

  capabilities: {
    movable: { axes: ['x', 'z'], gridSnap: true },
    rotatable: { axes: ['y'] },
    selectable: { hitVolume: 'bbox' },
    duplicable: true,
    deletable: true,
    snappable: {},
    floorPlaced: hsArchFloorPlacement,
  },

  geometry: (node) => buildArchGeometry(node),
  geometryKey: (n) =>
    `${n.span}|${n.rise}|${n.depth}|${n.profileType}|${n.thickness}`,
  floorplan: buildArchFloorplan,

  presentation: {
    label: 'HS Arch',
    description:
      'Parametric masonry arch — round, segmental, or pointed profile extruded to depth.',
    icon: { kind: 'iconify', name: 'lucide:archway' },
    paletteSection: 'structure',
  },

  mcp: {
    description:
      'Parametric arch block: span, rise, depth, profileType (round|segmental|pointed), thickness. Origin at springing midpoint.',
  },
}
