import type { ProgressData } from '../../types/save'
import type { ArithmeticOperation, MultiplicationFactProgress } from '../../types/game'
import { factOperationOf, formatFactLabel, parseFactId } from '../questions/factIds'

const conversation: Record<ArithmeticOperation, string> = {
  addition: 'どこから たすと やりやすかった？',
  subtraction: 'どうやって ひいたか おしえてくれる？',
  multiplication: 'いくつずつ、なんくみになるかな？',
  division: 'おなじ かずずつ わけると どうなるかな？',
  decimal: '小数点の位置は どうやって決めたの？',
  fraction: '図にかくと、どのくらいの大きさになるかな？',
}

export function recentWins(facts: ProgressData['facts'], operation: ArithmeticOperation) {
  return Object.values(facts)
    .filter(fact => factOperationOf(fact) === operation && fact.recentResults[0]?.correct &&
      fact.recentResults.some(result => !result.correct))
    .sort((a, b) => Date.parse(b.recentResults[0].answeredAt) - Date.parse(a.recentResults[0].answeredAt))
    .slice(0, 3)
}

export function learningRecap(progress: ProgressData, now: Date) {
  // Calendar days on this device, not seven 24-hour periods from the current hour.
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + index - 6)
    return { date, total: 0, correct: 0 }
  })
  for (const entry of progress.history) {
    const played = new Date(entry.playedAt)
    if (played > now || entry.totalQuestions <= 0) continue
    const day = days.find(item => item.date.toDateString() === played.toDateString())
    if (!day) continue
    day.total += entry.totalQuestions
    day.correct += entry.correctCount
  }
  let latest: MultiplicationFactProgress | undefined
  for (const fact of Object.values(progress.facts)) {
    if (!fact.lastAnsweredAt || !parseFactId(fact.id)) continue
    const time = Date.parse(fact.lastAnsweredAt)
    if (!(time >= days[0].date.getTime() && time <= now.getTime())) continue
    if (!latest || time > Date.parse(latest.lastAnsweredAt!)) latest = fact
  }
  const operation = latest && factOperationOf(latest)
  return {
    days,
    practicedDays: days.filter(day => day.total > 0).length,
    total: days.reduce((count, day) => count + day.total, 0),
    correct: days.reduce((count, day) => count + day.correct, 0),
    example: latest && operation ? { label: formatFactLabel(latest), prompt: conversation[operation] } : null,
  }
}
