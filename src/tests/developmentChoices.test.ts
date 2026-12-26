import { expect, it } from 'vitest'
import { generateDevelopmentQuestion, generateSquareQuestion } from '../game-engine/questions/questionGenerator'
import type { Question } from '../types/game'

const kinds = [
  'two-digit-times-one-digit', 'two-digit-times-two-digit', 'divisors',
  'multiples', 'prime', 'gcd', 'lcm', 'forward', 'inverse',
] as const
type Kind = typeof kinds[number]

function sample(kind: Kind, random: () => number) {
  // Only force the category. Square questions choose the operand before the direction.
  const prefix = kind === 'forward' || kind === 'inverse'
    ? [random(), kind === 'forward' ? 0.8 : 0.2]
    : [(kinds.indexOf(kind) + 0.5) / 7]
  const rng = () => prefix.shift() ?? random()
  return kind === 'forward' || kind === 'inverse'
    ? generateSquareQuestion(rng) : generateDevelopmentQuestion(rng)
}

function isPrime(n: number) {
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false
  return n >= 2
}

function passes(kind: Kind, q: Question) {
  const values = (q.choices ?? []).filter((x): x is number => typeof x === 'number')
  if (values.length !== 4 || new Set(values).size !== 4 || !values.every(Number.isInteger)) return false
  const [a, b] = q.prompt.match(/\d+/g)?.map(Number) ?? []
  if ((kind === 'gcd' || kind === 'lcm') && a === b) return false
  if (kind === 'prime' && values.some((n) => n < 2)) return false
  const valid = values.filter((n) => {
    switch (kind) {
      case 'divisors': return a % n === 0
      case 'multiples': return n % a === 0
      case 'prime': return isPrime(n)
      case 'gcd': {
        let d = Math.min(a, b)
        while (d > 1 && (a % d || b % d)) d--
        return n === d
      }
      case 'lcm': {
        let m = a
        while (m < a * b && m % b) m += a
        return n === m
      }
      case 'inverse': return n * n === a
      default: return n === a * b
    }
  })
  return valid.length === 1 && valid[0] === q.answer
}

it.each(kinds)('%s: exactly one mathematically valid choice in 1000 questions', (kind) => {
  let failures = 0
  for (let i = 0; i < 1000; i++) {
    // Reset per question so changes to the number of draws cannot shift later samples.
    let state = Math.imul(20261226 + i, 2654435761) >>> 0
    const random = () => {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0
      return state / 2 ** 32
    }
    if (!passes(kind, sample(kind, random))) failures++
  }
  expect(failures, kind + ' failures: ' + failures).toBe(0)
})

it('finishes with constant random sources and fills from nearby valid integers', () => {
  for (const kind of kinds) {
    for (const value of [0, 0.25, 0.5, 0.99]) {
      let calls = 0
      const q = sample(kind, () => {
        if (++calls > 100) throw new Error('Unbounded retry: ' + kind)
        return value
      })
      expect(passes(kind, q)).toBe(true)
    }
  }
  expect(sample('inverse', () => 0).choices?.slice().sort()).toEqual([11, 12, 13, 14])
})
