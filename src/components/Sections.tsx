import { useEffect, useRef, useState } from 'react'
import { safeUrl } from '../config/site'
import { useSite } from '../config/useSite'
import { useIdioma } from '../idioma'
import { IconeInstagram } from './TrocaIdioma'
import { useReveal } from '../motion/useReveal'
import { Logo } from './Logo'

/** Balão do WhatsApp com o fone, em traço próprio. */
export function IconeWhatsApp({ size = 20 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path d="M12 2.6a9.4 9.4 0 0 0-8.1 14.2L2.6 21.4l4.7-1.2A9.4 9.4 0 1 0 12 2.6z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <path
        d="M8.6 7.4c.25-.5.5-.55.8-.55h.62c.2 0 .44.08.56.36l.82 1.92c.1.25.04.46-.1.63l-.55.66c-.16.18-.18.37-.08.56.55 1 1.38 1.82 2.4 2.38.2.1.4.08.56-.1l.66-.75c.18-.2.4-.26.64-.16l1.92.9c.26.12.36.3.34.55-.06.86-.6 1.8-1.58 2-.95.2-2.4-.1-4.26-1.66-1.86-1.57-2.76-3.3-2.95-4.34-.17-1 .17-1.86.48-2.4z"
        fill="currentColor"
      />
    </svg>
  )
}

/** Botões fixos no canto da tela: Instagram (menor, em cima) e WhatsApp. */
export function WhatsFlutuante() {
  const site = useSite()
  const en = useIdioma() === 'en'
  const whatsapp = safeUrl(site.contacts.whatsapp)
  const instagram = safeUrl(site.contacts.instagram)
  // No celular, só aparece depois da primeira tela (não cobre o botão do topo)
  const [visivel, setVisivel] = useState(false)
  useEffect(() => {
    const ver = () => setVisivel(window.innerWidth >= 760 || window.scrollY > window.innerHeight * 0.6)
    ver()
    window.addEventListener('scroll', ver, { passive: true })
    window.addEventListener('resize', ver)
    return () => {
      window.removeEventListener('scroll', ver)
      window.removeEventListener('resize', ver)
    }
  }, [])
  if ((!whatsapp && !instagram) || !visivel) return null
  return (
    <div className="fixos">
      {instagram && (
        <a className="whats-fixo whats-fixo--insta" href={instagram} target="_blank" rel="noopener noreferrer" aria-label={`Instagram ${site.contacts.instagramUsuario}`}>
          <span className="whats-fixo__rotulo">{site.contacts.instagramUsuario}</span>
          <span className="whats-fixo__bola">
            <IconeInstagram size={22} />
          </span>
        </a>
      )}
      {whatsapp && (
        <a className="whats-fixo" href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label={en ? 'Message Ganê on WhatsApp' : 'Fale com a Ganê no WhatsApp'}>
          <span className="whats-fixo__rotulo">{en ? 'Contact us' : 'Fale com a gente'}</span>
          <span className="whats-fixo__bola">
            <IconeWhatsApp size={28} />
          </span>
        </a>
      )}
    </div>
  )
}

/** Linhas de título que sobem de dentro de uma máscara. */
function Lines({ lines, accentLast = false }: { lines: string[]; accentLast?: boolean }) {
  return (
    <>
      {lines.map((l, i) => (
        <span key={i} className="mask">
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
  const site = useSite()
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
  const site = useSite()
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
  const site = useSite()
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
            <li key={i} className="glass--dark" data-reveal data-reveal-delay={String(i * 0.05)}>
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
  const site = useSite()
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
  const site = useSite()
  useReveal(ref)
  const { comingSoon } = site
  const instagram = safeUrl(site.contacts.instagram)
  const whatsapp = safeUrl(site.contacts.whatsapp)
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
            <IconeInstagram />
            {comingSoon.instagramCta}
          </a>
        )}
        {whatsapp && (
          <a className="btn btn--caramel" href={whatsapp} target="_blank" rel="noopener noreferrer" data-reveal>
            <IconeWhatsApp />
            {comingSoon.whatsappCta}
          </a>
        )}
      </div>
    </section>
  )
}

export function Footer() {
  const site = useSite()
  const en = useIdioma() === 'en'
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
          © {year} {site.name}. {!en ? 'Todos os direitos reservados.' : 'All rights reserved.'}
        </p>
      </div>
    </footer>
  )
}
