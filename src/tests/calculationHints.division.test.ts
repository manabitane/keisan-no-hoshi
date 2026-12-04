import { expect, it } from 'vitest'
import { generateDivisionFactQuestion } from '../game-engine/questions/division'
import { calculationHint } from '../game-engine/learning/calculationHints'

it.each([[14, 4, 3, 2], [12, 4, 3, 0], [2, 4, 0, 2]])(
  'separates equal shares from leftovers for %i divided by %i',
  (total, divisor, quotient, remainder) => {
    const hint = calculationHint(generateDivisionFactQuestion('divide-with-remainder', total, divisor))!
    expect(hint.groups.filter(g => g.kind === 'shared').map(g => g.count)).toEqual(Array(divisor).fill(quotient))
    expect(hint.groups.filter(g => g.kind === 'remaining').map(g => g.count)).toEqual(remainder ? [remainder] : [])
    expect(hint.steps[2]).toContain(remainder ? `もう1こずつ くばるには ${divisor}こ` : 'あまりは ありません')
  },
)
