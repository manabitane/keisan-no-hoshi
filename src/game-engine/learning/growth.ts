import type { PlanetId } from '../../data/planets'
import type { ProgressData } from '../../types/save'
import { getLocalDateKey } from '../../utils/date'
import { parseFactId } from '../questions/factIds'
import { isTokuiFact } from '../school/schoolMode2'
import { isMonsterOvercome } from '../review/weakFacts'
import { learningAreasForPlanet, planetOperations } from './planetLearning'

export const shipTools = [
  { threshold: 10, name: 'つばさ', action: 'はじめての ばしょ' },
  { threshold: 30, name: 'れーだー', action: 'おさらい さがし' },
  { threshold: 100, name: 'ひかりのわ', action: 'とくい さがし' },
] as const

export function shipGrowth(facts: ProgressData['facts']) {
  const correct = Object.values(facts).reduce((sum, fact) => sum + fact.correctCount, 0)
  const stage = shipTools.filter(tool => correct >= tool.threshold).length
  return { correct, stage, next: shipTools[stage] }
}

export function growthAreas(facts: ProgressData['facts'], planet: PlanetId) {
  const areas = planet === 'multiply'
    ? Array.from({ length: 9 }, (_, i) => ({ id: String(i + 1), name: `${i + 1}のだん` }))
    : learningAreasForPlanet(planet)
  const nodes = areas.map(({ id, name }) => ({
    id, name, attempts: 0, solved: 0, strong: 0, weak: 0,
    href: `/learn?planet=${planet}&${planet === 'multiply' ? 'stage' : 'area'}=${id}`,
  }))
  for (const fact of Object.values(facts)) {
    const parsed = parseFactId(fact.id)
    if (!parsed || parsed.operation !== planetOperations[planet]) continue
    const id = planet === 'multiply' ? String(parsed.left) : parsed.areaId
    const node = nodes.find(area => area.id === id)
    if (!node) continue
    node.attempts += fact.correctCount + fact.incorrectCount
    if (fact.correctCount > 0) node.solved++
    if (isTokuiFact(fact)) node.strong++
    if (fact.incorrectCount && !isMonsterOvercome(fact)) node.weak++
  }
  return nodes
}

export type GrowthArea = ReturnType<typeof growthAreas>[number]

export function findCourse(nodes: GrowthArea[], tool: typeof shipTools[number]) {
  switch (tool.name) {
    case 'つばさ': return nodes.find(node => !node.attempts)
    case 'れーだー': return nodes.filter(node => node.weak).sort((a, b) => b.weak - a.weak)[0]
    case 'ひかりのわ': return nodes.filter(node => node.strong).sort((a, b) => b.strong - a.strong)[0]
  }
}

export function weeklyProgress(history: ProgressData['history'], now: Date) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getDay() + 6) % 7)
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6)
  let sessions = 0
  let questions = 0
  for (const entry of history) {
    const time = Date.parse(entry.playedAt)
    if (!(time >= start.getTime() && time <= now.getTime() && entry.totalQuestions > 0)) continue
    sessions++
    questions += entry.totalQuestions
  }
  // Every completed session contributes at least one question: these goals stay
  // complete even if older entries roll off the 50-session history.
  const missions = [
    { label: '3もん とこう', value: questions, target: 3 },
    { label: '2かい あそぼう', value: sessions, target: 2 },
    { label: 'あわせて 15もん', value: questions, target: 15 },
  ]
  return {
    week: getLocalDateKey(start), start, end, missions,
    completed: missions.filter(mission => mission.value >= mission.target).length,
  }
}
