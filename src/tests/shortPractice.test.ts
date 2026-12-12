import { describe, expect, it } from 'vitest'
import { createDefaultSaveData } from '../storage/saveData'
import { createFactProgress, factsWithResults } from '../game-engine/mastery/mastery'
import { learningRecap, recentWins } from '../game-engine/learning/learningRecap'
import { shortPracticeQueue, createPlanetReviewQuestion } from '../game-engine/review/planetReview'
import { parseFactId } from '../game-engine/questions/factIds'
import { planetOperations } from '../game-engine/learning/planetLearning'
import { planets } from '../data/planets'
import type { AnswerResult } from '../types/game'

const now = new Date(2026, 11, 12, 12)
const date = (day: number) => new Date(2026, 11, day, 9).toISOString()
const result = (correct: boolean, day: number): AnswerResult => ({
  questionId: '3x4', prompt: '3 × 4', expectedAnswer: 12, givenAnswer: correct ? 12 : 13,
  correct, responseTimeMs: 3000, answeredAt: date(day),
})

describe('short practice', () => {
  it('mixes a due fact, a weak fact and a strong fact only in the selected planet', () => {
    const facts = factsWithResults({}, [result(false, 10)])
    facts['5x4'] = {
      ...createFactProgress(5, 4), lastAnsweredAt: date(7), correctCount: 2, nextReviewAt: date(9),
    }
    facts['4x2'] = {
      ...createFactProgress(4, 2), lastAnsweredAt: date(5), correctCount: 5, masteryLevel: 4,
    }
    const id = 'add:add-within-9:3+4'
    facts[id] = {
      ...createFactProgress(3, 4, { id, operation: 'addition', areaId: 'add-within-9' }),
      incorrectCount: 4, lastAnsweredAt: date(2),
    }
    expect(shortPracticeQueue(facts, 'multiply', now).map(fact => fact.id)).toEqual(['5x4','3x4','4x2'])
    expect(shortPracticeQueue(facts, 'add', now)).toEqual([facts[id]])
  })

  it.each(planets)('creates three questions on $id even with no practice history', ({ id }) => {
    for (const index of [0, 1, 2]) {
      const question = createPlanetReviewQuestion({
        planet: id, facts: {}, queue: [], index, schoolMode2Enabled: true,
        recentIncorrectCount: index, repeatQueue: false,
      })
      expect(parseFactId(question.id)?.operation).toBe(planetOperations[id])
      expect(question.choices).toHaveLength(4)
    }
  })
})

describe('learning recap', () => {
  it('shows a win only when the most recent attempt was correct after an error', () => {
    const facts = factsWithResults({}, [result(false, 10), result(true, 11)])
    expect(recentWins(facts, 'multiplication')).toEqual([facts['3x4']])
    expect(recentWins(facts, 'addition')).toEqual([])
    expect(recentWins(factsWithResults(facts, [result(false, 12)]), 'multiplication')).toEqual([])
  })

  it('counts activity by local calendar day, without older, future or empty sessions', () => {
    const { progress } = createDefaultSaveData()
    expect(learningRecap(progress, now)).toMatchObject({ total: 0, example: null })
    progress.history = [5, 6, 6, 7, 12, 13].map((day, index) => ({
      id: String(index), playedAt: date(day), correctCount: day === 7 ? 0 : 2,
      totalQuestions: day === 7 ? 0 : 3, score: 0, mode: 'review', averageResponseTimeMs: 0,
    }))
    progress.facts = factsWithResults({}, [result(true, 11)])
    const recap = learningRecap(progress, now)
    expect(recap).toMatchObject({ practicedDays: 2, total: 9, correct: 6, example: { label: '3 × 4' } })
    expect(recap.days.map(day => day.total)).toEqual([6, 0, 0, 0, 0, 0, 3])
  })
})
