import { useRef } from 'react'
import { safeUrl, site } from '../config/site'
import { useReveal } from '../motion/useReveal'
import { Logo } from './Logo'

/** Linhas de título que sobem de dentro de uma máscara. */
function Lines({ lines, accentLast = false }: { lines: string[]; accentLast?: boolean }) {
  return (
    <>
      {lines.map((l, i) => (
        <span key={l} className="mask">
          <span data-reveal="line" className={accentLast && i === lines.length - 1 ? 'accent' : undefined}>
            {l}
          </span>
        </span>
      ))}
    </>
  )
}

export function AboutSection() {
  const ref = useRef<HTMLElement>(null)
  useReveal(ref)
  const { about } = site
  return (
    <section ref={ref} id="sobre" className="section about" aria-labelledby="sobre-title">
      <div className="wrap about__grid">
        <div className="about__copy">
          <p className="label" data-reveal>
            {about.label}
          </p>
          <h2 id="sobre-title" className="h2">
            <Lines lines={about.titleLines} accentLast />
          </h2>
          {about.paragraphs.map((p, i) => (
            <p key={i} className="body" data-reveal data-reveal-delay={String(0.1 + i * 0.08)}>
              {p}
            </p>
          ))}
        </div>
        <figure className="about__photo photo" data-reveal="photo">
          <img src={about.photo.src} alt={about.photo.alt} loading="lazy" />
        </figure>
      </div>
    </section>
  )
}

export function ExperiencesSection() {
  const ref = useRef<HTMLElement>(null)
  useReveal(ref)
  const { experiences } = site
  return (
    <section ref={ref} id="experiencias" className="section exp" aria-labelledby="exp-title">
      <div className="wrap">
        <div className="section__head">
          <p className="label" data-reveal>
            {experiences.label}
          </p>
          <h2 id="exp-title" className="h2">
            <Lines lines={[experiences.title]} />
          </h2>
        </div>
        <ul className="exp__grid">
          {experiences.items.map((e, i) => (
            <li key={e.id} className="card" data-reveal data-reveal-delay={String((i % 4) * 0.08)}>
              <figure className="card__photo photo">
                <img src={e.photo.src} alt={e.photo.alt} loading="lazy" />
              </figure>
              <span className="card__num">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="card__title">{e.title}</h3>
              <p className="card__text">{e.description}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export function EventsSection() {
  const ref = useRef<HTMLElement>(null)
  useReveal(ref)
  const { events } = site
  return (
    <section ref={ref} id="eventos" className="events" aria-labelledby="eventos-title">
      <img className="events__bg" src={events.photo.src} alt="" loading="lazy" />
      <div className="wrap events__inner">
        <p className="label label--light" data-reveal>
          {events.label}
        </p>
        <h2 id="eventos-title" className="h2 h2--light">
          <Lines lines={[events.title]} />
        </h2>
        <ul className="events__list">
          {events.items.map((item, i) => (
            <li key={item} className="glass--dark" data-reveal data-reveal-delay={String(i * 0.05)}>
              <span className="events__n">{String(i + 1).padStart(2, '0')}</span>
              {item}
            </li>
          ))}
        </ul>
        <p className="body body--light events__support" data-reveal>
          {events.support}
        </p>
      </div>
    </section>
  )
}

export function SalvadorSection() {
  const ref = useRef<HTMLElement>(null)
  useReveal(ref)
  const { salvador } = site
  return (
    <section ref={ref} id="salvador" className="section salvador" aria-labelledby="salvador-title">
      <div className="wrap salvador__grid">
        <figure className="salvador__photo photo" data-reveal="photo">
          <img src={salvador.photo.src} alt={salvador.photo.alt} loading="lazy" />
        </figure>
        <div className="salvador__copy">
          <p className="label" data-reveal>
            {salvador.label}
          </p>
          <h2 id="salvador-title" className="h2">
            <Lines lines={[salvador.title]} />
          </h2>
          <p className="body" data-reveal>
            {salvador.text}
          </p>
        </div>
      </div>
    </section>
  )
}

export function ComingSoon() {
  const ref = useRef<HTMLElement>(null)
  useReveal(ref)
  const { comingSoon } = site
  const instagram = safeUrl(site.contacts.instagram)
  return (
    <section ref={ref} className="soon" aria-labelledby="soon-title">
      <div className="wrap soon__inner">
        <p className="label label--light" data-reveal>
          {comingSoon.signature}
        </p>
        <h2 id="soon-title" className="soon__title">
          <Lines lines={comingSoon.titleLines} accentLast />
        </h2>
        {instagram && (
          <a className="btn btn--caramel" href={instagram} target="_blank" rel="noopener noreferrer" data-reveal>
            {comingSoon.instagramCta}
          </a>
        )}
      </div>
    </section>
  )
}

export function Footer() {
  const year = new Date().getFullYear()
  const instagram = safeUrl(site.contacts.instagram)
  const whatsapp = safeUrl(site.contacts.whatsapp)
  return (
    <footer className="footer">
      <div className="wrap footer__inner">
        <Logo tone="dark" className="footer__logo" />
        <p className="footer__place">
          {site.city} · {site.state}
        </p>
        {(instagram || whatsapp) && (
          <ul className="footer__links">
            {instagram && (
              <li>
                <a href={instagram} target="_blank" rel="noopener noreferrer">
                  Instagram
                </a>
              </li>
            )}
            {whatsapp && (
              <li>
                <a href={whatsapp} target="_blank" rel="noopener noreferrer">
                  WhatsApp
                </a>
              </li>
            )}
          </ul>
        )}
        <p className="footer__copy">
          © {year} {site.name}. Todos os direitos reservados.
        </p>
      </div>
    </footer>
  )
}
