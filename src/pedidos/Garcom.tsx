import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Logo } from '../components/Logo'
import { api, ErroApi } from './api'
import { prepararSom, tocarAviso } from './aviso'
import { chaveItens, descreverParaAviso, levaNaMesa, telefoneInternacional, type Evento, type LinhaPedido, type Pedido, type Produto, type StatusPedido } from './cardapio'

/** Nome curto do item: a opção pronta, ou as escolhas principais ("Morango + Sprite"). */
const tituloLinha = (l: LinhaPedido) => l.pronto ?? (l.detalhes.length ? l.detalhes.filter((d) => !d.startsWith('+')).join(' + ') || l.nome : l.nome)
import { EditorCardapio } from './EditorCardapio'
import { InstalarApp } from './Instalar'

const CHAVE_PIN = 'gane:pin'
const CHAVE_EVENTO = 'gane:evento-garcom'
/** Filtro de produto deste aparelho, por evento (ex.: a equipe do fondue só vê fondue). */
const chaveFiltro = (evento: string) => `gane:filtro-garcom:${evento}`

/** Tela de PIN compartilhada pelo painel do garçom e pelo /admin. */
export function Entrar({ titulo, onEntrou }: { titulo: string; onEntrou: (pin: string) => void }) {
  const [pin, setPin] = useState('')
  const [erro, setErro] = useState('')
  const [entrando, setEntrando] = useState(false)
  const tentou = useRef(false)

  const entrar = useCallback(
    async (valor: string) => {
      setErro('')
      setEntrando(true)
      prepararSom()
      try {
        await api.admin(valor)
        localStorage.setItem(CHAVE_PIN, valor)
        onEntrou(valor)
      } catch (e) {
        if (e instanceof ErroApi && e.status === 401) localStorage.removeItem(CHAVE_PIN)
        setErro(e instanceof ErroApi ? e.message : 'Erro ao entrar.')
      } finally {
        setEntrando(false)
      }
    },
    [onEntrou],
  )

  // PIN já salvo neste aparelho: entra direto
  useEffect(() => {
    const salvo = localStorage.getItem(CHAVE_PIN)
    if (salvo && !tentou.current) {
      tentou.current = true
      void entrar(salvo)
    }
  }, [entrar])

  return (
    <div className="gc gc-login">
      <form
        className="gc-login__caixa"
        onSubmit={(e) => {
          e.preventDefault()
          void entrar(pin)
        }}
      >
        <Logo className="gc-login__logo" />
        <h1>{titulo}</h1>
        <input value={pin} onChange={(e) => setPin(e.target.value)} inputMode="numeric" type="password" placeholder="PIN" aria-label="PIN" autoFocus />
        {erro && <p className="gc-erro">{erro}</p>}
        <button className="gc-btn gc-btn--escuro" type="submit" disabled={entrando || !pin}>
          {entrando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </div>
  )
}

export function Garcom() {
  const [pin, setPin] = useState<string | null>(null)
  useEffect(() => {
    document.title = 'Pedidos · Ganê'
  }, [])
  if (!pin) return <Entrar titulo="Painel de pedidos" onEntrou={setPin} />
  return <Quadro pin={pin} onSair={() => setPin(null)} />
}

/* ================================ Kanban ================================ */

type Coluna = 'novo' | 'preparando' | 'pronto'
const COLUNAS: { id: Coluna; nome: string; acao: string; proximo: StatusPedido }[] = [
  { id: 'novo', nome: 'Novos', acao: 'Começar', proximo: 'preparando' },
  { id: 'preparando', nome: 'Preparando', acao: 'Pronto', proximo: 'pronto' },
  { id: 'pronto', nome: 'Prontos', acao: 'Entregue', proximo: 'entregue' },
]
const NOME_STATUS: Record<StatusPedido, string> = { novo: 'Novos', preparando: 'Preparando', pronto: 'Prontos', entregue: 'Entregue', cancelado: 'Cancelado' }

const minutos = (desde: number) => Math.max(0, Math.floor((Date.now() - desde) / 60000))

interface Desfazer {
  pedido: Pedido
  de: StatusPedido
  para: StatusPedido
}

function Quadro({ pin, onSair }: { pin: string; onSair: () => void }) {
  const [eventos, setEventos] = useState<Evento[]>([])
  const [catalogo, setCatalogo] = useState<Produto[]>([])
  const [eventoId, setEventoId] = useState<string | null>(() => new URLSearchParams(location.search).get('e') ?? localStorage.getItem(CHAVE_EVENTO))
  const [pedidos, setPedidos] = useState<Pedido[]>([])
  const [evento, setEvento] = useState<Evento | null>(null)
  const [whatsAuto, setWhatsAuto] = useState(false)
  const [erro, setErro] = useState('')
  const [novos, setNovos] = useState<Set<string>>(new Set())
  const [saindo, setSaindo] = useState<Set<string>>(new Set())
  const [desfazer, setDesfazer] = useState<Desfazer | null>(null)
  const [menu, setMenu] = useState<string | null>(null)
  const [painel, setPainel] = useState<'cardapio' | 'opcoes' | null>(null)
  const [coluna, setColuna] = useState<Coluna>('novo')
  const [filtro, setFiltro] = useState<string | null>(null)
  const filtroRef = useRef<string | null>(null)
  filtroRef.current = filtro
  const vistos = useRef<Set<string> | null>(null)
  const vistosCancel = useRef<Set<string> | null>(null)
  const timerDesfazer = useRef(0)
  const trilho = useRef<HTMLDivElement>(null)
  const [, forcar] = useState(0)
  // Polling: nunca duas leituras ao mesmo tempo, e leitura antiga não desfaz um toque recente.
  const lendo = useRef(false)
  const versao = useRef(0)

  useEffect(() => {
    api
      .admin(pin)
      .then((r) => {
        setEventos(r.eventos)
        setCatalogo(r.catalogo)
        setEventoId((id) => (id && r.eventos.some((e) => e.id === id && e.ativo) ? id : (r.eventos.find((e) => e.ativo)?.id ?? null)))
      })
      .catch(() => {})
  }, [pin])

  const ler = useCallback(async () => {
    if (!eventoId || lendo.current) return
    lendo.current = true
    const v = versao.current
    try {
      const r = await api.listar(pin, eventoId)
      // Alguém tocou num card enquanto a lista vinha: descarta, a próxima leitura já vem certa.
      if (v !== versao.current) return
      setErro('')
      setPedidos(r.pedidos)
      setEvento(r.evento)
      setWhatsAuto(r.whatsAutomatico)
      const doFiltro = (p: Pedido) => !filtroRef.current || p.itens.some((l) => l.produtoId === filtroRef.current)
      const chegaram = r.pedidos.filter((p) => p.status === 'novo' && vistos.current && !vistos.current.has(p.id) && doFiltro(p))
      if (chegaram.length) {
        tocarAviso(1)
        setNovos(new Set(chegaram.map((p) => p.id)))
        window.setTimeout(() => setNovos(new Set()), 4000)
      }
      const cancelaram = r.pedidos.filter((p) => p.sobra === 'pendente' && vistosCancel.current && !vistosCancel.current.has(p.id) && doFiltro(p))
      if (cancelaram.length) tocarAviso(1)
      vistosCancel.current = new Set(r.pedidos.filter((p) => p.sobra === 'pendente').map((p) => p.id))
      vistos.current = new Set(r.pedidos.map((p) => p.id))
    } catch (e) {
      if (e instanceof ErroApi && e.status === 401) onSair()
      else setErro('Sem conexão. Tentando de novo…')
    } finally {
      lendo.current = false
    }
  }, [pin, eventoId, onSair])

  useEffect(() => {
    if (!eventoId) return
    localStorage.setItem(CHAVE_EVENTO, eventoId)
    setFiltro(localStorage.getItem(chaveFiltro(eventoId)))
    vistos.current = null
    void ler()
    const t = window.setInterval(() => {
      if (!document.hidden) void ler()
    }, 3000)
    const relogio = window.setInterval(() => forcar((n) => n + 1), 15000)
    return () => {
      window.clearInterval(t)
      window.clearInterval(relogio)
    }
  }, [ler, eventoId])

  const mover = async (p: Pedido, para: StatusPedido, comDesfazer = true) => {
    setMenu(null)
    versao.current++
    setSaindo((s) => new Set(s).add(p.id))
    // Otimista: o card já pula de coluna
    window.setTimeout(() => {
      setPedidos((lista) => (para === 'entregue' || para === 'cancelado' ? lista.filter((x) => x.id !== p.id) : lista.map((x) => (x.id === p.id ? { ...x, status: para } : x))))
      setSaindo((s) => {
        const n = new Set(s)
        n.delete(p.id)
        return n
      })
    }, 160)
    try {
      await api.mudar(pin, p.id, { status: para })
      versao.current++
      if (comDesfazer) {
        window.clearTimeout(timerDesfazer.current)
        setDesfazer({ pedido: p, de: p.status, para })
        timerDesfazer.current = window.setTimeout(() => setDesfazer(null), 6000)
      }
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Erro ao atualizar.')
    }
    void ler()
  }

  const voltarAtras = async () => {
    if (!desfazer) return
    const { pedido, de } = desfazer
    setDesfazer(null)
    versao.current++
    try {
      await api.mudar(pin, pedido.id, { status: de })
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Não deu para desfazer.')
    }
    void ler()
  }

  const avisarWhats = async (p: Pedido) => {
    const nome = p.nome.split(' ')[0]
    // Convidado que pediu em inglês recebe em inglês
    const en = p.idioma === 'en'
    const pedido = descreverParaAviso(p.itens, en ? 'en' : 'pt')
    const mesa = levaNaMesa(evento, p.mesa)
    const texto = en
      ? mesa
        ? `Hi *${nome}*! Your order of *${pedido}* is ready and a waiter will bring it to table ${p.mesa}.`
        : `Hi *${nome}*! Your order of *${pedido}* is ready for pickup. Order code: *${p.codigo}*. Show it at the Ganê counter.`
      : mesa
        ? `Olá, *${nome}*! Seu pedido de *${pedido}* está pronto e o garçom vai levar até a mesa ${p.mesa}.`
        : `Olá, *${nome}*! Seu pedido de *${pedido}* está pronto para retirada. Código do pedido: *${p.codigo}*. Apresente no balcão da Ganê.`
    window.open(`https://wa.me/${telefoneInternacional(p.telefone)}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener')
    await api.mudar(pin, p.id, { avisadoWhats: true }).catch(() => {})
    void ler()
  }

  const alternarMesa = async () => {
    if (!evento) return
    try {
      const r = await api.fila_(pin, { e: evento.id, naMesa: !evento.naMesa })
      setEvento(r.evento)
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Erro.')
    }
  }

  const alternarPausa = async () => {
    if (!evento) return
    try {
      const r = await api.fila_(pin, { e: evento.id, pausado: !evento.pausado })
      setEvento(r.evento)
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Erro.')
    }
  }

  // Produtos ligados no evento: com mais de um, cada aparelho pode ver só o seu
  const produtosDoEvento = useMemo(() => (evento ? catalogo.filter((pr) => !evento.desligados.includes(pr.id)) : []), [catalogo, evento])
  const filtroAtivo = filtro && produtosDoEvento.some((pr) => pr.id === filtro) ? filtro : null
  const escolherFiltro = (id: string | null) => {
    setFiltro(id)
    if (!eventoId) return
    if (id) localStorage.setItem(chaveFiltro(eventoId), id)
    else localStorage.removeItem(chaveFiltro(eventoId))
  }
  const visiveis = useMemo(() => (filtroAtivo ? pedidos.filter((p) => p.itens.some((l) => l.produtoId === filtroAtivo)) : pedidos), [pedidos, filtroAtivo])

  const porColuna = useMemo(() => {
    const m: Record<Coluna, Pedido[]> = { novo: [], preparando: [], pronto: [] }
    for (const p of visiveis) if (p.status in m) m[p.status as Coluna].push(p)
    m.pronto.sort((a, b) => (a.prontoEm ?? 0) - (b.prontoEm ?? 0))
    return m
  }, [visiveis])

  const ativos = eventos.filter((e) => e.ativo)

  // Cancelados pelo convidado depois de começar: garçom decide; reaproveitados viram sobra
  const pendentes = visiveis.filter((p) => p.sobra === 'pendente')
  const sobras = visiveis.filter((p) => p.sobra === 'sobra')
  const sobraPara = (p: Pedido) => sobras.find((s) => chaveItens(s.itens) === chaveItens(p.itens))

  const decidir = async (p: Pedido, sobra: 'sobra' | 'descartado') => {
    versao.current++
    setPedidos((l) => (sobra === 'descartado' ? l.filter((x) => x.id !== p.id) : l.map((x) => (x.id === p.id ? { ...x, sobra } : x))))
    try {
      await api.mudar(pin, p.id, { sobra })
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Erro ao atualizar.')
    }
    versao.current++
    void ler()
  }
  const usarSobra = async (p: Pedido, s: Pedido) => {
    versao.current++
    setPedidos((l) => l.filter((x) => x.id !== s.id).map((x) => (x.id === p.id ? { ...x, status: 'pronto', prontoEm: Date.now() } : x)))
    try {
      await api.mudar(pin, p.id, { usarSobra: s.id })
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Erro ao usar a sobra.')
    }
    versao.current++
    void ler()
  }

  // Celular: as abas rolam o quadro até a coluna
  const irColuna = (c: Coluna) => {
    setColuna(c)
    const el = trilho.current?.querySelector<HTMLElement>(`[data-coluna="${c}"]`)
    el?.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' })
  }
  useEffect(() => {
    const raiz = trilho.current
    if (!raiz) return
    const obs = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) if (e.isIntersecting && e.intersectionRatio > 0.6) setColuna((e.target as HTMLElement).dataset.coluna as Coluna)
      },
      { root: raiz, threshold: [0.6] },
    )
    raiz.querySelectorAll('[data-coluna]').forEach((el) => obs.observe(el))
    return () => obs.disconnect()
  }, [eventoId])

  if (!eventoId && eventos.length)
    return (
      <div className="gc gc-centro">
        <p className="gc-vazio">
          Nenhum evento ativo.
          <br />
          <a href="/admin">Criar um evento na administração</a>
        </p>
      </div>
    )

  return (
    <div className="gc gc-kds" onClick={() => setMenu(null)}>
      <header className="gc-topo">
        <Logo className="gc-logo" />
        <div className="gc-topo__evento">
          {ativos.length > 1 ? (
            <select value={eventoId ?? ''} onChange={(e) => setEventoId(e.target.value)} aria-label="Evento">
              {ativos.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nome}
                </option>
              ))}
            </select>
          ) : (
            <strong>{evento?.nome ?? '…'}</strong>
          )}
        </div>
        <button type="button" className={`gc-status${evento?.pausado ? ' is-pausado' : ''}`} onClick={alternarPausa} title="Pausar ou retomar os pedidos pelo QR">
          <i />
          {evento?.pausado ? 'Pausado' : 'Recebendo'}
        </button>
        <button type="button" className="gc-icone" aria-label="Opções" onClick={() => setPainel('opcoes')}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </header>

      {evento?.pausado && <div className="gc-aviso">Os convidados não conseguem pedir pelo QR agora. Toque em "Pausado" para voltar a receber.</div>}
      {erro && <div className="gc-aviso gc-aviso--erro">{erro}</div>}

      {produtosDoEvento.length > 1 && (
        <nav className="gc-filtro" aria-label="Mostrar pedidos de">
          <span>Ver</span>
          <button type="button" className={!filtroAtivo ? 'is-on' : undefined} aria-pressed={!filtroAtivo} onClick={() => escolherFiltro(null)}>
            Todos
          </button>
          {produtosDoEvento.map((pr) => (
            <button key={pr.id} type="button" className={filtroAtivo === pr.id ? 'is-on' : undefined} aria-pressed={filtroAtivo === pr.id} onClick={() => escolherFiltro(pr.id)}>
              {pr.nome}
            </button>
          ))}
        </nav>
      )}

      {pendentes.length > 0 && (
        <section className="gc-cancelados" aria-label="Cancelados pelo convidado">
          {pendentes.map((p) => (
            <div key={p.id} className="gc-cancelado">
              <div className="gc-cancelado__txt">
                <b>{p.codigo}</b>
                <span>
                  {p.nome} cancelou · {p.itens.map((l) => `${l.qtd}× ${tituloLinha(l)}`).join(', ')}
                </span>
              </div>
              <div className="gc-cancelado__acoes">
                <button type="button" className="gc-cancelado__sim" onClick={() => decidir(p, 'sobra')}>
                  Reaproveitar
                </button>
                <button type="button" className="gc-cancelado__nao" onClick={() => decidir(p, 'descartado')}>
                  Descartar
                </button>
              </div>
            </div>
          ))}
        </section>
      )}
      {sobras.length > 0 && (
        <section className="gc-sobras" aria-label="Sobras para reaproveitar">
          <strong>Sobras prontas</strong>
          {sobras.map((s) => (
            <span key={s.id} className="gc-sobra">
              {s.itens.map((l) => `${l.qtd}× ${tituloLinha(l)}`).join(', ')}
              <button type="button" aria-label="Descartar sobra" onClick={() => decidir(s, 'descartado')}>
                ×
              </button>
            </span>
          ))}
        </section>
      )}

      <nav className="gc-abas" aria-label="Colunas">
        {COLUNAS.map((c) => (
          <button key={c.id} type="button" className={`gc-aba gc-aba--${c.id}${coluna === c.id ? ' is-on' : ''}`} onClick={() => irColuna(c.id)}>
            {c.nome}
            <b>{porColuna[c.id].length}</b>
          </button>
        ))}
      </nav>

      <main className="gc-quadro" ref={trilho}>
        {COLUNAS.map((c) => (
          <section key={c.id} className={`gc-coluna gc-coluna--${c.id}`} data-coluna={c.id}>
            <h2 className="gc-coluna__cab">
              <i />
              {c.nome}
              <b>{porColuna[c.id].length}</b>
            </h2>
            <div className="gc-coluna__lista">
              {porColuna[c.id].length === 0 && <p className="gc-coluna__vazia">{c.id === 'novo' ? 'Aguardando pedidos' : c.id === 'preparando' ? 'Nada em preparo' : 'Nada para entregar'}</p>}
              {porColuna[c.id].map((p) => (
                <Cartao
                  key={p.id}
                  p={p}
                  col={c}
                  novo={novos.has(p.id)}
                  saindo={saindo.has(p.id)}
                  menuAberto={menu === p.id}
                  whatsAuto={whatsAuto}
                  naMesa={levaNaMesa(evento, p.mesa)}
                  onAvancar={() => mover(p, c.proximo)}
                  onMenu={() => setMenu(menu === p.id ? null : p.id)}
                  onVoltar={c.id !== 'novo' ? () => mover(p, c.id === 'pronto' ? 'preparando' : 'novo') : undefined}
                  onCancelar={() => confirm(`Cancelar o pedido ${p.codigo} de ${p.nome}?`) && mover(p, 'cancelado')}
                  onWhats={() => avisarWhats(p)}
                  sobra={c.id !== 'pronto' ? sobraPara(p) : undefined}
                  onUsarSobra={(s) => usarSobra(p, s)}
                  filtro={filtroAtivo}
                />
              ))}
            </div>
          </section>
        ))}
      </main>

      {desfazer && (
        <div className="gc-desfazer" role="status">
          <span>
            <b>{desfazer.pedido.codigo}</b> foi para {NOME_STATUS[desfazer.para]}
          </span>
          <button type="button" onClick={voltarAtras}>
            Desfazer
          </button>
        </div>
      )}

      {painel && (
        <div className="gc-folha-fundo" onClick={() => setPainel(null)}>
          <div className={`gc-folha${painel === 'cardapio' ? ' gc-folha--larga' : ''}`} onClick={(e) => e.stopPropagation()} role="dialog">
            <div className="gc-folha__cab">
              <h2>{painel === 'cardapio' ? 'O que está acabando?' : 'Opções'}</h2>
              <button type="button" className="gc-icone" aria-label="Fechar" onClick={() => setPainel(null)}>
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            {painel === 'opcoes' ? (
              <div className="gc-opcoes">
                <button type="button" onClick={() => setPainel('cardapio')}>
                  <strong>Cardápio do evento</strong>
                  <span>Ligar e desligar frutas e itens que acabaram</span>
                </button>
                {evento && (
                  <button type="button" onClick={alternarMesa}>
                    <strong>Garçom leva na mesa: {evento.naMesa ? 'ligado' : 'desligado'}</strong>
                    <span>{evento.naMesa ? 'Toque para voltar à retirada no balcão' : 'Toque para levar os pedidos até a mesa'}</span>
                  </button>
                )}
                <a href={eventoId ? `/qrcodes?e=${eventoId}` : '/qrcodes'} target="_blank" rel="noreferrer">
                  <strong>QR Codes das mesas</strong>
                  <span>Imprimir os QR deste evento</span>
                </a>
                <a href="/admin">
                  <strong>Administração</strong>
                  <span>Eventos, catálogo, relatórios e limpeza</span>
                </a>
                <InstalarApp jeito="opcao" />
                {evento && (
                  <button
                    type="button"
                    className="is-perigo"
                    onClick={async () => {
                      if (!confirm(`Encerrar a fila de "${evento.nome}"? Os pedidos em aberto saem do quadro (continuam no relatório).`)) return
                      await api.fila_(pin, { e: evento.id, encerrar: true }).catch(() => {})
                      setPainel(null)
                      void ler()
                    }}
                  >
                    <strong>Encerrar fila do evento</strong>
                    <span>Limpa o quadro ao fim da festa</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem(CHAVE_PIN)
                    onSair()
                  }}
                >
                  <strong>Sair deste aparelho</strong>
                  <span>Pede o PIN de novo</span>
                </button>
              </div>
            ) : evento && catalogo.length ? (
              <EditorCardapio
                catalogo={catalogo}
                desligados={evento.desligados}
                onSalvar={async (d) => {
                  const r = await api.fila_(pin, { e: evento.id, desligados: d })
                  setEvento(r.evento)
                }}
              />
            ) : (
              <p className="gc-vazio">Carregando…</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function Cartao({
  p,
  col,
  novo,
  saindo,
  menuAberto,
  whatsAuto,
  naMesa,
  onAvancar,
  onMenu,
  onVoltar,
  onCancelar,
  onWhats,
  sobra,
  onUsarSobra,
  filtro,
}: {
  /** Produto filtrado neste aparelho: itens de outro produto aparecem apagados. */
  filtro?: string | null
  sobra?: Pedido
  onUsarSobra: (s: Pedido) => void
  p: Pedido
  col: (typeof COLUNAS)[number]
  novo: boolean
  saindo: boolean
  menuAberto: boolean
  whatsAuto: boolean
  naMesa: boolean
  onAvancar: () => void
  onMenu: () => void
  onVoltar?: () => void
  onCancelar: () => void
  onWhats: () => void
}) {
  const min = minutos(col.id === 'pronto' && p.prontoEm ? p.prontoEm : p.criadoEm)
  const atrasado = col.id !== 'pronto' && min >= 8
  const unidades = p.itens.reduce((s, l) => s + l.qtd, 0)

  return (
    <article className={`gc-card gc-card--${col.id}${novo ? ' is-novo' : ''}${saindo ? ' is-saindo' : ''}`}>
      <button type="button" className="gc-card__corpo" onClick={onAvancar} aria-label={`${p.codigo}: ${col.acao}`}>
        <div className="gc-card__cab">
          <span className="gc-codigo">{p.codigo}</span>
          <span className={`gc-tempo${atrasado ? ' is-atrasado' : ''}`}>{min < 1 ? 'agora' : `${min} min`}</span>
        </div>
        <p className="gc-card__quem">
          <strong>{p.nome}</strong>
          {p.idioma === 'en' && (
            <span className="gc-ingles" title="Convidado pediu em inglês">
              EN
            </span>
          )}
          {p.mesa && <span className={naMesa ? 'gc-leva' : undefined}>{naMesa ? `Levar à mesa ${p.mesa}` : `Mesa ${p.mesa}`}</span>}
          {unidades > 1 && <span>{unidades} itens</span>}
        </p>
        <ul className="gc-itens">
          {p.itens.map((l, i) => (
            <li key={i} className={filtro && l.produtoId !== filtro ? 'is-outro' : undefined}>
              <span className="gc-itens__img" style={{ ['--c' as string]: l.visual?.fruta?.cor ?? '#eee' }}>
                <img src={l.visual?.fruta?.img ?? l.img} alt="" />
              </span>
              <span className="gc-itens__txt">
                <strong>
                  {l.qtd > 1 && <em>{l.qtd}× </em>}
                  {tituloLinha(l)}
                </strong>
                <small>{(l.pronto ? [l.nome, ...l.detalhes] : [l.detalhes.length ? l.nome : '', ...l.detalhes.filter((d) => d.startsWith('+'))]).filter(Boolean).join(' · ')}</small>
              </span>
            </li>
          ))}
        </ul>
        <span className="gc-card__acao">
          {col.id === 'pronto' && naMesa ? 'Entregue na mesa' : col.acao}
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            {col.id === 'pronto' ? (
              <path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            ) : (
              <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            )}
          </svg>
        </span>
      </button>

      {sobra && (
        <div className="gc-card__sobra">
          <span>Tem um igual pronto na sobra</span>
          <button type="button" onClick={() => onUsarSobra(sobra)}>
            Usar a sobra
          </button>
        </div>
      )}

      {col.id === 'pronto' && p.telefone && (
        <div className="gc-card__whats">
          {p.avisadoWhats ? (
            <span className="is-ok">{whatsAuto ? 'Avisado no WhatsApp' : 'WhatsApp enviado'}</span>
          ) : (
            <button type="button" onClick={onWhats}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
              </svg>
              {whatsAuto ? 'Falhou. Avisar manualmente' : 'Avisar no WhatsApp'}
            </button>
          )}
        </div>
      )}

      <button
        type="button"
        className="gc-card__mais"
        aria-label="Mais ações"
        onClick={(e) => {
          e.stopPropagation()
          onMenu()
        }}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <circle cx="5" cy="12" r="1.8" fill="currentColor" />
          <circle cx="12" cy="12" r="1.8" fill="currentColor" />
          <circle cx="19" cy="12" r="1.8" fill="currentColor" />
        </svg>
      </button>
      {menuAberto && (
        <div className="gc-card__menu" onClick={(e) => e.stopPropagation()}>
          {onVoltar && (
            <button type="button" onClick={onVoltar}>
              Voltar uma coluna
            </button>
          )}
          <button type="button" className="is-perigo" onClick={onCancelar}>
            Cancelar pedido
          </button>
        </div>
      )}
    </article>
  )
}
