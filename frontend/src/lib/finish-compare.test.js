import { describe, it, expect } from 'vitest'
import { finishCompare, trendOf } from './finish-compare.js'

const set = (w, r, extra = {}) => ({ w, r, done: true, ...extra })
const routine = { id: 'r1', name: 'A', prog: 'linear', ex: [{ id: 'bench', sets: 3, reps: 5, weight: 60, mode: 'reps' }] }
const workout = (id, d, sets, more = {}) => ({ id, d, start: Date.parse(d + 'T10:00:00'), end: Date.parse(d + 'T11:00:00'),
  entries: [{ id: 'bench', rid: 'r1', target: { ...routine.ex[0] }, sets }], ...more })

describe('last time and next time on the finish summary (#324)', () => {
  it('compares by the heaviest set, then by reps', () => {
    expect(trendOf([set(62.5, 5)], [set(60, 6)])).toBe(1)
    expect(trendOf([set(60, 5), set(60, 5)], [set(60, 5), set(60, 6)])).toBe(-1)
    expect(trendOf([set(60, 5)], [set(60, 5)])).toBe(0)
    expect(trendOf([set(60, 5)], null)).toBeNull()
  })
  it('finds the previous session of the exercise and leaves warm-ups out', () => {
    const prev = workout('w1', '2026-10-01', [set(20, 5, { phase: 'warmup' }), set(60, 5), set(60, 5), set(60, 4)])
    const now = workout('w2', '2026-10-03', [set(60, 5), set(60, 5), set(60, 5)])
    const st = { unit: 'kg', routines: [routine], workouts: [prev, now], exWeights: {} }
    const [row] = finishCompare(st, now)
    expect(row.last).toEqual([{ w: 60, r: 5 }, { w: 60, r: 5 }, { w: 60, r: 4 }])
    expect(row.trend).toBe(1)
    expect(row.next).toBeTruthy()
    expect(row.next.w).toBeGreaterThanOrEqual(60)
  })
  it('a first time has no last, and a workout out of progression has no next', () => {
    const now = workout('w1', '2026-10-03', [set(60, 5)], { noProg: true })
    const [row] = finishCompare({ unit: 'kg', routines: [routine], workouts: [now] }, now)
    expect(row.last).toBeNull()
    expect(row.trend).toBeNull()
    expect(row.next).toBeNull()
  })
})

// #1964: a heavier top set and back-offs, on purpose, off the routine's plan.
describe('next time after a session off the plan', () => {
  const hack = { id: 'r1', name: 'A', prog: 'linear', ex: [{ id: 'bench', sets: 3, reps: 10, weight: 120, mode: 'reps' }] }
  const mk = (id, d, sets) => ({ id, d, start: Date.parse(d + 'T10:00:00'), end: Date.parse(d + 'T11:00:00'),
    entries: [{ id: 'bench', rid: 'r1', target: { ...hack.ex[0] }, sets }] })
  it('the same heavy weight for far more reps than you got there is a step up, not same again', () => {
    const prev = mk('w1', '2026-10-01', [set(120, 10), set(120, 10), set(120, 10)])
    const now = mk('w2', '2026-10-03', [set(140, 4), set(150, 3), set(150, 4)])
    const [row] = finishCompare({ unit: 'kg', routines: [hack], workouts: [prev, now], exWeights: {} }, now)
    expect(row.next).toMatchObject({ w: 150, r: 10, kind: 'up' })
  })
  it('a planned weight you fell short on is still the same again', () => {
    const plan = { ...hack, ex: [{ ...hack.ex[0], weight: 150 }] }
    const now = mk('w2', '2026-10-03', [set(150, 8), set(150, 7), set(150, 6)])
    now.entries[0].target = { ...plan.ex[0] }
    const [row] = finishCompare({ unit: 'kg', routines: [plan], workouts: [now], exWeights: {} }, now)
    expect(row.next).toMatchObject({ w: 150, r: 10, kind: 'hold' })
  })
})
