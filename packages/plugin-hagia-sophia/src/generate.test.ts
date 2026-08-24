import { describe, expect, test } from 'bun:test'
import { generateDomeAxis, generateGroundFloor } from './generate'
import { DOME_AXIS_CONSTANTS } from './math/constants'
import { HsColumnNode } from './schema'
import { HsDomeNode } from './kinds/hs-dome/schema'
import { HsPendentiveNode } from './kinds/hs-pendentive/schema'
import { HsPierNode } from './kinds/hs-pier/schema'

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

describe('generateDomeAxis', () => {
  test('default call yields 9 specs (4 piers + 4 pendentives + 1 dome)', () => {
    expect(generateDomeAxis()).toHaveLength(9)
  })

  test('ids are unique and deterministic across calls', () => {
    const a = generateDomeAxis()
    const b = generateDomeAxis()
    const idsA = a.map((n) => n.id)
    const idsB = b.map((n) => n.id)
    expect(new Set(idsA).size).toBe(idsA.length)
    expect(idsA).toEqual(idsB)
    expect(idsA).toEqual([...idsA].sort())
  })

  test('piers sit at ±pierSquare/2 on x and z as hagia-sophia:pier', () => {
    const half = DOME_AXIS_CONSTANTS.PIER_SQUARE / 2
    const piers = generateDomeAxis().filter((n) => n.type === 'hagia-sophia:pier')
    expect(piers).toHaveLength(4)
    expect(piers.map((n) => n.id).sort()).toEqual([
      'hs-pier_ne',
      'hs-pier_nw',
      'hs-pier_se',
      'hs-pier_sw',
    ])
    const positions = piers.map((n) => n.position as [number, number, number])
    const expected = [
      [half, 0, half],
      [-half, 0, half],
      [half, 0, -half],
      [-half, 0, -half],
    ]
    for (const exp of expected) {
      expect(positions.some((p) => p[0] === exp[0] && p[1] === exp[1] && p[2] === exp[2])).toBe(
        true,
      )
    }
    for (const pier of piers) {
      expect(Math.abs((pier.position as number[])[0]!)).toBeCloseTo(15.6, 10)
      expect(Math.abs((pier.position as number[])[2]!)).toBeCloseTo(15.6, 10)
      expect(() => HsPierNode.parse(pier)).not.toThrow()
    }
  })

  test('pendentives cover all four quadrants', () => {
    const pends = generateDomeAxis().filter((n) => n.type === 'hagia-sophia:pendentive')
    expect(pends).toHaveLength(4)
    const quadrants = new Set(pends.map((n) => n.quadrant as string))
    expect(quadrants).toEqual(new Set(['ne', 'nw', 'se', 'sw']))
    for (const p of pends) {
      expect(p.position).toEqual([0, DOME_AXIS_CONSTANTS.SPRINGING_H, 0])
      expect(p.sphereRadius).toBe(DOME_AXIS_CONSTANTS.DOME_RADIUS)
      expect(() => HsPendentiveNode.parse(p)).not.toThrow()
    }
  })

  test('main dome has radius 15.55 and windowCount 40', () => {
    const dome = generateDomeAxis().find((n) => n.type === 'hagia-sophia:dome')
    expect(dome).toBeDefined()
    expect(dome!.id).toBe('hs-dome_main')
    expect(dome!.radius).toBe(15.55)
    expect(dome!.windowCount).toBe(40)
    expect(dome!.position).toEqual([
      0,
      DOME_AXIS_CONSTANTS.SPRINGING_H + DOME_AXIS_CONSTANTS.PENDENTIVE_RISE,
      0,
    ])
    expect(() => HsDomeNode.parse(dome)).not.toThrow()
  })
})
