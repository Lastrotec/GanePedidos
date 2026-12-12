import { useEffect, useState } from 'react'
import { safeUrl } from '../config/site'
import { useSite } from '../config/useSite'
import { useIdioma } from '../idioma'
import { Logo } from './Logo'
import { TrocaIdioma } from './TrocaIdioma'

export function Header() {
  const site = useSite()
  const en = useIdioma() === 'en'
  const NAV = [
    { href: '#sobre', label: site.about.label },
    { href: '#experiencias', label: site.experiences.label },
    { href: '#eventos', label: site.events.label },
    { href: '#salvador', label: 'Salvador' },
  ]
  const instagram = safeUrl(site.contacts.instagram)
  const whatsapp = safeUrl(site.contacts.whatsapp)
  const [scrolled, setScrolled] = useState(false)

  // O vidro fica um pouco mais denso depois que a página rola
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`header${scrolled ? ' is-scrolled' : ''}`} data-hero-in>
      <div className="header__bar glass">
        <a href="#topo" className="header__logo" aria-label="Ganê, início">
          <Logo />
        </a>
        <nav aria-label={en ? 'Sections' : 'Seções'} className="header__nav">
          <ul>
            {NAV.map((n) => (
              <li key={n.href}>
                <a href={n.href}>{n.label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="header__acoes">
          <TrocaIdioma className="idioma--site" />
          {whatsapp ? (
            <a className="pill" href={whatsapp} target="_blank" rel="noopener noreferrer">
              {en ? 'Contact us' : 'Fale com a gente'}
            </a>
          ) : instagram ? (
            <a className="pill" href={instagram} target="_blank" rel="noopener noreferrer">
              Instagram
            </a>
          ) : (
            <span className="pill pill--static">{site.statusLabel}</span>
          )}
        </div>
      </div>
    </header>
  )
}
