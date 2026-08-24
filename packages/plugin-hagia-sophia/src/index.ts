import type { AnyNodeDefinition, Plugin } from '@pascal-app/core'
import { hsColumnDefinition } from './definition'

/**
 * Hagia Sophia ground-floor plugin — geometry-only column kind plus pure
 * generate/refine helpers for deterministic colonnade placement.
 */
export const hagiaSophiaPlugin: Plugin = {
  id: 'pascal:hagia-sophia',
  apiVersion: 1,
  nodes: [hsColumnDefinition as unknown as AnyNodeDefinition],
}

export { hsColumnDefinition } from './definition'
export { generateGroundFloor } from './generate'
export type { GeneratorParams } from './generate'
export { applyRefine, planRefine } from './refine'
export type { RefineStore, SceneOps } from './refine'
export { HsColumnNode, HsColumnVariantSchema } from './schema'
