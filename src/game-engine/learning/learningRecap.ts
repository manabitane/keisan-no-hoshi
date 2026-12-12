import type { ProgressData } from '../../types/save'
import type { ArithmeticOperation, MultiplicationFactProgress } from '../../types/game'
import { factOperationOf, formatFactLabel, parseFactId } from '../questions/factIds'
import { getLocalDateKey } from '../../utils/date'
import { planets, type PlanetId } from '../../data/planets'
import { planetForOperation } from './planetLearning'
import { isMonsterOvercome } from '../review/weakFacts'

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

export type RecapPeriod = 'week' | 'month' | 'previous'

export function learningRecap(progress: ProgressData, now: Date, period: RecapPeriod = 'week') {
  const year = now.getFullYear()
  const month = now.getMonth()
  const first = period === 'week' ? new Date(year, month, now.getDate() - 6)
    : new Date(year, month - (period === 'previous' ? 1 : 0), 1)
  const last = period === 'previous' ? new Date(year, month, 0, 23, 59, 59, 999) : now
  const inPeriod = (time: number) => time >= first.getTime() && time <= last.getTime()
  const days = Array.from({ length: period === 'week' ? 7 : last.getDate() }, (_, index) => {
    const date = new Date(first.getFullYear(), first.getMonth(), first.getDate() + index)
    return { date, total: 0, correct: 0 }
  })
  const byDate = new Map(days.map(day => [getLocalDateKey(day.date), day]))
  const byPlanet = new Map<PlanetId | 'other', { label: string; correct: number; total: number }>()
  let oldest = Infinity
  for (const entry of progress.history) {
    const played = new Date(entry.playedAt)
    if (Number.isFinite(played.getTime())) oldest = Math.min(oldest, played.getTime())
    if (!inPeriod(played.getTime()) || !(entry.totalQuestions > 0)) continue
    const day = byDate.get(getLocalDateKey(played))
    if (!day) continue
    day.total += entry.totalQuestions
    day.correct += entry.correctCount
    const planet = planets.find(item => item.id === entry.planet)
    const key = planet?.id ?? 'other'
    const row = byPlanet.get(key) ?? { label: planet?.shortName ?? 'その他・旧記録', correct: 0, total: 0 }
    row.total += entry.totalQuestions
    row.correct += entry.correctCount
    byPlanet.set(key, row)
  }
  let latest: MultiplicationFactProgress | undefined
  let review: MultiplicationFactProgress | undefined
  for (const fact of Object.values(progress.facts)) {
    if (!fact.lastAnsweredAt || !parseFactId(fact.id)) continue
    const time = Date.parse(fact.lastAnsweredAt)
    if (!inPeriod(time)) continue
    if (!latest || time > Date.parse(latest.lastAnsweredAt!)) latest = fact
    if (fact.incorrectCount > 0 && !isMonsterOvercome(fact) &&
        (!review || time > Date.parse(review.lastAnsweredAt!))) review = fact
  }
  const operation = latest && factOperationOf(latest)
  const target = review ?? latest
  const parsed = target && parseFactId(target.id)
  const planet = parsed && planetForOperation(parsed.operation)
  return {
    days,
    first, last,
    partial: progress.history.length >= 50 && oldest >= first.getTime(),
    breakdown: [...byPlanet.values()],
    suggestion: target && planet ? {
      label: formatFactLabel(target), name: planets.find(item => item.id === planet)?.shortName,
      review: Boolean(review),
      href: `/review?planet=${planet}${review ? '' : '&practice=three'}`,
    } : null,
    practicedDays: days.filter(day => day.total > 0).length,
    total: days.reduce((count, day) => count + day.total, 0),
    correct: days.reduce((count, day) => count + day.correct, 0),
    example: latest && operation ? { label: formatFactLabel(latest), prompt: conversation[operation] } : null,
  }
}
