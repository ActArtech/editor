import { describe, expect, test } from 'bun:test'
import { generateGroundFloor } from './generate'
import { HsColumnNode } from './schema'

describe('generateGroundFloor', () => {
  test('default call yields 40 specs', () => {
    expect(generateGroundFloor()).toHaveLength(40)
  })

  test('every spec validates via HsColumnNode.parse', () => {
    for (const spec of generateGroundFloor()) {
      expect(() => HsColumnNode.parse(spec)).not.toThrow()
    }
  })

  test('ids are unique and deterministic across calls', () => {
    const a = generateGroundFloor()
    const b = generateGroundFloor()
    const idsA = a.map((n) => n.id)
    const idsB = b.map((n) => n.id)
    expect(new Set(idsA).size).toBe(idsA.length)
    expect(idsA).toEqual(idsB)
  })

  test('bftScale 0.5 halves shaftHeight', () => {
    const full = generateGroundFloor()
    const half = generateGroundFloor({ bftScale: 0.5 })
    expect(half).toHaveLength(full.length)
    for (let i = 0; i < full.length; i++) {
      expect(half[i]!.shaftHeight).toBeCloseTo(full[i]!.shaftHeight * 0.5, 12)
    }
  })

  test('includeVariants {aisle_pillar:false} yields 32', () => {
    const nodes = generateGroundFloor({ includeVariants: { aisle_pillar: false } })
    expect(nodes).toHaveLength(32)
    expect(nodes.every((n) => n.variant !== 'aisle_pillar')).toBe(true)
  })
})
