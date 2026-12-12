import { LOGO_GLYPHS, LOGO_VIEWBOX } from './logoPaths'

interface LogoProps {
  className?: string
  /** 'light' = marrom da marca (fundo claro); 'dark' = branco (fundo escuro). */
  tone?: 'light' | 'dark'
  /** Cada letra em um <path class="logo__glyph"> para animar individualmente. */
  glyphClass?: string
}

/** Logo original da Ganê (a mesma pintada nos carrinhos), em SVG. */
export function Logo({ className = '', tone = 'light', glyphClass = 'logo__glyph' }: LogoProps) {
  return (
    <svg
      className={`logo logo--${tone} ${className}`}
      viewBox={LOGO_VIEWBOX}
      role="img"
      aria-label="Ganê"
      focusable="false"
    >
      {LOGO_GLYPHS.map((g) => (
        <path key={g.id} className={glyphClass} data-glyph={g.id} d={g.d} fillRule="evenodd" />
      ))}
    </svg>
  )
}
