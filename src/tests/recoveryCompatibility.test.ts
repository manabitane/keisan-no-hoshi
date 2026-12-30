import { describe, expect, it } from 'vitest'
import { createFactProgress, updateFactProgress } from '../game-engine/mastery/mastery'
import { isMonsterOvercome } from '../game-engine/review/weakFacts'
import { createLocalStorageSaveRepository, STORAGE_KEY } from '../repositories/saveRepository'
import prePatchSave from './fixtures/recovery-v15.json'

describe('recovery across the Phase 22-A2 update', () => {
  it('preserves the complete v15 record saved by 57e2da0, including the equipped companion', () => {
    expect(STORAGE_KEY).toBe('kukucchi-save-v1')
    const storage = window.localStorage
    const previous = storage.getItem(STORAGE_KEY)
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(prePatchSave))
      const repository = createLocalStorageSaveRepository(storage)
      const { data, error } = repository.loadState()
      expect(error).toBeNull()
      expect(data).toEqual(prePatchSave)
      expect(data.progress.facts['1x2'].overcomeAt).toBe('2026-12-19T01:03:00.000Z')
      expect(isMonsterOvercome(data.progress.facts['1x2'])).toBe(true)
      repository.save(data)
      expect(JSON.parse(storage.getItem(STORAGE_KEY)!)).toEqual(prePatchSave)
    } finally {
      if (previous === null) storage.removeItem(STORAGE_KEY)
      else storage.setItem(STORAGE_KEY, previous)
    }
  })

  it('requires three correct answers even after a day has passed and accepts a slow third answer', () => {
    let fact = createFactProgress(6, 7)
    for (const [index, correct] of [false, true, true, true].entries()) {
      const answeredAt = new Date(2026, 11, index < 2 ? 18 : 19, 10, index).toISOString()
      fact = updateFactProgress(fact, {
        questionId: fact.id,
        prompt: '6 × 7',
        expectedAnswer: 42,
        givenAnswer: correct ? 42 : 40,
        correct,
        responseTimeMs: 30000,
        answeredAt,
      })
      expect(fact.overcomeAt).toBe(index === 3 ? answeredAt : null)
      expect(isMonsterOvercome(fact)).toBe(index === 3)
    }
  })
})
