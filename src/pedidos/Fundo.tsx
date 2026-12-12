import { useMemo } from 'react'
import type { Tema } from './cardapio'

const rnd = (i: number, s = 1) => {
  const x = Math.sin(i * 78.233 * s) * 43758.5453
  return x - Math.floor(x)
}
const FRUTAS = ['morango', 'limao', 'kiwi', 'abacaxi', 'maracuja', 'acerola', 'uva', 'umbu']

/** Fundo animado do tema: frutas flutuando (Refresh) ou chocolate escorrendo (Chocolate). */
export function Fundo({ tema }: { tema: Tema }) {
  const itens = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => ({
        f: FRUTAS[i % FRUTAS.length],
        x: rnd(i) * 100,
        t: 14 + rnd(i, 2) * 14,
        a: -rnd(i, 3) * 24,
        s: 34 + rnd(i, 4) * 46,
      })),
    [],
  )
  if (tema === 'chocolate') {
    return (
      <div className="gx-fundo gx-fundo--choc" aria-hidden="true">
        <svg className="gx-calda" viewBox="0 0 400 90" preserveAspectRatio="none">
          <path d="M0 0H400V22C388 22 386 58 374 58S362 26 350 26 338 40 326 40 314 18 300 18 288 74 274 74 262 28 248 28 236 46 222 46 210 20 196 20 184 62 170 62 158 24 144 24 132 36 120 36 108 16 94 16 82 70 68 70 56 26 42 26 30 44 18 44 8 22 0 22Z" />
        </svg>
        {itens.slice(0, 6).map((it, i) => (
          <span key={i} className="gx-gota" style={{ left: `${8 + it.x * 0.84}%`, animationDuration: `${it.t * 0.35}s`, animationDelay: `${it.a * 0.3}s` }} />
        ))}
      </div>
    )
  }
  return (
    <div className="gx-fundo gx-fundo--refresh" aria-hidden="true">
      {itens.map((it, i) => (
        <img
          key={i}
          src={`/frutas/${it.f}.png`}
          alt=""
          className="gx-flutua"
          style={{ left: `${it.x}%`, width: it.s, animationDuration: `${it.t}s`, animationDelay: `${it.a}s` }}
        />
      ))}
    </div>
  )
}

/** Chuva de confete quando o pedido fica pronto. */
export function Confete() {
  const pecas = useMemo(
    () =>
      Array.from({ length: 46 }, (_, i) => ({
        x: rnd(i, 9) * 100,
        d: 2.4 + rnd(i, 10) * 2.2,
        a: rnd(i, 11) * 1.2,
        c: ['#ffb627', '#ff5e7e', '#7ed957', '#ffffff', '#5ec8ff', '#c79363'][i % 6],
        r: rnd(i, 12) * 360,
      })),
    [],
  )
  return (
    <div className="gx-confete" aria-hidden="true">
      {pecas.map((p, i) => (
        <span key={i} style={{ left: `${p.x}%`, background: p.c, animationDuration: `${p.d}s`, animationDelay: `${p.a}s`, rotate: `${p.r}deg` }} />
      ))}
    </div>
  )
}
