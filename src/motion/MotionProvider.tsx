import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

const INTRO_KEY = 'gane:intro-seen'

export interface MotionState {
  reducedMotion: boolean
  lowPower: boolean
  /** A intro está sendo exibida. */
  introActive: boolean
  /** O hero já pode fazer sua entrada. */
  introDone: boolean
  finishIntro: () => void
  closeIntro: () => void
  setReducedMotion: (v: boolean) => void
}

const MotionContext = createContext<MotionState | null>(null)

const readReduced = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function detectLowPower() {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  const cores = nav.hardwareConcurrency ?? 8
  const memory = nav.deviceMemory ?? 8
  return cores <= 4 || memory <= 4 || !!nav.connection?.saveData
}

function introAlreadySeen() {
  try {
    return sessionStorage.getItem(INTRO_KEY) === '1'
  } catch {
    return false
  }
}

export function markIntroSeen() {
  try {
    sessionStorage.setItem(INTRO_KEY, '1')
  } catch {
    /* sessionStorage indisponível: a intro apenas não será lembrada */
  }
}

export function MotionProvider({ children }: { children: ReactNode }) {
  const [reducedMotion, setReducedMotion] = useState(readReduced)
  const [lowPower] = useState(detectLowPower)
  const [introActive, setIntroActive] = useState(() => !readReduced() && !introAlreadySeen())
  const [introDone, setIntroDone] = useState(() => !introActive)

  const finishIntro = useCallback(() => {
    markIntroSeen()
    setIntroDone(true)
  }, [])
  const closeIntro = useCallback(() => {
    markIntroSeen()
    setIntroDone(true)
    setIntroActive(false)
  }, [])

  const value = useMemo<MotionState>(
    () => ({ reducedMotion, lowPower, introActive, introDone, finishIntro, closeIntro, setReducedMotion }),
    [reducedMotion, lowPower, introActive, introDone, finishIntro, closeIntro],
  )
  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>
}

export function useMotion() {
  const ctx = useContext(MotionContext)
  if (!ctx) throw new Error('useMotion deve ser usado dentro de <MotionProvider>')
  return ctx
}
