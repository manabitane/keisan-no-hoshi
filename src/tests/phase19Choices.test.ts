import { describe, expect, it } from 'vitest'
import { generateAdditionFactQuestion } from '../game-engine/questions/addition'
import { generateSubtractionFactQuestion, hasCascadingBorrow } from '../game-engine/questions/subtraction'
import { generateDivisionFactQuestion } from '../game-engine/questions/division'
import { formatAnswerValue, isCorrectAnswer, isRemainderAnswerValue } from '../game-engine/questions/answer'

describe('choices teach the selected skill', () => {
  it('keeps all four introductory choices within the area even at its boundaries', () => {
    for (const max of [9, 10] as const) {
      for (let a = 1; a <= max; a++) {
        for (let b = 1; b <= max; b++) {
          const questions = [
            ...(a + b <= max ? [generateAdditionFactQuestion(`add-within-${max}`, a, b, () => 0)] : []),
            ...(a > b ? [generateSubtractionFactQuestion(`sub-within-${max}`, a, b, () => 0)] : []),
          ]
          for (const q of questions) {
            expect(new Set(q.choices).size).toBe(4)
            expect(q.choices?.every(v => typeof v === 'number' && v >= 1 && v <= max)).toBe(true)
            expect(q.choices?.filter(v => isCorrectAnswer(q, v))).toHaveLength(1)
          }
        }
      }
    }
  })

  it('requires both quotient and remainder, with four distinct choices even for divisor two', () => {
    for (let b = 2; b <= 9; b++) {
      for (let r = 1; r < b; r++) {
        const q = generateDivisionFactQuestion('divide-with-remainder', b + r, b, () => 0)
        expect(new Set(q.choices?.map(formatAnswerValue)).size).toBe(4)
        expect(q.choices?.filter(v => isCorrectAnswer(q, v))).toHaveLength(1)
        expect(q.choices?.some(v => isRemainderAnswerValue(v) && v.quotient === 1 && v.remainder !== r)).toBe(true)
      }
    }
    expect(generateDivisionFactQuestion('divide-no-remainder', 1, 1, () => 0).choices).toHaveLength(4)
  })

  it('detects a borrow across a zero even when the subtrahend also has zero tens', () => {
    expect(hasCascadingBorrow(302, 105)).toBe(true)
    expect(hasCascadingBorrow(302, 115)).toBe(true)
    expect(hasCascadingBorrow(312, 105)).toBe(false)
  })
})
