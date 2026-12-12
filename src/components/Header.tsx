import { useEffect, useState } from 'react'
import { safeUrl, site } from '../config/site'
import { Logo } from './Logo'

const NAV = [
  { href: '#sobre', label: 'Sobre' },
  { href: '#experiencias', label: 'Experiências' },
  { href: '#eventos', label: 'Eventos' },
  { href: '#salvador', label: 'Salvador' },
]

export function Header() {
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
        <nav aria-label="Seções" className="header__nav">
          <ul>
            {NAV.map((n) => (
              <li key={n.href}>
                <a href={n.href}>{n.label}</a>
              </li>
            ))}
          </ul>
        </nav>
        {instagram ? (
          <a className="pill" href={instagram} target="_blank" rel="noopener noreferrer">
            Instagram
          </a>
        ) : whatsapp ? (
          <a className="pill" href={whatsapp} target="_blank" rel="noopener noreferrer">
            Fale com a gente
          </a>
        ) : (
          <span className="pill pill--static">{site.statusLabel}</span>
        )}
      </div>
    </header>
  )
}
