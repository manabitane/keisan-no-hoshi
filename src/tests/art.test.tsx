import { render } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { KukucchiCharacter } from '../components/character/KukucchiCharacter'
import { AdventureStage } from '../components/game/AdventureStage'
import { Guardian } from '../components/collection/AdventureSprite'
import { BuddySprite } from '../components/collection/BuddySprite'
import { MonsterSprite } from '../components/collection/MonsterSprite'
import { AdditionMonsterSprite } from '../components/collection/AdditionMonsterSprite'
import { SubtractionMonsterSprite } from '../components/collection/SubtractionMonsterSprite'
import { DivisionMonsterSprite } from '../components/collection/DivisionMonsterSprite'
import { NumericMonsterSprite } from '../components/collection/NumericMonsterSprite'
import { AdvancedMonsterSprite } from '../components/collection/AdvancedMonsterSprite'
import { additionMonsterDefinitions } from '../data/additionMonsters'
import { subtractionMonsterDefinitions } from '../data/subtractionMonsters'
import { divisionMonsterDefinitions } from '../data/divisionMonsters'
import { advancedMonsterDefinitions } from '../data/advancedMonsters'
import { numericMonsterDefinitions } from '../data/numericRewards'
import { bosses } from '../data/bosses'
import { buddyDefinitions } from '../data/buddies'
import { ArtStyleContext } from '../hooks/useArtStyle'

describe('Phase 21 illustration set', () => {
  it('distinguishes all 179 book entries by silhouette and palette', () => {
    const { container } = render(<>
      {Array.from({ length: 81 }, (_, i) =>
        <MonsterSprite key={i} left={Math.floor(i / 9) + 1} right={i % 9 + 1} />)}
      {additionMonsterDefinitions.map(m => <AdditionMonsterSprite key={m.id} monster={m} />)}
      {subtractionMonsterDefinitions.map(m => <SubtractionMonsterSprite key={m.id} monster={m} />)}
      {divisionMonsterDefinitions.map(m => <DivisionMonsterSprite key={m.id} monster={m} />)}
      {numericMonsterDefinitions.map(m => <NumericMonsterSprite key={m.id} monster={m} />)}
      {advancedMonsterDefinitions.map(m => <AdvancedMonsterSprite key={m.id} monster={m} />)}
    </>)
    const art = [...container.querySelectorAll<HTMLElement>('[data-art="friend"]')]
    expect(art).toHaveLength(179)
    expect(art.every(e => Number(e.dataset.cell) >= 0 && Number(e.dataset.cell) < 22)).toBe(true)
    expect(new Set(art.map(e => e.style.backgroundPosition + e.style.filter)).size).toBe(179)
  })

  it('assigns the 37 guardians and 12 buddies one occupied cell each', () => {
    const { container } = render(<>
      {bosses.map(b => <Guardian key={b.id} no={b.no} />)}
      {buddyDefinitions.map(b => <BuddySprite key={b.id} buddyId={b.id} />)}
    </>)
    for (const [name, count] of [['guardians', 37], ['crew', 12]] as const) {
      const cells = [...container.querySelectorAll<HTMLElement>(`[data-art="${name}"]`)]
      expect(cells.map(e => Number(e.dataset.cell)).sort((a, b) => a - b))
        .toEqual(Array.from({ length: count }, (_, i) => i))
    }
  })

  it('keeps the same opponent and changes expressions with feedback', () => {
    const fact = { left: 7, right: 8 }
    const scene = (feedback: 'idle' | 'incorrect' | 'correct') =>
      <AdventureStage planet="multiply" fact={fact} feedback={feedback} />
    const { container, rerender } = render(scene('idle'))
    const opponent = container.querySelector('[data-art="challenge"]')!
    const cell = opponent.getAttribute('data-cell')
    expect(cell).toBeTruthy()
    rerender(scene('incorrect'))
    expect(container.querySelector('[data-art="pilot"]')).toHaveAttribute('data-cell', '1')
    rerender(scene('correct'))
    expect(container.querySelector('[data-art="pilot"]')).toHaveAttribute('data-cell', '2')
    expect(container.querySelector('[data-art="friend"]')).toHaveAttribute('data-cell', cell)
  })

  it('preserves the ship layers, locked silhouettes and the optional pixel style', () => {
    const scene = (retro: boolean) => (
      <ArtStyleContext.Provider value={{ retro, setRetro: () => {} }}>
        <KukucchiCharacter visual={{ buddy: 'pico-pet' }} />
        <MonsterSprite left={4} right={2} locked />
      </ArtStyleContext.Provider>
    )
    const { container, rerender } = render(scene(false))
    expect(container.querySelector('.ufo-cockpit [data-art="pilot"]')).not.toBeNull()
    expect(container.querySelector('.kukucchi-buddy-layer .pet-sprite')).not.toBeNull()
    expect(container.querySelector('.kukucchi-wear-layer')).not.toBeNull()
    expect(container.querySelector('.kukucchi-hat-layer')).not.toBeNull()
    expect(container.querySelector<HTMLElement>('[data-art="friend"]')?.style.filter).toContain('brightness(0)')
    rerender(scene(true))
    expect(container.querySelector('.adventure-art')).toBeNull()
    expect(container.querySelector('svg.monster-pixel-sprite')).not.toBeNull()
  })
})
