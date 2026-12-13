const grids = {
  pilot: [4, 1],
  crew: [4, 3],
  guardians: [6, 7],
  challenge: [6, 4],
  friend: [6, 4],
} as const

type SpriteProps = {
  sheet: keyof typeof grids
  index: number
  label?: string
  locked?: boolean
  className?: string
  hue?: number
}

// Crops use whole atlas cells, including transparent gutters for fractional scales.
export function AdventureSprite({ sheet, index, label, locked = false, className = '', hue = 0 }: SpriteProps) {
  const [cols, rows] = grids[sheet]
  const x = index % cols
  const y = Math.floor(index / cols)
  return (
    <span
      role={label ? 'img' : undefined}
      aria-hidden={!label || undefined}
      aria-label={label}
      className={`adventure-art ${className}`}
      data-art={sheet}
      data-cell={index}
      style={{
        backgroundImage: `url("${import.meta.env.BASE_URL}art/${sheet}.webp")`,
        backgroundSize: `${cols * 100}% ${rows * 100}%`,
        backgroundPosition: `${x * 100 / (cols - 1)}% ${rows === 1 ? 0 : y * 100 / (rows - 1)}%`,
        filter: locked ? 'brightness(0) invert(.42)' : hue ? `hue-rotate(${hue}deg)` : undefined,
      }}
    />
  )
}

export function Guardian({ no, ...rest }: Omit<SpriteProps, 'index' | 'sheet'> & { no: number }) {
  return <AdventureSprite sheet="guardians" index={no - 1} {...rest} />
}

export function PetSprite({ id }: { id: string }) {
  const orbit = id === 'mini-orbit-pet'
  const moon = id === 'luna-pet'
  if (!moon && !orbit && id !== 'pico-pet') return null
  return (
    <svg className="pet-sprite" viewBox="0 0 64 64" aria-hidden="true" stroke="#102243" strokeWidth="2.5" strokeLinejoin="round">
      {moon ? (
        <path fill="#ffe676" d="M39 5a27 27 0 1 0 20 32A22 22 0 0 1 39 5Z" />
      ) : orbit ? (
        <circle cx="32" cy="32" r="23" fill="#6df1af" />
      ) : (
        <path fill="#d398ff" d="M9 28Q9 10 25 12Q32 3 39 12Q55 10 55 28Q59 55 32 56Q5 55 9 28Z" />
      )}
      <g transform={moon ? 'translate(-8 8)' : undefined}>
        <path stroke="white" fill="none" strokeWidth="4" strokeLinecap="round" d="M17 25q1-5 6-6" />
        <path strokeLinecap="round" strokeWidth="5" d="M23 31v4M41 31v4" />
        <path fill="#fe6986" d="M28 37q4 10 8 0Z" />
      </g>
      {orbit && <path fill="#ffdf74" d="M9 31Q-2 30 8 40Q24 55 56 43Q66 39 55 32L54 38Q28 45 10 35Z" />}
      {moon && <path fill="#ffa044" d="m49 7 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" />}
    </svg>
  )
}

const families = {
  add: [0, 18, 9], subtract: [1, 19, 12], divide: [3, 14, 15, 17],
  decimal: [4, 20, 11], fraction: [5, 21, 16],
  multiply: [6, 7, 8, 9, 10, 11, 12, 13, 2],
  square: [15], pi: [16], mixed: [17],
} as const

// Different silhouettes within a stage; the stage/area determines the colorway.
export function Spirit({ family, variant, area, friendly = true, ...rest }:
  Omit<SpriteProps, 'sheet' | 'index' | 'hue'> & {
    family: keyof typeof families
    area: number
    variant: number
    friendly?: boolean
  }) {
  const choices = families[family]
  const index = choices[(variant - 1) % choices.length]
  // Interleave palettes only where two families share the same silhouette.
  const offset = (family === 'multiply' && [9, 11, 12].includes(index)) ||
    family === 'square' || family === 'pi' || family === 'mixed' ? 20 : 0
  return <AdventureSprite sheet={friendly ? 'friend' : 'challenge'}
    index={index} hue={((area - 1) * 40 + offset) % 360} {...rest} />
}
