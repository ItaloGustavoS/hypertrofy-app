import { describe, it, expect } from 'vitest'
import { matchExercise, normalizeStr, byCategory } from './exercises.js'
import { _setLangState } from './i18n-core.js'

describe('normalizeStr', () => {
  it('handles null, undefined and empty strings', () => {
    expect(normalizeStr(null)).toBe('')
    expect(normalizeStr(undefined)).toBe('')
    expect(normalizeStr('')).toBe('')
  })

  it('lowercases text and removes diacritics / accents', () => {
    expect(normalizeStr('Elevação Lateral')).toBe('elevacao lateral')
    expect(normalizeStr('SUPINO INCLINADO COM HALTERES')).toBe('supino inclinado com halteres')
    expect(normalizeStr('Tríceps & Panturrilhas')).toBe('triceps & panturrilhas')
    expect(normalizeStr('Quadríceps / Glúteos')).toBe('quadriceps / gluteos')
  })
})

describe('matchExercise', () => {
  const benchPress = {
    id: '0025',
    n: 'barbell bench press',
    bp: 'chest',
    tg: 'pectorals',
    eq: 'barbell',
    sm: ['triceps', 'deltoids'],
    desc: 'Classic chest exercise using a barbell on a flat bench.'
  }

  const lateralRaise = {
    id: '0283',
    n: 'dumbbell lateral raise',
    bp: 'shoulders',
    tg: 'delts',
    eq: 'dumbbell',
    sm: ['traps'],
    desc: 'Shoulder isolation movement.'
  }

  it('returns true for empty or whitespace-only query', () => {
    expect(matchExercise(benchPress, '')).toBe(true)
    expect(matchExercise(benchPress, '   ')).toBe(true)
    expect(matchExercise(benchPress, null)).toBe(true)
  })

  it('matches exact and partial words in exercise name regardless of case', () => {
    expect(matchExercise(benchPress, 'bench')).toBe(true)
    expect(matchExercise(benchPress, 'BENCH')).toBe(true)
    expect(matchExercise(benchPress, 'barbell')).toBe(true)
    expect(matchExercise(benchPress, 'press')).toBe(true)
    expect(matchExercise(benchPress, 'squat')).toBe(false)
  })

  it('matches multiple tokens in ANY order (not just sequential)', () => {
    // "bench barbell" is reversed order compared to "barbell bench press"
    expect(matchExercise(benchPress, 'bench barbell')).toBe(true)
    expect(matchExercise(benchPress, 'press bench barbell')).toBe(true)
    expect(matchExercise(benchPress, 'barbell press chest')).toBe(true)
    expect(matchExercise(benchPress, 'bench squat')).toBe(false)
  })

  it('matches target muscle, equipment, secondary muscles and description', () => {
    expect(matchExercise(benchPress, 'pectorals')).toBe(true)
    expect(matchExercise(benchPress, 'triceps barbell')).toBe(true)
    expect(matchExercise(benchPress, 'flat bench')).toBe(true)
    expect(matchExercise(lateralRaise, 'dumbbell shoulder')).toBe(true)
  })

  it('matches accent-insensitively', () => {
    const customEx = {
      id: 'custom-1',
      n: 'Elevação de Panturrilha',
      bp: 'lower legs',
      tg: 'calves',
      eq: 'body weight',
      desc: 'Exercício para panturrilhas em pé.'
    }

    expect(matchExercise(customEx, 'elevacao')).toBe(true)
    expect(matchExercise(customEx, 'elevação')).toBe(true)
    expect(matchExercise(customEx, 'panturrilha elevacao')).toBe(true)
    expect(matchExercise(customEx, 'ELEVACAO PE')).toBe(true)
  })

  it('matches translated UI terms when a language is active', () => {
    _setLangState('pt', {
      chest: 'peito',
      barbell: 'barra',
      dumbbell: 'halteres',
      shoulders: 'ombros'
    }, null)

    // "peito" is the translated bp, "barra" is the translated eq
    expect(matchExercise(benchPress, 'peito')).toBe(true)
    expect(matchExercise(benchPress, 'barra')).toBe(true)
    expect(matchExercise(benchPress, 'peito barra bench')).toBe(true)
    expect(matchExercise(lateralRaise, 'halteres ombros')).toBe(true)
  })

  // The pt-BR exercise-name pack (!16) renames the catalogue in the UI. Searching has to reach
  // that name as well as the canonical English one, or the library goes dark for pt-BR profiles
  // the moment they type what they see on screen.
  it('matches the localized exercise name as well as the English one', () => {
    _setLangState('pt-BR', {}, null, { '0025': 'supino reto com barra' })

    expect(matchExercise(benchPress, 'supino')).toBe(true)
    expect(matchExercise(benchPress, 'supino barra')).toBe(true)
    expect(matchExercise(benchPress, 'bench press')).toBe(true)   // English still reaches it
    expect(matchExercise(lateralRaise, 'supino')).toBe(false)     // untranslated entry unaffected
  })

  it('rebuilds the cached haystack when the language changes', () => {
    _setLangState('pt-BR', {}, null, { '0025': 'supino reto com barra' })
    expect(matchExercise(benchPress, 'supino')).toBe(true)

    _setLangState('en', null, null, null)
    expect(matchExercise(benchPress, 'supino')).toBe(false)
    expect(matchExercise(benchPress, 'bench')).toBe(true)
  })
})

// Four sled press names came in from the dataset with the degree sign's UTF-8 bytes read as
// cp1251 ("45в°"): they showed that way everywhere, and a search for 45° missed them.
describe('the exercise dataset', () => {
  it('has no names garbled by a wrong text encoding', async () => {
    const { EXDB } = await import('./exercises-data.js')
    const garbled = EXDB.filter(e => /в°|Ã|Â|â€/.test(e.n)).map(e => e.id + ' ' + e.n)
    expect(garbled).toEqual([])
    expect(EXDB.find(e => e.id === '0739').n).toBe('sled 45° leg press')
  })

  it('finds the sled presses by their angle', async () => {
    const { EXDB } = await import('./exercises-data.js')
    const found = EXDB.filter(e => matchExercise(e, '45° leg press')).map(e => e.id)
    expect(found).toEqual(expect.arrayContaining(['0739', '1464', '0740']))
  })
})

describe('search: the everyday version first', () => {
  it('"leg press" finds the 45° sled leg press before the Smith and one-leg versions', async () => {
    const { EXDB, searchExercises } = await import('./exercises.js')
    expect(searchExercises(EXDB, 'leg press')[0].id).toBe('0739')
    expect(searchExercises(EXDB, 'smith leg press')[0].id).toBe('0760')
  })
})

// The Type chip row's filter (issue #521), shared by the Library and the exercise picker.
describe('byCategory', () => {
  const list = [{ id: 'a', cat: 'stretching' }, { id: 'b', cat: 'strength' }, { id: 'c' }]
  it('offers the types present, in the fixed order, and narrows to the chosen one', () => {
    expect(byCategory(list, '')).toEqual({ opts: ['strength', 'stretching'], on: '', list })
    expect(byCategory(list, 'stretching')).toEqual({ opts: ['strength', 'stretching'], on: 'stretching', list: [list[0]] })
  })
  it('ignores a type the list has none of instead of showing nothing', () => {
    expect(byCategory(list, 'yoga')).toEqual({ opts: ['strength', 'stretching'], on: '', list })
  })
})

// European Portuguese and Swedish names (v1.4.4): what a lifter in Lisbon or Gothenburg types
// finds the exercise on screen, with or without the accents, and the English still works.
describe('search with the pt and sv exercise-name packs', async () => {
  const { EXDB } = await import('./exercises-data.js')
  const { searchExercises } = await import('./exercises.js')
  const pt = (await import('../exercise-names/pt.js')).default
  const sv = (await import('../exercise-names/sv.js')).default
  const ids = (q) => searchExercises(EXDB, q).map(e => e.id)

  it.each([
    ['pt', 'supino com barra', '0025'],
    ['pt', 'peso morto barra', '0032'],
    ['pt', 'gemeos sentado', '0088'],
    ['sv', 'bänkpress skivstång', '0025'],
    ['sv', 'marklyft', '0032'],
    ['sv', 'bankpress', '0025'],
    ['sv', 'sittande vadpress', '0088'],
  ])('%s: "%s" finds the exercise', (lang, query, id) => {
    _setLangState(lang, {}, null, { pt, sv }[lang])
    try {
      expect(ids(query)).toContain(id)
      expect(ids('bench press')).toContain('0025')
    } finally {
      _setLangState('en', null, null, null)
    }
  })
})

// One side at a time (v1.4.7): the catalogue says "single arm" and "one arm" about evenly, and
// "unilateral" is what a physio or a trainer writes. All three are the same question.
describe('search: single, one and unilateral are the same side', async () => {
  const { EXDB, searchExercises } = await import('./exercises.js')
  const { exerciseNameSearchText } = await import('./i18n-core.js')
  const ids = (q) => searchExercises(EXDB, q).map(e => e.id)
  const namesOf = (q) => searchExercises(EXDB, q).map(e => exerciseNameSearchText(e))

  it('finds the one-arm rows from "single arm", and the other way round', () => {
    const one = ids('one arm curl')
    const single = ids('single arm curl')
    expect(one.length).toBeGreaterThan(0)
    expect(single).toEqual(one)
    expect(namesOf('single arm').some(n => /one arm/.test(n))).toBe(true)
    expect(namesOf('one arm').some(n => /single arm/.test(n))).toBe(true)
  })

  it('finds both kinds of one-leg exercise from "unilateral"', () => {
    const both = ids('unilateral leg')
    expect(both.length).toBeGreaterThan(0)
    expect(both).toEqual(expect.arrayContaining(ids('one leg')))
    expect(both).toEqual(expect.arrayContaining(ids('single leg')))
  })

  it('reads the hyphenated spelling the same way', () => {
    expect(ids('single-arm')).toEqual(ids('single arm'))
    expect(ids('one-leg')).toEqual(ids('one leg'))
  })
})

// "one" inside "prone", "peroneal" or the Spanish "elevaciones" is not one arm, and "one" in a
// description ("hold one dumbbell") is not either: the one-side words only count as words.
describe('search: the one-side words are whole words', async () => {
  const { EXDB, searchExercises } = await import('./exercises.js')
  const { exerciseNameSearchText } = await import('./i18n-core.js')
  const ONE_SIDE = /(^|[^\p{L}\p{N}])(single|one|unilateral)/u
  const namesOf = (q) => searchExercises(EXDB, q).map(e => exerciseNameSearchText(e))

  it.each(['unilateral', 'one arm', 'single arm', 'one leg', 'single leg'])(
    'every "%s" result really says it in the name',
    (query) => {
      const names = namesOf(query)
      expect(names.length).toBeGreaterThan(0)
      for (const name of names) expect(ONE_SIDE.test(name.toLowerCase()), name).toBe(true)
    }
  )

  it('does not answer "unilateral" with the prone exercises', () => {
    const prone = EXDB.filter(e => /\bprone\b/.test(exerciseNameSearchText(e).toLowerCase()))
    expect(prone.length).toBeGreaterThan(0)
    const found = new Set(namesOf('unilateral'))
    // A prone exercise that also says "single leg" is one side at a time, and belongs there.
    const onlyProne = prone.filter(e => !ONE_SIDE.test(exerciseNameSearchText(e).toLowerCase()))
    expect(onlyProne.length).toBeGreaterThan(0)
    for (const e of onlyProne) expect(found.has(exerciseNameSearchText(e))).toBe(false)
  })

  it('does not read the Spanish plural ending as "one"', async () => {
    const { _setLangState } = await import('./i18n-core.js')
    const es = (await import('../exercise-names/es.js')).default
    _setLangState('es', {}, null, es)
    try {
      const names = namesOf('unilateral')
      for (const name of names) expect(ONE_SIDE.test(name.toLowerCase()), name).toBe(true)
    } finally {
      _setLangState('en', null, null, null)
    }
  })
})
