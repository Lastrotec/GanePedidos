import type { CSSProperties } from 'react'
import type { Efeito, Tema, Visual } from './cardapio'

/**
 * Copo de vidro animado que mostra a bebida sendo montada.
 *  - montando: frutas caem, o líquido sobe, os adicionais escorrem
 *  - batendo:  em produção (colher de bar mexendo, bolhas subindo)
 *  - pronto:   canudo
 */
export type ModoCopo = 'montando' | 'batendo' | 'pronto'

export function Copinho({
  visual: v,
  modo = 'montando',
  tema = 'refresh',
  tamanho = 180,
}: {
  visual: Visual
  modo?: ModoCopo
  tema?: Tema
  tamanho?: number
}) {
  const fruta = v.fruta?.cor
  const base = v.liquido?.cor
  const temLiquido = Boolean(v.liquido)
  // Sem bebida (copinho de frutas, fondue): o fundo é a calda escolhida, ex.: chocolate
  const calda = !temLiquido ? v.extras.find((x) => x.efeito === 'calda')?.cor : undefined
  const cor = temLiquido
    ? fruta
      ? `color-mix(in oklab, ${fruta} 78%, ${base ?? '#fff'})`
      : (base ?? '#dfeff6')
    : calda
      ? calda
      : fruta
        ? `color-mix(in oklab, ${fruta} 55%, transparent)`
        : 'transparent'
    // Copinho de frutas (tema chocolate): copo baixo, sem líquido, só a calda escolhida
  const seco = tema === 'chocolate' && !temLiquido
  const nivel = temLiquido ? (v.extras.length ? 74 : 68) : seco ? (calda ? 10 : 0) : calda ? 34 : fruta ? 18 : 0
  // Até 3 fotos caindo no copo: cada fruta escolhida aparece
  const fotos = (v.frutas?.length ? v.frutas : v.fruta ? [v.fruta] : []).map((f) => f.img).filter((x): x is string => Boolean(x))
  const chave = fotos.join('|')
  const estilo = { '--t': `${tamanho}px`, '--cor': cor, '--nivel': `${nivel}%` } as CSSProperties
  const gas = v.liquido?.gas || modo === 'batendo'

  return (
    <div className={`cp cp--${modo} cp--${tema}${seco ? ' cp--seco' : ''}`} style={estilo} aria-hidden="true">
      <div className="cp__luz" />
      <div className="cp__sombra" />
      <div className="cp__copo">
        <div className="cp__dentro">
          <div className="cp__liquido">
            {/* Polpa: a própria foto da fruta, amassada e desfocada dentro da bebida */}
            {temLiquido && fotos[0] && <div className="cp__polpa" style={{ backgroundImage: `url("${fotos[0]}")` }} />}
            <div className="cp__superficie" />
            {modo === 'batendo' && <div className="cp__giro" />}
            {gas && (
              <div className="cp__bolhas">
                {Array.from({ length: 9 }, (_, i) => (
                  <i key={i} style={{ '--i': i } as CSSProperties} />
                ))}
              </div>
            )}
          </div>

          {temLiquido && (
            <div className="cp__gelos">
              {Array.from({ length: 7 }, (_, i) => (
                <i key={i} />
              ))}
            </div>
          )}

          {fotos.length > 0 && (
            <div className="cp__frutas" key={chave}>
              {(seco ? [0, 1, 2, 3, 4, 5, 6] : [0, 1, 2, 3]).map((i) => (
                <img key={i} src={fotos[i % fotos.length]} alt="" className={`cp__fruta cp__fruta--${i}`} draggable={false} />
              ))}
            </div>
          )}

          {v.extras.map((x, i) => (
            <Extra key={`${x.efeito}-${i}`} efeito={x.efeito} cor={x.cor} img={x.img} i={i} />
          ))}

          {tema === 'chocolate' && temLiquido && <div className="cp__calda-borda" />}
          {/* Copinho: a cobertura derramada por cima das frutas, escorrendo */}
          {seco && calda && fotos.length > 0 && <div className="cp__cobertura" style={{ '--c': calda } as CSSProperties} />}
          {/* Curvatura do copo: escurece as laterais de tudo que está dentro */}
          <div className="cp__volume" />
        </div>

        <div className="cp__vidro" />
        <div className="cp__reflexo" />
        <div className="cp__fundo" />
        {temLiquido && (
          <div className="cp__gotas">
            {GOTAS.map(([x, y, d], i) => (
              <i key={i} style={{ left: `${x}%`, top: `${y}%`, width: `${d}%` }} />
            ))}
          </div>
        )}

        {modo === 'batendo' && <div className="cp__colher" />}
        {modo === 'pronto' && temLiquido && <div className="cp__canudo" />}
        {v.fruta?.img && modo !== 'batendo' && <img src={v.fruta.img} alt="" className="cp__enfeite" key={`e-${chave}`} draggable={false} />}
      </div>

    </div>
  )
}

// Gotinhas de condensação no copo gelado (posição x, y e tamanho, em %)
const GOTAS: [number, number, number][] = [
  [12, 34, 3.2], [20, 52, 2.4], [15, 70, 3.6], [27, 82, 2.2], [70, 40, 2.6], [78, 58, 3.4],
  [72, 76, 2.4], [62, 88, 3], [38, 64, 1.8], [50, 46, 2], [84, 30, 2], [30, 30, 1.6],
]

function Extra({ efeito, cor, img, i }: { efeito: Efeito; cor?: string; img?: string; i: number }) {
  const estilo = { '--c': cor ?? '#fff', '--d': `${0.2 + i * 0.3}s` } as CSSProperties
  // Folhas e pedacinhos com foto real: poucas peças pequenas, assentadas no copo
  if (img && (efeito === 'folha' || efeito === 'pedaco'))
    return (
      <div className={`cp__fotos cp__fotos--${efeito} cp__fotos--${i % 2}`} style={estilo}>
        {(efeito === 'folha' ? [0, 1] : [0, 1, 2]).map((k) => (
          <img key={k} src={img} alt="" draggable={false} style={{ '--k': k } as CSSProperties} />
        ))}
      </div>
    )
  if (efeito === 'calda')
    return (
      <div className="cp__calda" style={estilo}>
        <i className="cp__calda-fio" />
        <i className="cp__calda-veio" />
        <i className="cp__calda-veio cp__calda-veio--2" />
      </div>
    )
  if (efeito === 'po')
    return (
      <div className="cp__po" style={estilo}>
        {Array.from({ length: 16 }, (_, k) => (
          <i key={k} style={{ '--k': k } as CSSProperties} />
        ))}
      </div>
    )
  // Folha e pedaço sem foto não são desenhados: só aparece o que é real
  return null
}
