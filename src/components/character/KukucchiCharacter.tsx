import { homeShipPreviewLayers, type HomeShipVisuals } from '../../data/shopItems'
import { chooseEffectPerformanceMode, type EffectPerformanceMode } from '../../game-engine/effects/effectPerformance'
import { useEffect, useState, type ReactNode } from 'react'
import { useArtStyle } from '../../hooks/useArtStyle'
import { AdventureSprite, PetSprite } from '../collection/AdventureSprite'

export type KukucchiShipVisuals = HomeShipVisuals & {
  ufo?: string
}

function classNames(...values: Array<string | undefined | false>): string {
  return values.filter(Boolean).join(' ')
}

function visualClass(layer: string, variant: string | undefined): string | undefined {
  return variant ? `kukucchi-${layer}-${variant}` : undefined
}

export function KukucchiCharacter({
  mood = 'happy',
  level = 1,
  visual,
  shipStage = 0,
  buddyContent,
  reduceMotion = false,
  label = 'くくっち',
}: {
  mood?: 'happy' | 'thinking' | 'cheer' | 'ready'
  level?: number
  visual?: KukucchiShipVisuals
  shipStage?: number
  buddyContent?: ReactNode
  reduceMotion?: boolean
  label?: string
}) {
  const { retro } = useArtStyle()
  const [effectPerformanceMode, setEffectPerformanceMode] =
    useState<EffectPerformanceMode>('rich')

  useEffect(() => {
    if (reduceMotion || !visual?.effect || typeof window === 'undefined') {
      return
    }
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    if (reducedMotion || !window.requestAnimationFrame) {
      const timer = window.setTimeout(() => {
        setEffectPerformanceMode(
          chooseEffectPerformanceMode({ frameIntervalsMs: [], prefersReducedMotion: reducedMotion }),
        )
      }, 0)
      return () => window.clearTimeout(timer)
    }

    let frame = 0
    let previous = performance.now()
    let cancelled = false
    const intervals: number[] = []
    const sample = (timestamp: number) => {
      if (cancelled) {
        return
      }
      intervals.push(timestamp - previous)
      previous = timestamp
      frame += 1
      if (frame >= 12) {
        setEffectPerformanceMode(
          chooseEffectPerformanceMode({ frameIntervalsMs: intervals, prefersReducedMotion: false }),
        )
        return
      }
      window.requestAnimationFrame(sample)
    }
    const handle = window.requestAnimationFrame(sample)
    return () => {
      cancelled = true
      window.cancelAnimationFrame?.(handle)
    }
  }, [visual?.effect, reduceMotion])

  const rootClassName = classNames(
    'kukucchi',
    !retro ? 'new-pilot' : undefined,
    `kukucchi-${mood}`,
    `effect-${reduceMotion ? 'static' : effectPerformanceMode}`,
    visualClass('wear', visual?.wear),
    visualClass('hat', visual?.hat),
    visualClass('window', visual?.window),
    visualClass('furniture', visual?.furniture),
    visualClass('effect', visual?.effect),
    visualClass('buddy', visual?.buddy),
    visualClass('ufo', visual?.ufo),
  )

  return (
    <div className={rootClassName} aria-label={label}>
      <div className="ufo-ring" data-preview-layers={homeShipPreviewLayers.join('>')}>
        <span className="kukucchi-window-layer" data-preview-layer="window" aria-hidden="true" />
        {shipStage > 0 && (
          <svg className="ship-upgrades" viewBox="0 0 100 100" aria-hidden="true" data-stage={shipStage}>
            {shipStage >= 3 && (
              <g fill="none" stroke="#ffdb64" strokeWidth="2">
                <circle cx="50" cy="50" r="48" strokeDasharray="18 3 2 3" />
                <path d="M29 92 Q50 102 71 92" stroke="#fff6bf" />
              </g>
            )}
            <g stroke="#193d61" strokeWidth="1.5" strokeLinejoin="round">
              <path fill="#71e8f2" d="M29 62 3 33 6 56 18 69Z M71 62 97 33 94 56 82 69Z" />
              <path fill="#fff" d="M25 64 4 48 7 63 22 72Z M75 64 96 48 93 63 78 72Z" />
              <path fill="#ffbc48" d="M10 54 17 60 12 61Z M90 54 83 60 88 61Z" />
              {shipStage >= 2 && (
                <g transform="rotate(35 77 25)">
                  <path d="M77 16V40" stroke="#a9fbff" strokeWidth="3" />
                  <path fill="#ffd56e" d="M66 20 Q77 39 88 20Z" />
                  <circle cx="77" cy="14" r="3.7" fill="#ff7a75" />
                  <path d="M70 10Q77 3 84 10" stroke="#b2fffe" fill="none" strokeWidth="2" />
                </g>
              )}
            </g>
          </svg>
        )}
        <div className="ufo-ship" data-preview-layer="ufo">
          <span className="ufo-landing-gear gear-left" aria-hidden="true" />
          <span className="ufo-landing-gear gear-center" aria-hidden="true" />
          <span className="ufo-landing-gear gear-right" aria-hidden="true" />
          <span className="ufo-light light-a" />
          <span className="ufo-light light-b" />
          <span className="ufo-light light-c" />
          <span className="ufo-light light-d" />
        </div>
        <div className="ufo-cockpit" data-preview-layer="body">
          <div className="kukucchi-body">
            {!retro && <AdventureSprite sheet="pilot" index={{ happy: 0, thinking: 1, cheer: 2, ready: 3 }[mood]} />}
            <span className="antenna antenna-left" />
            <span className="antenna antenna-right" />
            <span className="kukucchi-wear-layer" aria-hidden="true" />
            <span className="kukucchi-hat-layer" data-preview-layer="hat" aria-hidden="true" />
            <span className="eye left-eye" />
            <span className="eye right-eye" />
            <span className="mouth" />
            <span className="belly">{level}</span>
          </div>
        </div>
        <span className="kukucchi-furniture-layer" aria-hidden="true" />
        <span
          className={classNames('kukucchi-buddy-layer', buddyContent ? 'has-buddy' : undefined)}
          data-preview-layer="buddy"
          aria-hidden="true"
        >
          {buddyContent ?? (!retro && visual?.buddy && <PetSprite id={visual.buddy} />)}
        </span>
        <span className="kukucchi-effect-layer" data-preview-layer="effect" aria-hidden="true" />
      </div>
      <div className="kukucchi-shadow" />
    </div>
  )
}
