import { useMemo } from 'react'
import type { Tema, Visual } from './cardapio'

/**
 * Copinho animado.
 *  - montando: os ingredientes caem no copo conforme a pessoa escolhe
 *  - batendo:  em produção (coqueteleira chacoalhando ou chocolate escorrendo)
 *  - pronto:   canudinho + brilhos
 */
export type ModoCopo = 'montando' | 'batendo' | 'pronto'

const BRANCO = '#e9f4f8'

function misturar(fruta?: string, liquido?: string) {
  if (fruta && liquido) return `color-mix(in srgb, ${fruta} 72%, ${liquido})`
  return fruta ?? liquido ?? BRANCO
}

/** Números "aleatórios" estáveis, para as partículas não pularem a cada render. */
const rnd = (i: number, s = 1) => {
  const x = Math.sin(i * 12.9898 * s) * 43758.5453
  return x - Math.floor(x)
}

export function Copinho({
  visual,
  modo = 'montando',
  tema = 'refresh',
  tamanho = 220,
}: {
  visual?: Visual
  modo?: ModoCopo
  tema?: Tema
  tamanho?: number
}) {
  const v = visual ?? { extras: [] }
  const temLiquido = Boolean(v.liquido)
  const chocolate = tema === 'chocolate' && modo !== 'montando'
  const corLiquido = chocolate ? '#5a2d14' : misturar(v.fruta?.cor, v.liquido?.cor)
  const nivel = temLiquido || chocolate ? 64 : v.fruta ? 14 : 0
  const chave = `${v.fruta?.img}|${v.liquido?.cor}`

  const bolhas = useMemo(() => Array.from({ length: 10 }, (_, i) => ({ x: 10 + rnd(i) * 80, d: 1.6 + rnd(i, 2) * 2, a: rnd(i, 3) * 3 })), [])

  return (
    <div
      className={`cp cp--${modo}${chocolate ? ' cp--choc' : ''}`}
      style={{ width: tamanho, height: tamanho * 1.2, ['--liq' as string]: corLiquido, ['--nivel' as string]: `${nivel}%` }}
      aria-hidden="true"
    >
      <div className="cp__brilho" />
      <div className="cp__corpo">
        {modo === 'batendo' && !chocolate && <div className="cp__tampa" />}
        <div className="cp__dentro">
          <div className="cp__liquido">
            <div className="cp__onda" />
            {(v.liquido?.gas || modo === 'batendo') &&
              bolhas.map((b, i) => (
                <span key={i} className="cp__bolha" style={{ left: `${b.x}%`, animationDuration: `${b.d}s`, animationDelay: `${b.a}s` }} />
              ))}
          </div>

          {temLiquido && (
            <div className="cp__gelos">
              <span />
              <span />
              <span />
            </div>
          )}

          {v.fruta?.img && (
            <div className="cp__frutas" key={chave}>
              {[0, 1, 2].map((i) => (
                <img key={i} src={v.fruta!.img} alt="" className={`cp__fruta cp__fruta--${i}`} />
              ))}
            </div>
          )}

          {v.extras.map((x, i) => (
            <Extra key={`${x.efeito}-${i}`} efeito={x.efeito} cor={x.cor} i={i} />
          ))}

          {chocolate && modo === 'batendo' && <div className="cp__redemoinho" />}
        </div>
        <svg className="cp__vidro" viewBox="0 0 100 120" preserveAspectRatio="none">
          <path d="M10 18 L90 18 L78.5 112 Q78 116 74 116 L26 116 Q22 116 21.5 112 Z" />
          <path className="cp__reflexo" d="M17 24 L23 106" />
        </svg>
        {v.fruta?.img && modo !== 'batendo' && <img src={v.fruta.img} alt="" className="cp__enfeite" key={`e-${chave}`} />}
        {modo === 'pronto' && <div className="cp__canudo" />}
      </div>

      {chocolate && modo === 'batendo' && <div className="cp__jato" />}
      {modo === 'pronto' && (
        <div className="cp__brilhos">
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} style={{ left: `${8 + rnd(i, 4) * 84}%`, top: `${rnd(i, 5) * 60}%`, animationDelay: `${rnd(i, 6) * 1.4}s` }} />
          ))}
        </div>
      )}
      <div className="cp__sombra" />
    </div>
  )
}

function Extra({ efeito, cor, i }: { efeito: string; cor?: string; i: number }) {
  const estilo = { ['--cor' as string]: cor ?? '#fff' }
  if (efeito === 'calda')
    return (
      <div className="cp__calda" style={{ ...estilo, ['--x' as string]: `${42 + i * 14}%` }}>
        <span className="cp__fio" />
        <span className="cp__poca" />
      </div>
    )
  if (efeito === 'po')
    return (
      <div className="cp__po" style={estilo}>
        {Array.from({ length: 22 }, (_, k) => (
          <span key={k} style={{ left: `${24 + rnd(k + i * 30) * 52}%`, animationDelay: `${rnd(k, 7) * 0.6}s` }} />
        ))}
      </div>
    )
  if (efeito === 'folha')
    return (
      <div className="cp__folhas" style={estilo}>
        {[0, 1, 2].map((k) => (
          <span key={k} className={`cp__folha cp__folha--${k}`} />
        ))}
      </div>
    )
  return (
    <div className="cp__pedacos" style={estilo}>
      {[0, 1, 2, 3].map((k) => (
        <span key={k} className={`cp__pedaco cp__pedaco--${k}`} />
      ))}
    </div>
  )
}
