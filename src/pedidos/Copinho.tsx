import type { CSSProperties } from 'react'
import { Logo } from '../components/Logo'
import type { Efeito, Tema, Visual } from './cardapio'

/**
 * Copo de vidro animado que mostra a bebida sendo montada.
 *  - montando: frutas caem, o líquido sobe, os adicionais escorrem
 *  - batendo:  em produção (a coqueteleira fecha o copo e bate)
 *  - pronto:   canudo
 */
export type ModoCopo = 'montando' | 'batendo' | 'pronto'

export function Copinho({
  visual: v,
  modo = 'montando',
  tema = 'refresh',
  tamanho = 180,
  palito = false,
}: {
  visual: Visual
  modo?: ModoCopo
  tema?: Tema
  tamanho?: number
  /** Fondue: as frutas vêm espetadas em palitos. */
  palito?: boolean
}) {
  // Chocolate e fondue: copinho de papel, só o topo das frutas aparece, com a calda por cima
  if (!v.liquido && tema !== 'refresh') return <CopinhoOpaco visual={v} modo={modo} tamanho={tamanho} palito={palito} />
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
    <div className={`cp cp--${modo} cp--${tema}${seco ? ' cp--seco' : ''}${temLiquido ? ' cp--liquido' : ''}`} style={estilo} aria-hidden="true">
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
              {[0, 1, 2].map((i) => (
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

        {modo === 'batendo' && !temLiquido && <div className="cp__colher" />}
        {/* Coqueteleira: desce, fecha o copo, bate e sobe de novo */}
        {modo === 'batendo' && temLiquido && (
          <div className="cp__coqueteleira">
            <i />
          </div>
        )}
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

/* ============================ Copinho opaco ============================ */

// Onde cada pedaço fica (left, top e largura em % do quadro), atrás para a frente
const LUGARES: [number, number, number][] = [
  [16, 22, 31],
  [37, 17, 31],
  [56, 22, 30],
  [26, 28, 27],
  [47, 28, 28],
]
// Fondue: palitos espetados (left em %, inclinação) e onde as frutas ficam em cada um
const PALITOS: [number, number][] = [
  [38, -9],
  [56, 8],
]

function Peca({ src, i, calda, style }: { src: string; i: number; calda: boolean; style?: CSSProperties }) {
  return (
    <span className="cpo__peca" style={{ ...style, '--i': i, '--m': `url("${src}")` } as CSSProperties}>
      <img src={src} alt="" draggable={false} />
      {/* Chocolate moldado na própria fruta: a máscara é a foto, a calda escorre de cima */}
      {calda && <i className="cpo__banho" />}
    </span>
  )
}

function CopinhoOpaco({ visual: v, modo, tamanho, palito }: { visual: Visual; modo: ModoCopo; tamanho: number; palito: boolean }) {
  const calda = v.extras.find((x) => x.efeito === 'calda')?.cor
  const fotos = (v.frutas?.length ? v.frutas : v.fruta ? [v.fruta] : []).map((f) => f.img).filter((x): x is string => Boolean(x))
  const pedacos = fotos
  const coberturas = v.extras.filter((x) => x.efeito !== 'calda')
  const estilo = { '--t': `${tamanho}px`, '--c': calda ?? '#6b3a1e' } as CSSProperties

  return (
    <div className={`cp cpo cpo--${modo}${palito ? ' cpo--palito' : ''}${calda ? ' cpo--calda' : ''}`} style={estilo} aria-hidden="true">
      <div className="cp__sombra" />
      <div className="cpo__boca" />
      {calda && <div className="cpo__poca" />}

      {palito ? (
        <div className="cpo__frutas" key={pedacos.join('|')}>
          {PALITOS.map(([x, ang], k) => {
            const meus = pedacos.filter((_, i) => i % 2 === k)
            return (
              <div key={k} className="cpo__palito" style={{ left: `${x}%`, rotate: `${ang}deg`, '--k': k } as CSSProperties}>
                <i className="cpo__vareta" />
                {(meus.length ? meus : pedacos.slice(0, 1)).slice(0, 2).map((src, i) => (
                  <Peca key={i} src={src} i={k * 2 + i} calda={Boolean(calda)} style={{ bottom: `${18 + i * 38}%` }} />
                ))}
              </div>
            )
          })}
        </div>
      ) : (
        <div className="cpo__frutas" key={pedacos.join('|')}>
          {pedacos.length > 0 &&
            LUGARES.map(([x, y, w], i) => (
              <Peca key={i} src={pedacos[i % pedacos.length]} i={i} calda={false} style={{ left: `${x}%`, top: `${y}%`, width: `${w}%` }} />
            ))}
        </div>
      )}

      {/* O chocolate enche o copinho e forma um monte; as frutas saem dele */}
      {calda && <div className="cpo__monte" />}

      {/* Coberturas: granulado, coco... sobre o chocolate */}
      {coberturas.map((x, k) =>
        x.efeito === 'po' ? (
          <div key={k} className="cpo__salpico" style={{ '--c2': x.cor ?? '#4a2a17' } as CSSProperties}>
            {Array.from({ length: 26 }, (_, j) => (
              <i
                key={j}
                style={{
                  left: `${21 + ((j * 37 + k * 11) % 58)}%`,
                  top: `${38.5 + ((j * 53 + k * 7) % 6)}%`,
                  rotate: `${j * 47}deg`,
                  animationDelay: `${1 + j * 0.03}s`,
                }}
              />
            ))}
          </div>
        ) : x.img ? (
          <div key={k} className="cpo__topo">
            {[0, 1, 2].map((j) => (
              <img key={j} src={x.img} alt="" draggable={false} style={{ left: `${24 + j * 20 + k * 6}%`, top: `${38 + ((j + k) % 2) * 3}%`, rotate: `${j * 70 - 40}deg` }} />
            ))}
          </div>
        ) : null,
      )}

      <div className="cpo__corpo">
        <Logo tone="dark" className="cpo__marca" />
      </div>
      <div className="cpo__aro" />
      {calda && <div className="cpo__escorre" />}
      {/* Em produção: o chocolate da cascata caindo no copinho */}
      {modo === 'batendo' && calda && <div className="cpo__cascata" />}
    </div>
  )
}

/* ====================== Banana sendo cortada em rodelas ====================== */

// Onde a faca corta (em % da largura da foto)
const CORTES = [27, 42, 57, 72]

/** A faca desce quatro vezes e os pedaços se afastam. */
export function BananaCortada({ src }: { src: string }) {
  const bordas = [0, ...CORTES, 100]
  return (
    <span className="bc" aria-hidden="true">
      {bordas.slice(0, -1).map((ini, k) => (
        <img
          key={k}
          src={src}
          alt=""
          draggable={false}
          className="bc__pedaco"
          style={{ clipPath: `inset(0 ${100 - bordas[k + 1]}% 0 ${ini}%)`, '--k': k - 2 } as CSSProperties}
        />
      ))}
      <i className="bc__faca" />
    </span>
  )
}
