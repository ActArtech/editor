import type { NodeDefinition } from '@pascal-app/core'
import { buildDomeFloorplan } from './floorplan'
import { buildDomeGeometry } from './geometry'
import { HsDomeNode } from './schema'

type HsDomeDefinition = NodeDefinition<typeof HsDomeNode> & Record<string, unknown>

const hsDomeFloorPlacement = {
  footprint: (node: unknown) => {
    const dome = node as HsDomeNode
    const height = dome.radius * 2 * dome.riseRatio + dome.drumHeight
    return {
      dimensions: [dome.radius * 2, height, dome.radius * 2] as [number, number, number],
      rotation: dome.rotation,
    }
  },
  collides: false,
}

/** Geometry-only dome — framework GeometrySystem + parametric renderer own the mount. */
export const hsDomeDefinition: HsDomeDefinition = {
  kind: 'hagia-sophia:dome',
  schemaVersion: 1,
  schema: HsDomeNode,
  category: 'structure',

  defaults: () => ({
    object: 'node',
    parentId: null,
    visible: true,
    metadata: {},
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    radius: 15.55,
    riseRatio: 0.55,
    shellThickness: 0.8,
    drumHeight: 5.5,
    drumRadius: 15.55 * 0.92,
    windowCount: 40,
    windowWidth: 0.9,
    windowHeight: 2.4,
    oculusRadius: 0,
    sectorStart: 0,
    sectorAngle: Math.PI * 2,
  }),

  capabilities: {
    movable: { axes: ['x', 'z'], gridSnap: true },
    rotatable: { axes: ['y'] },
    selectable: { hitVolume: 'bbox' },
    duplicable: true,
    deletable: true,
    snappable: {},
    floorPlaced: hsDomeFloorPlacement,
  },

  geometry: (node) => buildDomeGeometry(node),
  geometryKey: (n) =>
    `${n.radius}|${n.riseRatio}|${n.shellThickness}|${n.drumHeight}|${n.drumRadius}|${n.windowCount}|${n.windowWidth}|${n.windowHeight}|${n.oculusRadius}|${n.sectorStart}|${n.sectorAngle}`,
  floorplan: buildDomeFloorplan,

  presentation: {
    label: 'HS Dome',
    description: 'Parametric dome on drum — lathe shell, window recesses, optional oculus.',
    icon: { kind: 'iconify', name: 'lucide:circle-dot' },
    paletteSection: 'structure',
  },

  mcp: {
    description:
      'Parametric dome: radius, riseRatio, drum, windowCount recesses (no CSG), optional oculus, sectorStart/sectorAngle for half-domes. Base at y=0.',
  },
}
