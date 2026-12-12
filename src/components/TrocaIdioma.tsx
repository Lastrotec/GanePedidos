import { trocarIdioma, useIdioma } from '../idioma'

/** Seletor PT | EN. A escolha vale no site e na página de pedidos. */
export function TrocaIdioma({ className = '' }: { className?: string }) {
  const idioma = useIdioma()
  return (
    <div className={`idioma ${className}`} role="group" aria-label={idioma === 'en' ? 'Language' : 'Idioma'}>
      {(['pt', 'en'] as const).map((l) => (
        <button key={l} type="button" lang={l === 'en' ? 'en' : 'pt-BR'} aria-pressed={idioma === l} className={idioma === l ? 'is-on' : ''} onClick={() => trocarIdioma(l)}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  )
}

/** Ícone do Instagram em traço, no mesmo estilo dos outros. */
export function IconeInstagram({ size = 20 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5.2" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <circle cx="12" cy="12" r="4.1" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" />
    </svg>
  )
}
