import { describe, expect, test } from 'bun:test'
import { NAVE_LENGTH_M } from './constants'
import { LAYOUT_TOTAL_COLUMNS, solveGroundFloorLayout } from './layout'

describe('solveGroundFloorLayout', () => {
  test('yields exactly 40 columns', () => {
    expect(solveGroundFloorLayout()).toHaveLength(LAYOUT_TOTAL_COLUMNS)
  })

  test('per-variant counts match documentary schedule', () => {
    const cols = solveGroundFloorLayout()
    const count = (v: string) => cols.filter((c) => c.variant === v).length
    expect(count('nave_verde')).toBe(8)
    expect(count('porphyry_exedra')).toBe(8)
    expect(count('aisle_verde')).toBe(16)
    expect(count('aisle_pillar')).toBe(8)
  })

  test('arcade rows are mirrored about X=0 at matching Z', () => {
    const arcade = solveGroundFloorLayout().filter((c) => c.variant === 'nave_verde')
    const neg = arcade.filter((c) => c.x < 0).sort((a, b) => a.z - b.z)
    const pos = arcade.filter((c) => c.x > 0).sort((a, b) => a.z - b.z)
    expect(neg).toHaveLength(4)
    expect(pos).toHaveLength(4)
    for (let i = 0; i < 4; i++) {
      expect(neg[i]!.x).toBeCloseTo(-pos[i]!.x, 12)
      expect(neg[i]!.z).toBeCloseTo(pos[i]!.z, 12)
    }
  })

  test('arcade spacing is exactly NAVE_LENGTH/5', () => {
    const bay = NAVE_LENGTH_M / 5
    const arcade = solveGroundFloorLayout()
      .filter((c) => c.variant === 'nave_verde' && c.x < 0)
      .sort((a, b) => a.z - b.z)
    for (let i = 1; i < arcade.length; i++) {
      expect(Math.abs(arcade[i]!.z - arcade[i - 1]!.z - bay)).toBeLessThan(1e-9)
    }
  })

  test('two calls are deep-equal (deterministic)', () => {
    expect(solveGroundFloorLayout()).toEqual(solveGroundFloorLayout())
  })

  test('all keys are unique', () => {
    const keys = solveGroundFloorLayout().map((c) => c.key)
    expect(new Set(keys).size).toBe(keys.length)
  })

  test('all z within ±NAVE_LENGTH/2', () => {
    const half = NAVE_LENGTH_M / 2
    for (const c of solveGroundFloorLayout()) {
      expect(c.z).toBeGreaterThanOrEqual(-half - 1e-12)
      expect(c.z).toBeLessThanOrEqual(half + 1e-12)
    }
  })
})
