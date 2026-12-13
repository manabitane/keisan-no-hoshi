import type { PlanetId } from '../../data/planets'
import { AdventureSprite, Spirit } from '../collection/AdventureSprite'

export const planetPortrait: Record<PlanetId, number> = {
  add: 0, subtract: 1, multiply: 2, divide: 3, decimal: 4, fraction: 5,
}

export function AdventureStage({ planet, feedback, thinking, fact }: {
  planet: PlanetId
  feedback: 'idle' | 'correct' | 'incorrect'
  thinking?: boolean
  fact?: { left: number; right: number } | null
}) {
  const won = feedback === 'correct'
  const mood = won ? 2 : thinking || feedback === 'incorrect' ? 1 : fact ? 3 : 0
  return (
    <div className="adventure-stage" aria-hidden="true">
      <AdventureSprite sheet="pilot" index={mood} />
      {fact && planet === 'multiply' ? (
        <Spirit family="multiply" area={fact.left} variant={fact.right} friendly={won} className="mini-battle-monster" />
      ) : (
        <AdventureSprite sheet={won ? 'friend' : 'challenge'} index={planetPortrait[planet]} />
      )}
    </div>
  )
}
