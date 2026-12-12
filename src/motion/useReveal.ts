import { useLayoutEffect, type RefObject } from 'react'
import { gsap } from './gsap'
import { useMotion } from './MotionProvider'

/**
 * Revela, um a um, os elementos marcados com data-reveal dentro de `ref`:
 * - data-reveal="line": texto sobe de dentro de uma máscara
 * - data-reveal="soft": surge com desfoque que se dissolve
 * - data-reveal (vazio): fade + leve subida
 * data-reveal-delay="0.2" adiciona atraso (útil para escalonar itens lado a lado).
 */
export function useReveal(ref: RefObject<HTMLElement | null>) {
  const { reducedMotion } = useMotion()

  useLayoutEffect(() => {
    const root = ref.current
    if (!root || reducedMotion) return
    const ctx = gsap.context(() => {
      root.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
        const kind = el.dataset.reveal
        const delay = parseFloat(el.dataset.revealDelay || '0')
        const scrollTrigger = { trigger: el, start: 'top 88%', once: true }
        if (kind === 'line') {
          gsap.fromTo(el, { yPercent: 108 }, { yPercent: 0, duration: 1.2, delay, ease: 'expo.out', scrollTrigger })
        } else if (kind === 'photo') {
          const img = el.querySelector('img')
          gsap.fromTo(
            el,
            { clipPath: 'inset(18% 0% 0% 0%)' },
            { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, delay, ease: 'expo.out', scrollTrigger },
          )
          if (img) {
            gsap.fromTo(img, { scale: 1.18 }, { scale: 1, duration: 1.8, delay, ease: 'expo.out', scrollTrigger })
            // Paralaxe leve enquanto a foto atravessa a tela
            gsap.fromTo(
              img,
              { yPercent: -5 },
              { yPercent: 5, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.6 } },
            )
          }
        } else if (kind === 'soft') {
          gsap.fromTo(
            el,
            { autoAlpha: 0, y: 26, filter: 'blur(8px)' },
            { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 1.2, delay, ease: 'viscous', scrollTrigger, clearProps: 'filter' },
          )
        } else {
          gsap.fromTo(el, { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 1.1, delay, ease: 'expo.out', scrollTrigger })
        }
      })
    }, root)
    return () => ctx.revert()
  }, [ref, reducedMotion])
}
