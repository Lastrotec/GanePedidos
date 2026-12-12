import { useLayoutEffect, useRef } from 'react'
import { safeUrl } from '../config/site'
import { useSite } from '../config/useSite'
import { useIdioma } from '../idioma'
import { gsap } from '../motion/gsap'
import { useMotion } from '../motion/MotionProvider'

export function Hero() {
  const { introDone, reducedMotion } = useMotion()
  const ref = useRef<HTMLElement>(null)
  const site = useSite()
  const en = useIdioma() === 'en'
  const instagram = safeUrl(site.contacts.instagram)
  const { hero, experiences } = site

  // Entrada do hero quando a intro libera a página
  useLayoutEffect(() => {
    const root = ref.current
    if (!root || reducedMotion) return
    const ctx = gsap.context(() => {
      const lines = root.querySelectorAll('.hero__line > span')
      // O header fica fora do hero (para não ficar preso no stacking context dele)
      const fades = [...document.querySelectorAll('.header[data-hero-in]'), ...root.querySelectorAll('[data-hero-in]')]
      const photo = root.querySelector('.hero__photo img')
      if (!introDone) {
        gsap.set(lines, { yPercent: 110 })
        gsap.set(fades, { autoAlpha: 0, y: 20 })
        gsap.set(photo, { scale: 1.15, clipPath: 'inset(100% 0% 0% 0%)' })
        return
      }
      gsap
        .timeline({ defaults: { ease: 'expo.out' } })
        .fromTo(lines, { yPercent: 110 }, { yPercent: 0, duration: 1.3, stagger: 0.09 }, 0)
        .fromTo(
          photo,
          { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.15 },
          { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut' },
          0,
        )
        .to(photo, { scale: 1, duration: 2.2 }, 0.2)
        .fromTo(fades, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.06 }, 0.35)
    }, root)
    return () => ctx.revert()
  }, [introDone, reducedMotion])

  return (
    <section ref={ref} id="topo" className="hero" aria-labelledby="hero-title">
      <div className="wrap hero__grid">
        <div className="hero__copy">
          <p className="label" data-hero-in>
            {hero.eyebrow}
          </p>
          <h1 id="hero-title" className="hero__title">
            {hero.titleLines.map((l, i) => (
              <span key={i} className="hero__line">
                <span className={i === hero.titleLines.length - 1 ? 'accent' : undefined}>{l}</span>
              </span>
            ))}
          </h1>
          <p className="hero__text" data-hero-in>
            {hero.text}
          </p>
          <div className="actions" data-hero-in>
            <a className="btn btn--hero" href="#sobre">
              {hero.cta}
            </a>
            {instagram && (
              <a className="btn btn--glass glass" href={instagram} target="_blank" rel="noopener noreferrer">
                Instagram
              </a>
            )}
          </div>
        </div>
        <figure className="hero__photo">
          <img src={hero.photo.src} alt={hero.photo.alt} fetchPriority="high" />
          <figcaption className="tag glass" data-hero-in>
            {site.statusLabel} · {site.city}, {site.state}
          </figcaption>
        </figure>
      </div>
      <ul className="hero__strip" data-hero-in aria-label={!en ? 'O que a Ganê vai oferecer' : 'What Ganê will offer'}>
        {experiences.items.map((e) => (
          <li key={e.id}>{e.title}</li>
        ))}
      </ul>
    </section>
  )
}
