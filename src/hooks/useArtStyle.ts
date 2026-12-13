import { createContext, useContext } from 'react'

// A session preference, deliberately independent of player saves and backups.
export const ArtStyleContext = createContext<{ retro: boolean; setRetro: (value: boolean) => void }>({
  retro: false,
  setRetro: () => {},
})

export function useArtStyle() {
  return useContext(ArtStyleContext)
}
