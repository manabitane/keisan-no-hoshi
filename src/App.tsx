import { useState } from 'react'
import { ArtStyleContext } from './hooks/useArtStyle'
import { HashRouter } from 'react-router-dom'
import { AppRoutes } from './app/AppRoutes'
import { ScrollToTop } from './components/common/ScrollToTop'
import { SpaceBackgroundEffects } from './components/common/SpaceBackgroundEffects'
import { DailyUsageProvider } from './hooks/useDailyUsage'
import { SaveDataProvider } from './hooks/useSaveData'
import { SaveProtectionNotice } from './components/common/SaveProtectionNotice'
import { RouteErrorBoundary } from './components/common/RouteErrorBoundary'

export default function App() {
  const [retro, setRetro] = useState(false)
  return (
    <HashRouter>
      <SaveDataProvider>
        <DailyUsageProvider>
          <ScrollToTop />
          <SpaceBackgroundEffects />
          <SaveProtectionNotice />
          <ArtStyleContext.Provider value={{ retro, setRetro }}>
            <RouteErrorBoundary><AppRoutes /></RouteErrorBoundary>
          </ArtStyleContext.Provider>
        </DailyUsageProvider>
      </SaveDataProvider>
    </HashRouter>
  )
}
