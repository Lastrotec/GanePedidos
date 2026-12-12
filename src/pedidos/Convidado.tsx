import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Logo } from '../components/Logo'
import { api, ErroApi } from './api'
import { prepararSom, tocarAviso } from './aviso'
import {
  descreverEscolhas,
  formatarTelefone,
  limites,
  limparTelefone,
  telefoneValido,
  visualDe,
  type EstadoFila,
  type Grupo,
  type ItemEnviado,
  type Produto,
  type StatusPedido,
  type StatusPublico,
  type Tema,
} from './cardapio'
import { Copinho } from './Copinho'
import { Confete, Fundo } from './Fundo'

const CHAVE_PEDIDO = 'gane:pedido'
const CHAVE_PERFIL = 'gane:perfil'

type Tela = 'entrada' | 'buscar' | 'montar' | 'revisar' | 'acompanhar'
interface Perfil {
  nome: string
  telefone: string
}

const lerPerfil = (): Perfil => {
  try {
    return { nome: '', telefone: '', ...JSON.parse(localStorage.getItem(CHAVE_PERFIL) ?? '{}') }
  } catch {
    return { nome: '', telefone: '' }
  }
}

export function Convidado() {
  const params = useMemo(() => new URLSearchParams(location.search), [])
  const eventoId = params.get('e')
  const mesa = (params.get('mesa') ?? '').slice(0, 12)

  const [fila, setFila] = useState<EstadoFila | null>(null)
  const [erroFila, setErroFila] = useState('')
  const [perfil, setPerfil] = useState<Perfil>(lerPerfil)
  const [pedidoId, setPedidoId] = useState<string | null>(() => localStorage.getItem(CHAVE_PEDIDO))
  const [tela, setTela] = useState<Tela>(() => (localStorage.getItem(CHAVE_PEDIDO) ? 'acompanhar' : 'entrada'))
  const [sacola, setSacola] = useState<ItemEnviado[]>([])

  useEffect(() => {
    let vivo = true
    const ler = () =>
      api
        .fila(eventoId)
        .then((f) => {
          if (!vivo) return
          setFila(f)
          setErroFila('')
        })
        .catch((e) => vivo && setErroFila(e instanceof ErroApi ? e.message : 'Sem conexão.'))
    ler()
    const t = window.setInterval(ler, 20000)
    return () => {
      vivo = false
      window.clearInterval(t)
    }
  }, [eventoId])

  const tema: Tema = fila?.evento?.tema ?? 'refresh'
  useEffect(() => {
    document.documentElement.dataset.tema = tema
  }, [tema])

  const acompanhar = (id: string) => {
    localStorage.setItem(CHAVE_PEDIDO, id)
    setPedidoId(id)
    setSacola([])
    setTela('acompanhar')
  }
  const novoPedido = useCallback(() => {
    localStorage.removeItem(CHAVE_PEDIDO)
    setPedidoId(null)
    setTela('montar')
  }, [])

  const salvarPerfil = (p: Perfil) => {
    localStorage.setItem(CHAVE_PERFIL, JSON.stringify(p))
    setPerfil(p)
  }

  let conteudo: React.ReactNode
  if (tela === 'acompanhar' && pedidoId) {
    conteudo = <Acompanhar id={pedidoId} tema={tema} onNovo={novoPedido} />
  } else if (!fila) {
    conteudo = <div className="pd-carregando">{erroFila || <span className="pd-gira" />}</div>
  } else if (!fila.evento) {
    conteudo = (
      <Aviso titulo="Pedidos fechados" texto="Este evento não está recebendo pedidos pelo QR Code agora. Fale com o garçom no carrinho." />
    )
  } else if (tela === 'buscar') {
    conteudo = <Buscar eventoId={fila.evento.id} telefone={perfil.telefone} onAchou={acompanhar} onVoltar={() => setTela('entrada')} />
  } else if (tela === 'montar') {
    conteudo = (
      <Montar
        produtos={fila.produtos}
        tema={tema}
        pausado={fila.pausado}
        onVoltar={() => setTela(sacola.length ? 'revisar' : 'entrada')}
        onPronto={(item) => {
          setSacola((s) => [...s, item].slice(0, limites.maxItensPorPedido))
          setTela('revisar')
        }}
      />
    )
  } else if (tela === 'revisar') {
    conteudo = (
      <Revisar
        produtos={fila.produtos}
        sacola={sacola}
        perfil={perfil}
        eventoId={fila.evento.id}
        mesa={mesa}
        tema={tema}
        onRemover={(i) => setSacola((s) => s.filter((_, j) => j !== i))}
        onMais={() => setTela('montar')}
        onEditarPerfil={() => setTela('entrada')}
        onEnviado={acompanhar}
      />
    )
  } else {
    conteudo = (
      <Entrada
        fila={fila}
        perfil={perfil}
        tema={tema}
        onContinuar={(p) => {
          salvarPerfil(p)
          prepararSom()
          setTela(sacola.length ? 'revisar' : 'montar')
        }}
        onBuscar={() => setTela('buscar')}
      />
    )
  }

  return (
    <div className={`gx gx--${tema}`}>
      <Fundo tema={tema} />
      <div className="gx__palco" key={tela}>
        {conteudo}
      </div>
    </div>
  )
}

function Aviso({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <main className="gx-tela gx-centro">
      <Logo tone="dark" className="gx-logo" />
      <h1 className="gx-titulo">{titulo}</h1>
      <p className="gx-texto">{texto}</p>
    </main>
  )
}

/* =============================== Entrada =============================== */

function Entrada({
  fila,
  perfil,
  tema,
  onContinuar,
  onBuscar,
}: {
  fila: EstadoFila
  perfil: Perfil
  tema: Tema
  onContinuar: (p: Perfil) => void
  onBuscar: () => void
}) {
  const [nome, setNome] = useState(perfil.nome)
  const [tel, setTel] = useState(formatarTelefone(perfil.telefone))
  const [tocado, setTocado] = useState(false)
  const telLimpo = limparTelefone(tel)
  const ok = nome.trim().length >= 2 && telefoneValido(telLimpo)

  // Copinho de vitrine: troca de fruta sozinho
  const vitrine = useMemo(() => {
    const p = fila.produtos.find((x) => x.grupos.length)
    if (!p) return []
    const gf = p.grupos.find((g) => g.tipo === 'fruta')
    const gl = p.grupos.find((g) => g.tipo === 'liquido')
    return (gf?.opcoes ?? []).slice(0, 6).map((f, i) =>
      visualDe(p, { [gf!.id]: [f.id], ...(gl ? { [gl.id]: [gl.opcoes[i % gl.opcoes.length].id] } : {}) }),
    )
  }, [fila.produtos])
  const [iv, setIv] = useState(0)
  useEffect(() => {
    if (vitrine.length < 2) return
    const t = window.setInterval(() => setIv((n) => (n + 1) % vitrine.length), 2600)
    return () => window.clearInterval(t)
  }, [vitrine.length])

  const destaque = fila.produtos[0]

  return (
    <main className="gx-tela gx-entrada">
      <header className="gx-topo">
        <Logo tone="dark" className="gx-logo" />
        <span className="gx-evento">{fila.evento?.nome}</span>
      </header>

      <div className="gx-hero">
        {vitrine.length ? (
          <Copinho visual={vitrine[iv]} tema={tema} tamanho={190} />
        ) : destaque ? (
          <img className="gx-hero__foto" src={destaque.img} alt="" />
        ) : null}
      </div>

      <h1 className="gx-titulo gx-titulo--grande">
        {tema === 'chocolate' ? (
          <>
            Seu pedido,
            <br />
            <em>sem fila.</em>
          </>
        ) : (
          <>
            Sua Aroska,
            <br />
            <em>sem fila.</em>
          </>
        )}
      </h1>

      <form
        className="gx-form"
        onSubmit={(e) => {
          e.preventDefault()
          setTocado(true)
          if (ok) onContinuar({ nome: nome.trim(), telefone: telLimpo })
        }}
      >
        <label className="gx-campo">
          <span>Seu nome</span>
          <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={30} autoComplete="given-name" placeholder="Como te chamamos?" />
        </label>
        <label className={`gx-campo${tocado && !telefoneValido(telLimpo) ? ' is-erro' : ''}`}>
          <span>WhatsApp</span>
          <input
            value={tel}
            onChange={(e) => setTel(formatarTelefone(e.target.value))}
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="(71) 99999-9999"
          />
        </label>
        <p className="gx-nota">Você recebe o aviso no WhatsApp quando o pedido ficar pronto.</p>
        <button className="gx-btn" type="submit" disabled={fila.pausado}>
          {fila.pausado ? 'Muitos pedidos agora, aguarde' : 'Começar'}
          {!fila.pausado && <Seta />}
        </button>
        <button type="button" className="gx-link" onClick={onBuscar}>
          Já fiz meu pedido
        </button>
      </form>
    </main>
  )
}

const Seta = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
const Voltar = ({ onClick }: { onClick: () => void }) => (
  <button type="button" className="gx-voltar" onClick={onClick} aria-label="Voltar">
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </button>
)

/* =============================== Buscar ================================ */

function Buscar({ eventoId, telefone, onAchou, onVoltar }: { eventoId: string; telefone: string; onAchou: (id: string) => void; onVoltar: () => void }) {
  const [tel, setTel] = useState(formatarTelefone(telefone))
  const [res, setRes] = useState<{ id: string; codigo: string; status: StatusPedido }[] | null>(null)
  const [erro, setErro] = useState('')
  const [buscando, setBuscando] = useState(false)

  const buscar = async () => {
    setErro('')
    setBuscando(true)
    try {
      const r = await api.meusPedidos(limparTelefone(tel), eventoId)
      if (r.pedidos.length === 1) return onAchou(r.pedidos[0].id)
      setRes(r.pedidos)
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Erro ao buscar.')
    } finally {
      setBuscando(false)
    }
  }

  return (
    <main className="gx-tela gx-buscar">
      <header className="gx-barra">
        <Voltar onClick={onVoltar} />
      </header>
      <h1 className="gx-titulo">Acompanhar pedido</h1>
      <p className="gx-texto">Digite o WhatsApp que você usou no pedido.</p>
      <form
        className="gx-form"
        onSubmit={(e) => {
          e.preventDefault()
          void buscar()
        }}
      >
        <label className="gx-campo">
          <span>WhatsApp</span>
          <input value={tel} onChange={(e) => setTel(formatarTelefone(e.target.value))} inputMode="tel" placeholder="(71) 99999-9999" autoFocus />
        </label>
        {erro && <p className="gx-erro">{erro}</p>}
        <button className="gx-btn" type="submit" disabled={buscando || !telefoneValido(limparTelefone(tel))}>
          {buscando ? 'Procurando…' : 'Procurar'}
        </button>
      </form>
      {res && res.length === 0 && <p className="gx-texto gx-vazio">Nenhum pedido em aberto com esse número.</p>}
      {res && res.length > 1 && (
        <div className="gx-achados">
          {res.map((p) => (
            <button key={p.id} type="button" className="gx-achado" onClick={() => onAchou(p.id)}>
              <span className="gx-codigo gx-codigo--p">{p.codigo}</span>
              <span>{p.status === 'pronto' ? 'Pronto para retirar' : 'Em preparo'}</span>
              <Seta />
            </button>
          ))}
        </div>
      )}
    </main>
  )
}

/* =============================== Montar ================================ */

function Montar({
  produtos,
  tema,
  pausado,
  onVoltar,
  onPronto,
}: {
  produtos: Produto[]
  tema: Tema
  pausado: boolean
  onVoltar: () => void
  onPronto: (item: ItemEnviado) => void
}) {
  const montavel = produtos.filter((p) => p.grupos.length)
  const escolherProduto = !(produtos.length === 1 && montavel.length === 1)
  const [produto, setProduto] = useState<Produto | null>(escolherProduto ? null : produtos[0])
  const [escolhas, setEscolhas] = useState<Record<string, string[]>>({})
  const [passo, setPasso] = useState(0)

  const grupos = produto?.grupos ?? []
  const passos: ('produto' | Grupo)[] = [...(escolherProduto ? (['produto'] as const) : []), ...grupos]
  const atual = passos[passo]
  const visual = produto && grupos.length ? visualDe(produto, escolhas) : undefined
  const completo = (g: Grupo) => (escolhas[g.id]?.length ?? 0) >= g.min

  const avancar = (prox = passo + 1) => {
    if (prox >= passos.length) {
      if (produto) onPronto({ produtoId: produto.id, escolhas })
      return
    }
    setPasso(prox)
  }
  const voltar = () => (passo === 0 ? onVoltar() : setPasso(passo - 1))

  const tocar = (g: Grupo, id: string) => {
    const atualIds = escolhas[g.id] ?? []
    let novo: string[]
    if (atualIds.includes(id)) novo = atualIds.filter((x) => x !== id)
    else if (g.max === 1) novo = [id]
    else if (atualIds.length >= g.max) return
    else novo = [...atualIds, id]
    setEscolhas((e) => ({ ...e, [g.id]: novo }))
    if (g.max === 1 && !atualIds.includes(id)) window.setTimeout(() => avancar(), g.tipo === 'fruta' ? 900 : 1000)
  }

  // Deslizar com o dedo: direita volta, esquerda avança (se o passo estiver completo)
  const toque = useRef<{ x: number; y: number } | null>(null)
  const aoTocar = (e: React.TouchEvent) => (toque.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })
  const aoSoltar = (e: React.TouchEvent) => {
    if (!toque.current) return
    const dx = e.changedTouches[0].clientX - toque.current.x
    const dy = e.changedTouches[0].clientY - toque.current.y
    toque.current = null
    if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx)) return
    if ((e.target as HTMLElement).closest('.gx-carrossel')) return
    if (dx > 0) voltar()
    else if (atual !== 'produto' && atual && completo(atual)) avancar()
  }

  return (
    <main className="gx-tela gx-montar" onTouchStart={aoTocar} onTouchEnd={aoSoltar}>
      <header className="gx-barra">
        <Voltar onClick={voltar} />
        <div className="gx-progresso" aria-label={`Passo ${passo + 1} de ${passos.length}`}>
          {passos.map((_, i) => (
            <span key={i} className={i < passo ? 'is-feito' : i === passo ? 'is-atual' : ''} />
          ))}
        </div>
      </header>

      <div className="gx-copo">
        {visual ? <Copinho visual={visual} tema={tema} tamanho={170} /> : <div className="gx-copo__vazio" />}
      </div>

      {pausado && <p className="gx-alerta">Muitos pedidos agora. Você pode montar, mas o envio pode demorar.</p>}

      <div className="gx-trilho" style={{ transform: `translateX(-${passo * 100}%)` }}>
        {passos.map((p, i) => (
          <section key={i} className={`gx-passo${i === passo ? ' is-atual' : ''}`} aria-hidden={i !== passo}>
            {p === 'produto' ? (
              <>
                <h2 className="gx-passo__titulo">O que vai ser?</h2>
                <div className="gx-carrossel gx-carrossel--produtos">
                  {produtos.map((pr) => (
                    <button
                      key={pr.id}
                      type="button"
                      className={`gx-produto${produto?.id === pr.id ? ' is-on' : ''}`}
                      tabIndex={i === passo ? 0 : -1}
                      onClick={() => {
                        if (!pr.grupos.length) return onPronto({ produtoId: pr.id, escolhas: {} })
                        setProduto(pr)
                        setEscolhas({})
                        window.setTimeout(() => setPasso(1), 250)
                      }}
                    >
                      <img src={pr.img} alt="" />
                      <strong>{pr.nome}</strong>
                      <span>{pr.descricao}</span>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <PassoGrupo g={p} produto={produto!} escolhas={escolhas[p.id] ?? []} ativo={i === passo} onTocar={(id) => tocar(p, id)} onSeguir={() => avancar()} ultimo={i === passos.length - 1} />
            )}
          </section>
        ))}
      </div>
    </main>
  )
}

const TITULOS: Record<string, string> = {
  fruta: 'Escolha a fruta',
  liquido: 'Agora a base',
  extra: 'Quer turbinar?',
}

function PassoGrupo({
  g,
  produto,
  escolhas,
  ativo,
  ultimo,
  onTocar,
  onSeguir,
}: {
  g: Grupo
  produto: Produto
  escolhas: string[]
  ativo: boolean
  ultimo: boolean
  onTocar: (id: string) => void
  onSeguir: () => void
}) {
  const tab = ativo ? 0 : -1
  return (
    <>
      <h2 className="gx-passo__titulo">{TITULOS[g.tipo] ?? g.titulo}</h2>
      <p className="gx-passo__ajuda">{g.tipo === 'fruta' ? 'Deslize para o lado e toque na sua' : g.ajuda}</p>

      {g.tipo === 'fruta' && (
        <div className="gx-carrossel">
          {g.opcoes.map((o) => (
            <button key={o.id} type="button" tabIndex={tab} className={`gx-fruta${escolhas.includes(o.id) ? ' is-on' : ''}`} style={{ ['--c' as string]: o.cor ?? '#ffb627' }} onClick={() => onTocar(o.id)}>
              {o.img && <img src={o.img} alt="" draggable={false} />}
              <span>{o.nome}</span>
            </button>
          ))}
        </div>
      )}

      {g.tipo === 'liquido' && (
        <div className="gx-liquidos">
          {g.opcoes.map((o) => (
            <button key={o.id} type="button" tabIndex={tab} className={`gx-liquido${escolhas.includes(o.id) ? ' is-on' : ''}`} style={{ ['--c' as string]: o.cor ?? '#d7eef8' }} onClick={() => onTocar(o.id)}>
              <span className={`gx-copinho-mini${o.gas ? ' tem-gas' : ''}`}>
                <i />
              </span>
              <strong>{o.nome}</strong>
            </button>
          ))}
        </div>
      )}

      {g.tipo === 'extra' && (
        <>
          <div className="gx-extras">
            {g.opcoes.map((o) => {
              const on = escolhas.includes(o.id)
              return (
                <button
                  key={o.id}
                  type="button"
                  tabIndex={tab}
                  className={`gx-extra${on ? ' is-on' : ''}`}
                  disabled={!on && escolhas.length >= g.max}
                  style={{ ['--c' as string]: o.cor ?? '#fff' }}
                  onClick={() => onTocar(o.id)}
                >
                  {o.img ? <img src={o.img} alt="" /> : <span className={`gx-icone gx-icone--${o.efeito ?? 'pedaco'}`} />}
                  <span>{o.nome}</span>
                  <span className="gx-extra__check" aria-hidden="true" />
                </button>
              )
            })}
          </div>
          <button className="gx-btn" type="button" tabIndex={tab} onClick={onSeguir}>
            {escolhas.length ? (ultimo ? 'Pronto, adicionar' : 'Continuar') : 'Sem adicionais'}
            <Seta />
          </button>
        </>
      )}

      {g.tipo !== 'extra' && g.max > 1 && (
        <button className="gx-btn" type="button" tabIndex={tab} disabled={escolhas.length < g.min} onClick={onSeguir}>
          Continuar <Seta />
        </button>
      )}
      <span className="gx-sr">{produto.nome}</span>
    </>
  )
}

/* =============================== Revisar =============================== */

function Revisar({
  produtos,
  sacola,
  perfil,
  eventoId,
  mesa,
  tema,
  onRemover,
  onMais,
  onEditarPerfil,
  onEnviado,
}: {
  produtos: Produto[]
  sacola: ItemEnviado[]
  perfil: Perfil
  eventoId: string
  mesa: string
  tema: Tema
  onRemover: (i: number) => void
  onMais: () => void
  onEditarPerfil: () => void
  onEnviado: (id: string) => void
}) {
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')

  const enviar = async () => {
    setErro('')
    setEnviando(true)
    prepararSom()
    try {
      const r = await api.criar({ e: eventoId, nome: perfil.nome, telefone: perfil.telefone, mesa, itens: sacola })
      onEnviado(r.id)
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Algo deu errado. Tente de novo.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="gx-tela gx-revisar">
      <header className="gx-barra">
        <Voltar onClick={onMais} />
        <span className="gx-barra__titulo">Seu pedido</span>
      </header>

      {sacola.length === 0 && <p className="gx-texto gx-vazio">Seu pedido está vazio.</p>}

      <ul className="gx-sacola">
        {sacola.map((it, i) => {
          const p = produtos.find((x) => x.id === it.produtoId)
          if (!p) return null
          return (
            <li key={i} className="gx-item" style={{ animationDelay: `${i * 80}ms` }}>
              <div className="gx-item__copo">{p.grupos.length ? <Copinho visual={visualDe(p, it.escolhas)} tema={tema} tamanho={64} /> : <img src={p.img} alt="" />}</div>
              <div className="gx-item__txt">
                <strong>{p.nome}</strong>
                <span>{descreverEscolhas(p, it.escolhas).join(' · ')}</span>
              </div>
              <button type="button" className="gx-item__x" aria-label={`Remover ${p.nome}`} onClick={() => onRemover(i)}>
                ×
              </button>
            </li>
          )
        })}
      </ul>

      {sacola.length < limites.maxItensPorPedido && (
        <button type="button" className="gx-mais" onClick={onMais}>
          + Mais uma
        </button>
      )}

      <div className="gx-rodape">
        <button type="button" className="gx-quem" onClick={onEditarPerfil}>
          <span>Para</span>
          <strong>
            {perfil.nome} · {formatarTelefone(perfil.telefone)}
          </strong>
          <em>Editar</em>
        </button>
        {erro && <p className="gx-erro">{erro}</p>}
        <button className="gx-btn" type="button" disabled={enviando || !sacola.length} onClick={enviar}>
          {enviando ? 'Enviando…' : `Enviar pedido · ${sacola.length} ${sacola.length === 1 ? 'item' : 'itens'}`}
        </button>
      </div>
    </main>
  )
}

/* ============================== Acompanhar ============================= */

const ETAPAS: { id: StatusPedido; nome: string }[] = [
  { id: 'novo', nome: 'Recebido' },
  { id: 'novo', nome: 'Preparando' },
  { id: 'pronto', nome: 'Pronto' },
]

function Acompanhar({ id, tema, onNovo }: { id: string; tema: Tema; onNovo: () => void }) {
  const [p, setP] = useState<StatusPublico | null>(null)
  const [erro, setErro] = useState('')
  const anterior = useRef<string | null>(null)

  const ler = useCallback(async () => {
    try {
      const s = await api.status(id)
      setErro('')
      setP(s)
      if (anterior.current === 'novo' && s.status === 'pronto') tocarAviso(3)
      anterior.current = s.status
    } catch (e) {
      if (e instanceof ErroApi && e.status === 404) onNovo()
      else setErro('Sem conexão… tentando de novo.')
    }
  }, [id, onNovo])

  useEffect(() => {
    void ler()
    const t = window.setInterval(ler, 4000)
    const aoVoltar = () => !document.hidden && void ler()
    document.addEventListener('visibilitychange', aoVoltar)
    return () => {
      window.clearInterval(t)
      document.removeEventListener('visibilitychange', aoVoltar)
    }
  }, [ler])

  useEffect(() => {
    const original = document.title
    if (p?.status !== 'pronto') return
    let alt = false
    const t = window.setInterval(() => {
      alt = !alt
      document.title = alt ? 'Seu pedido está pronto!' : `Retire o pedido ${p.codigo}`
    }, 1500)
    return () => {
      window.clearInterval(t)
      document.title = original
    }
  }, [p?.status, p?.codigo])

  if (!p) return <div className="gx-carregando">{erro || <span className="pd-gira" />}</div>

  const primeiro = p.itens.find((l) => l.visual)
  const pronto = p.status === 'pronto'
  const etapa = p.status === 'novo' ? 1 : pronto ? 2 : 3

  if (p.status === 'entregue' || p.status === 'cancelado') {
    return (
      <main className="gx-tela gx-centro gx-fim">
        <Logo tone="dark" className="gx-logo" />
        <h1 className="gx-titulo">{p.status === 'entregue' ? `Bom proveito, ${p.nome.split(' ')[0]}!` : 'Pedido cancelado'}</h1>
        <p className="gx-texto">{p.status === 'entregue' ? 'Que tal mais uma?' : 'Fale com o garçom no carrinho se precisar.'}</p>
        <button className="gx-btn" type="button" onClick={onNovo}>
          Fazer novo pedido <Seta />
        </button>
      </main>
    )
  }

  return (
    <main className={`gx-tela gx-acomp${pronto ? ' is-pronto' : ''}`}>
      {pronto && <Confete />}
      <header className="gx-topo">
        <Logo tone="dark" className="gx-logo" />
      </header>

      <div className="gx-acomp__copo">
        {primeiro?.visual ? (
          <Copinho visual={primeiro.visual} modo={pronto ? 'pronto' : 'batendo'} tema={tema} tamanho={190} />
        ) : (
          <img className={`gx-acomp__foto${pronto ? '' : ' is-batendo'}`} src={p.itens[0]?.img} alt="" />
        )}
      </div>

      <p className="gx-rotulo">{pronto ? 'Pronto! Retire com o código' : 'Seu código'}</p>
      <p className="gx-codigo" aria-label={`Código ${p.codigo.split('').join(' ')}`}>
        {p.codigo.split('').map((l, i) => (
          <span key={i} style={{ animationDelay: `${i * 0.12}s` }}>
            {l}
          </span>
        ))}
      </p>

      <ol className="gx-etapas">
        {ETAPAS.map((e, i) => (
          <li key={i} className={i < etapa ? 'is-feito' : i === etapa ? 'is-atual' : ''}>
            <span className="gx-etapas__ponto" />
            {e.nome}
          </li>
        ))}
      </ol>

      {pronto ? (
        <p className="gx-texto gx-destaque">Vá até o carrinho da Ganê e mostre o código {p.codigo}.</p>
      ) : (
        <>
          <p className="gx-texto gx-destaque">
            {p.naFrente === 0 ? 'Você é o próximo!' : `${p.naFrente} ${p.naFrente === 1 ? 'pedido' : 'pedidos'} na sua frente`}
          </p>
          {p.avisoWhats && <p className="gx-whats">Fique atento: você vai receber o aviso no WhatsApp.</p>}
          <p className="gx-nota">Pode curtir a festa. Se deixar esta página aberta, ela também toca e vibra.</p>
        </>
      )}

      <ul className="gx-resumo">
        {p.itens.map((l, i) => (
          <li key={i}>
            <strong>
              {l.qtd}× {l.nome}
            </strong>
            {l.detalhes.length > 0 && <span>{l.detalhes.join(' · ')}</span>}
          </li>
        ))}
      </ul>
      {erro && <p className="gx-erro">{erro}</p>}
    </main>
  )
}
