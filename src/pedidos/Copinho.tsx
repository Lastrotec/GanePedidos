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
  const nivel = temLiquido ? (v.extras.length ? 74 : 68) : calda ? 34 : fruta && !seco ? 18 : 0
  // Até 3 fotos caindo no copo: cada fruta escolhida aparece
  const fotos = (v.frutas?.length ? v.frutas : v.fruta ? [v.fruta] : []).map((f) => f.img).filter((x): x is string => Boolean(x))
  const chave = fotos.join('|')
  const estilo = { '--t': `${tamanho}px`, '--cor': cor, '--nivel': `${nivel}%` } as CSSProperties
  const gas = v.liquido?.gas || modo === 'batendo'

  return (
    <div className={`cp cp--${modo} cp--${tema}${seco ? ' cp--seco' : ''}`} style={estilo} aria-hidden="true">
      <div className="cp__aura" />
      <div className="cp__sombra" />
      <div className="cp__copo">
        <div className="cp__dentro">
          <div className="cp__liquido">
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
              <i />
              <i />
              <i />
            </div>
          )}

          {fotos.length > 0 && (
            <div className="cp__frutas" key={chave}>
              {[0, 1, 2].map((i) => (
                <img key={i} src={fotos[i % fotos.length]} alt="" className={`cp__fruta cp__fruta--${i}`} draggable={false} />
              ))}
            </div>
          )}

          {v.extras.map((x, i) => (
            <Extra key={`${x.efeito}-${i}`} efeito={x.efeito} cor={x.cor} img={x.img} i={i} />
          ))}

          {tema === 'chocolate' && temLiquido && <div className="cp__calda-borda" />}
        </div>

        <div className="cp__vidro" />
        <div className="cp__reflexo" />
        <div className="cp__fundo" />

        {modo === 'batendo' && <div className="cp__colher" />}
        {modo === 'pronto' && temLiquido && <div className="cp__canudo" />}
        {v.fruta?.img && modo !== 'batendo' && <img src={v.fruta.img} alt="" className="cp__enfeite" key={`e-${chave}`} draggable={false} />}
      </div>

    </div>
  )
}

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
  if (efeito === 'folha')
    return (
      <div className="cp__folhas" style={estilo}>
        <i />
        <i />
      </div>
    )
  return (
    <div className="cp__pedacos" style={estilo}>
      {Array.from({ length: 5 }, (_, k) => (
        <i key={k} style={{ '--k': k } as CSSProperties} />
      ))}
    </div>
  )
}
