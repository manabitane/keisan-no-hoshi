import { describe, expect, it } from 'vitest'
import { planets } from '../data/planets'
import { findCourse, growthAreas, shipGrowth, shipTools, weeklyProgress } from '../game-engine/learning/growth'
import { learningRecap } from '../game-engine/learning/learningRecap'
import { createFactProgress } from '../game-engine/mastery/mastery'
import { buildSessionSummary } from '../game-engine/rewards/rewards'
import { applySessionResult } from '../services/resultService'
import { createDefaultSaveData, createPlayerFromOnboarding, parseSaveData } from '../storage/saveData'
import type { GameHistoryEntry } from '../types/save'

function entry(date: Date, count = 3, planet: GameHistoryEntry['planet'] = 'multiply'): GameHistoryEntry {
  return {
    id: date.toISOString(), playedAt: date.toISOString(), mode: 'learn', planet,
    correctCount: 0, totalQuestions: count, averageResponseTimeMs: 3000, score: 0,
  }
}

describe('weekly missions', () => {
  it('counts completed practice, including errors, from local Monday until now only', () => {
    const sunday = new Date(2026, 11, 13, 18)
    const past = entry(new Date(2026, 11, 6, 23, 59), 15)
    const first = entry(new Date(2026, 11, 7, 0, 0), 3)
    const future = entry(new Date(2026, 11, 13, 20), 15)
    const week = weeklyProgress([past, first, future, entry(sunday, 0)], sunday)
    expect(week.week).toBe('2026-12-07')
    expect(week.completed).toBe(1)
    expect(weeklyProgress([first, entry(sunday, 12)], sunday).completed).toBe(3)
    expect(weeklyProgress([first, entry(sunday, 12)], new Date(2026, 11, 14)).completed).toBe(0)
  })

  it('handles year changes without assuming a UTC week', () => {
    const now = new Date(2027, 0, 1, 0, 30)
    expect(weeklyProgress([entry(new Date(2026, 11, 31, 23, 59))], now))
      .toMatchObject({ week: '2026-12-28', completed: 1 })
  })
})

describe('star chart and ship upgrades', () => {
  it('provides a practice route for every area of every planet', () => {
    for (const planet of planets) {
      const nodes = growthAreas({}, planet.id)
      expect(nodes).toHaveLength(planet.id === 'multiply' ? 9 : planet.areas.length)
      for (const node of nodes) {
        expect(node.href).toBe(`/learn?planet=${planet.id}&${planet.id === 'multiply' ? 'stage' : 'area'}=${node.id}`)
        expect(node.attempts).toBe(0)
      }
      expect(findCourse(nodes, shipTools[1])).toBeUndefined()
      expect(findCourse(nodes, shipTools[2])).toBeUndefined()
    }
  })

  it('separates attempted, solved and strong facts and finds a specific course', () => {
    const id = 'add:add-within-9:1+3'
    const facts = {
      '1x3': { ...createFactProgress(1, 3), correctCount: 8, masteryLevel: 4 as const },
      '2x3': { ...createFactProgress(2, 3), incorrectCount: 3 },
      [id]: { ...createFactProgress(1, 3, { id, operation: 'addition' }), correctCount: 2 },
    }
    const nodes = growthAreas(facts, 'multiply')
    expect(nodes[0]).toMatchObject({ attempts: 8, solved: 1, strong: 1 })
    expect(nodes[1]).toMatchObject({ attempts: 3, solved: 0, strong: 0 })
    expect(shipTools.map(tool => findCourse(nodes, tool)?.id)).toEqual(['3', '2', '1'])
    expect(growthAreas(facts, 'add')[0]).toMatchObject({ attempts: 2, solved: 1 })
    expect(shipGrowth(facts)).toMatchObject({ correct: 10, stage: 1 })
    facts['2x3'].overcomeAt = new Date().toISOString()
    expect(findCourse(growthAreas(facts, 'multiply'), shipTools[1])).toBeUndefined()
  })

  it.each([[0,0],[9,0],[10,1],[29,1],[30,2],[99,2],[100,3]])('maps %i correct answers to stage %i', (correctCount, stage) => {
    expect(shipGrowth({ '3x4': { ...createFactProgress(3, 4), correctCount } }).stage).toBe(stage)
  })

  it('celebrates a crossing only once, preserves the budget and derives it again from a v15 backup', () => {
    const save = createPlayerFromOnboarding({ nickname: 'そら', icon: 'たまご', learningLevel: 'first', soundEnabled: false })
    save.progress.facts['2x3'] = { ...createFactProgress(2, 3), correctCount: 7 }
    const time = new Date(2026, 11, 13, 12).toISOString()
    const summary = buildSessionSummary({
      id: 'one', mode: 'review', finishedAt: time, score: 100, maxCombo: 3,
      results: Array.from({ length: 3 }, () => ({
        questionId: '2x3', prompt: '2 × 3', expectedAnswer: 6, givenAnswer: 6,
        correct: true, responseTimeMs: 2500, answeredAt: time,
      })),
    })
    const first = applySessionResult(save, summary, { rewardBudgetPaused: true })
    expect(first.summary.details).toMatchObject({ upgrades: ['つばさ'], weekWins: ['3もん とこう'] })
    expect(first.save.player?.coins).toBe(save.player?.coins)
    expect(first.save.player?.exp).toBe(save.player?.exp)
    const restored = parseSaveData(JSON.stringify(first.save))
    expect(restored.version).toBe(15)
    expect(shipGrowth(restored.progress.facts).stage).toBe(1)
    const next = applySessionResult(restored, { ...summary, id: 'two' })
    expect(next.summary.details).toMatchObject({ upgrades: [], weekWins: ['2かい あそぼう'] })
  })
})

describe('monthly family reports', () => {
  it('separates calendar months, excludes future history, and keeps unknown records separate', () => {
    const { progress } = createDefaultSaveData()
    const now = new Date(2024, 2, 1, 8)
    progress.history = [entry(new Date(2024, 1, 29, 23, 59)), entry(now, 4, 'legacy'),
      entry(now, 2, 'add'), entry(new Date(2024, 2, 1, 9), 10)]
    const previous = learningRecap(progress, now, 'previous')
    expect(previous.days).toHaveLength(29)
    expect(previous.total).toBe(3)
    const current = learningRecap(progress, now, 'month')
    expect(current.total).toBe(6)
    expect(current.days).toHaveLength(1)
    expect(current.breakdown.map(row => row.total)).toEqual([4, 2])
    expect(current.suggestion).toBeNull()
  })

  it('flags incomplete periods and links to the relevant planet without embedding the expression', () => {
    const { progress } = createDefaultSaveData()
    const now = new Date(2026, 11, 12)
    progress.history = Array.from({ length: 50 }, () => entry(now))
    progress.facts['3x5'] = { ...createFactProgress(3, 5), lastAnsweredAt: now.toISOString(), incorrectCount: 1 }
    expect(learningRecap(progress, now, 'month')).toMatchObject({
      partial: true, suggestion: { review: true, label: '3 × 5', href: '/review?planet=multiply' },
    })
    expect(learningRecap(progress, now, 'previous').suggestion).toBeNull()
  })
})
