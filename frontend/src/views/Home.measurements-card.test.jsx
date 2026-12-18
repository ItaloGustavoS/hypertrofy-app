// @vitest-environment happy-dom
// Body measurements on Home (tatito786891 on Discord): the measurements you track with their
// last reading and a small line, and nothing at all while none is logged.
import React, { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRoot } from 'react-dom/client'
import { DEF, useStore } from '../store/useStore.js'
import { homeMeasurements } from '../components/MeasurementsCard.jsx'
import Home from './Home.jsx'

vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn() }))
vi.mock('../sheets.jsx', () => ({
  starterPlanSheet: vi.fn(), bwSheet: vi.fn(), goalSheet: vi.fn(), dayOverrideSheet: vi.fn(),
  calendarSheet: vi.fn(), startFlow: vi.fn(), bwDeltaColor: () => '',
}))

const clone = v => JSON.parse(JSON.stringify(v))
const READINGS = [
  { d: '2026-10-01', t: 1, waist: 84, chest: 100, other: [] },
  { d: '2026-11-01', t: 2, waist: 82.5, other: [] },
  { d: '2026-11-20', t: 3, other: [{ id: 'c1', value: 7, unit: 'none' }] },
]

let host, root
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
})
afterEach(() => { act(() => root.unmount()); host.remove() })

const mountWith = extra => {
  useStore.setState({
    S: { ...clone(DEF), routines: [], workouts: [], bodyweight: [], dayPlan: {}, week: {}, active: null, measurements: [], ...extra },
    user: null,
  })
  act(() => root.render(<Home />))
}
const card = () => host.querySelector('.measure-home')

describe('Home body measurements card', () => {
  it('draws nothing while no measurement is logged', () => {
    mountWith({})
    expect(card()).toBeNull()
  })

  it('shows the tracked measurements with their last reading and a line where there are two', () => {
    mountWith({ measurements: clone(READINGS), unit: 'cm' })
    expect(card()).toBeTruthy()
    const waist = card().querySelector('[data-measure="waist"]')
    expect(waist.textContent).toContain('Waist')
    expect(waist.textContent).toContain('82.5')
    expect(waist.textContent).toContain('cm')
    expect(waist.querySelector('svg')).toBeTruthy()
    // one reading: the value, no line
    const chest = card().querySelector('[data-measure="chest"]')
    expect(chest.textContent).toContain('100')
    expect(chest.querySelector('svg')).toBeNull()
  })

  it('takes only the chosen measurements, at most four, custom ones included', () => {
    const S = {
      ...clone(DEF), measurements: clone(READINGS), unit: 'cm',
      measurementEnabled: ['waist', 'chest', 'neck'],
      customMeasurements: [{ id: 'c1', name: 'Mood', unit: 'none', enabled: true }],
    }
    const tiles = homeMeasurements(S)
    expect(tiles.map(x => x.key)).toEqual(['chest', 'waist', 'other:c1'])
    expect(tiles.find(x => x.key === 'other:c1')).toMatchObject({ label: 'Mood', unit: '', text: '7' })
    expect(homeMeasurements({ ...S, measurementEnabled: ['chest'], customMeasurements: [] }).map(x => x.key)).toEqual(['chest'])
    const many = { ...clone(DEF), measurements: [{ d: '2026-11-01', t: 1, neck: 40, shoulders: 120, chest: 100, waist: 80, hips: 95, other: [] }] }
    expect(homeMeasurements(many)).toHaveLength(4)
  })

  it('is hidden on Home when switched off', () => {
    mountWith({ measurements: clone(READINGS), showMeasureCard: false })
    expect(card()).toBeNull()
  })
})
