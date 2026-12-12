import { useEffect, useRef } from 'react'
import { site } from '../config/site'
import { gsap } from '../motion/gsap'
import { useMotion } from '../motion/MotionProvider'
import { Logo } from './Logo'

/**
 * Abertura: a logo original surge letra a letra sobre o branco; uma camada de
 * chocolate sobe com uma onda lenta, se assenta e mostra a logo em branco;
 * a logo sai e a borda inferior da onda sobe, revelando o site.
 * Exibida uma vez por aba.
 */
export function LiquidIntro() {
  const { finishIntro, closeIntro } = useMotion()
  const rootRef = useRef<HTMLDivElement>(null)
  const pathRef = useRef<SVGPathElement>(null)
  const lightRef = useRef<HTMLDivElement>(null)
  const darkRef = useRef<HTMLDivElement>(null)
  const metaRef = useRef<HTMLDivElement>(null)
  const skipRef = useRef<() => void>(() => {})

  useEffect(() => {
    const root = rootRef.current
    const path = pathRef.current
    const light = lightRef.current
    const dark = darkRef.current
    const meta = metaRef.current
    const html = document.documentElement
    if (!root || !path || !light || !dark || !meta) return

    html.classList.add('is-locked')
    // A intro sempre revela o topo da página, mesmo após recarregar no meio dela
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    window.scrollTo(0, 0)
    const canClipPath = typeof CSS !== 'undefined' && CSS.supports('clip-path', 'path("M0 0L1 0L1 1Z")')

    let W = window.innerWidth
    let H = window.innerHeight
    const amp = () => Math.min(26, Math.max(10, H * 0.025))
    let A = amp()
    // top/bot: bordas da camada de chocolate (px). amp: altura da onda (0–1).
    const wave = { top: H + 80, bot: H + 160, amp: 0 }
    const t0 = performance.now()

    // Onda longa e lenta: duas senoides de comprimento grande, sem agito.
    const edge = (x: number, base: number, phase: number) => {
      const u = (x / W) * Math.PI * 2
      return base + A * wave.amp * (0.75 * Math.sin(u * 0.7 + phase) + 0.25 * Math.sin(u * 1.5 - phase * 0.7))
    }
    const shape = (phase: number) => {
      const N = 48
      let d = ''
      for (let i = 0; i <= N; i++) {
        const x = (W * i) / N
        d += `${i ? 'L' : 'M'}${x.toFixed(1)},${edge(x, wave.top, phase).toFixed(1)}`
      }
      for (let i = N; i >= 0; i--) {
        const x = (W * i) / N
        d += `L${x.toFixed(1)},${edge(x, wave.bot, phase + 1.9).toFixed(1)}`
      }
      return d + 'Z'
    }

    const tick = () => {
      const d = shape(((performance.now() - t0) / 1000) * 1.05)
      path.setAttribute('d', d)
      if (canClipPath) dark.style.clipPath = `path('${d}')`
      else dark.style.opacity = wave.top < H * 0.35 && wave.bot > H * 0.65 ? '1' : '0'
    }
    gsap.ticker.add(tick)

    const onResize = () => {
      W = window.innerWidth
      H = window.innerHeight
      A = amp()
    }
    window.addEventListener('resize', onResize)

    const tl = gsap.timeline({ paused: true })
    let closed = false
    const close = (fade: boolean) => {
      if (closed) return
      closed = true
      tl.kill()
      const end = () => {
        html.classList.remove('is-locked')
        closeIntro()
      }
      finishIntro()
      if (fade) gsap.to(root, { autoAlpha: 0, duration: 0.45, ease: 'power2.out', onComplete: end })
      else end()
    }

    // Cada letra é um <path>; o próprio SVG recorta o que sai do viewBox,
    // então deslocar a letra para baixo funciona como máscara.
    const letters = (el: HTMLElement) => el.querySelectorAll<SVGPathElement>('.logo__glyph:not([data-glyph="circ"])')
    const circ = (el: HTMLElement) => el.querySelector<SVGPathElement>('[data-glyph="circ"]')
    const bar = meta.querySelector('.intro__bar > span')
    const cover = () => -A * 2.5
    const below = () => H + A * 2.5

    gsap.set([...letters(light), ...letters(dark)], { y: 420 })
    gsap.set([circ(light), circ(dark)], { autoAlpha: 0, y: -60 })

    // 1. A logo surge letra a letra; o acento pousa por último
    tl.to(letters(light), { y: 0, duration: 1.25, stagger: 0.07, ease: 'expo.out' }, 0.2)
    tl.to(circ(light), { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out' }, 0.65)
    tl.fromTo(meta, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, ease: 'power2.out' }, 0.3)
    tl.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: 1.4, ease: 'power2.inOut' }, 0.3)
    tl.to(meta, { autoAlpha: 0, duration: 0.4, ease: 'power2.in' }, 1.6)
    // A versão escura já fica montada por baixo da onda
    tl.set([...letters(dark)], { y: 0 }, 1.4)
    tl.set(circ(dark), { autoAlpha: 1, y: 0 }, 1.4)
    // 2. O chocolate sobe e se assenta (a onda acalma ao cobrir a tela)
    tl.to(wave, { amp: 1, duration: 0.5, ease: 'sine.out' }, 1.4)
    tl.fromTo(wave, { top: below }, { top: cover, duration: 1.6, ease: 'power3.inOut' }, 1.4)
    tl.to(wave, { amp: 0, duration: 0.8, ease: 'sine.inOut' }, 2.35)
    tl.add(() => {
      root.classList.add('is-dark')
      root.style.background = 'transparent'
      light.style.visibility = 'hidden'
    }, 3.0)
    // 3. A logo sobe e sai; a borda inferior da onda revela o site
    tl.to(circ(dark), { autoAlpha: 0, y: -40, duration: 0.45, ease: 'power2.in' }, 3.1)
    tl.to(letters(dark), { y: -420, duration: 0.7, stagger: 0.04, ease: 'power3.in' }, 3.15)
    tl.to(wave, { amp: 1, duration: 0.5, ease: 'sine.out' }, 3.55)
    tl.fromTo(wave, { bot: below }, { bot: cover, duration: 1.25, ease: 'power4.inOut' }, 3.55)
    tl.add(() => finishIntro(), 3.8)
    tl.add(() => close(false), 4.85)

    skipRef.current = () => close(true)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(true)
    }
    window.addEventListener('keydown', onKey)
    const failsafe = window.setTimeout(() => close(true), 9000)

    tick()
    tl.play()

    return () => {
      window.clearTimeout(failsafe)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onResize)
      gsap.ticker.remove(tick)
      tl.kill()
      html.classList.remove('is-locked')
    }
  }, [closeIntro, finishIntro])

  return (
    <div ref={rootRef} className="intro">
      <div ref={lightRef} className="intro__layer" aria-hidden="true">
        <Logo tone="light" className="intro__mark" />
      </div>
      <div ref={metaRef} className="intro__meta" aria-hidden="true">
        <span>{site.city}</span>
        <span className="intro__bar">
          <span />
        </span>
        <span>{site.state}</span>
      </div>
      <svg className="intro__waves" aria-hidden="true">
        <path ref={pathRef} fill="var(--choc)" />
      </svg>
      <div ref={darkRef} className="intro__layer intro__layer--dark" aria-hidden="true">
        <Logo tone="dark" className="intro__mark" />
      </div>
      <span className="sr-only">Abertura animada da Ganê.</span>
      <button type="button" className="intro__skip" onClick={() => skipRef.current()}>
        Pular
      </button>
    </div>
  )
}
