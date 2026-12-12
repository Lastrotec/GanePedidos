import { useEffect } from 'react'
import { gsap, ScrollTrigger } from './gsap'
import { useMotion } from './MotionProvider'

/**
 * Mantém o site coerente com prefers-reduced-motion (inclusive se mudar com a
 * página aberta) e pausa animações decorativas quando a aba fica oculta.
 */
export function ReducedMotionHandler() {
  const { reducedMotion, setReducedMotion, closeIntro } = useMotion()

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setReducedMotion(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [setReducedMotion])

  useEffect(() => {
    document.documentElement.classList.toggle('reduced-motion', reducedMotion)
    if (reducedMotion) {
      closeIntro()
      ScrollTrigger.refresh()
    }
  }, [reducedMotion, closeIntro])

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) gsap.globalTimeline.pause()
      else gsap.globalTimeline.resume()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  return null
}
