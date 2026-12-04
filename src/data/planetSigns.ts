import type { PlanetId } from './planets'

// These are examples, not questions: opening the map never records an attempt.
export const planetSigns = {
  add: { symbol: '+', example: '3 + 2' },
  subtract: { symbol: '−', example: '7 − 4' },
  multiply: { symbol: '×', example: '3 × 4' },
  divide: { symbol: '÷', example: '12 ÷ 3' },
  decimal: { symbol: '0.1', example: '0.3 + 0.2' },
  fraction: { symbol: '½', example: '1/3 + 1/3' },
} satisfies Record<PlanetId, { symbol: string; example: string }>
