import { useEffect } from 'react'
import { GameLayout } from './components/GameLayout'
import { TitleScreen } from './components/TitleScreen'
import { useGameStore } from './store/gameStore'

export default function App() {
  const state = useGameStore((s) => s.state)
  const boot = useGameStore((s) => s.boot)

  useEffect(() => {
    boot()
  }, [boot])

  if (!state) return <TitleScreen />
  return <GameLayout />
}
