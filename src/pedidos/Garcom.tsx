import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Logo } from '../components/Logo'
import { api, ErroApi } from './api'
import { prepararSom, tocarAviso } from './aviso'
import { formatarTelefone, type Evento, type Pedido, type Produto, type StatusPedido } from './cardapio'
import { EditorCardapio } from './EditorCardapio'

const CHAVE_PIN = 'gane:pin'
const CHAVE_EVENTO = 'gane:evento-garcom'

/** Tela de PIN compartilhada pelo painel do garçom e pelo /admin. */
export function Entrar({ titulo, onEntrou }: { titulo: string; onEntrou: (pin: string) => void }) {
  const [pin, setPin] = useState(() => localStorage.getItem(CHAVE_PIN) ?? '')
  const [erro, setErro] = useState('')
  const tentou = useRef(false)

  const entrar = useCallback(
    async (valor: string) => {
      setErro('')
      prepararSom()
      try {
        await api.admin(valor)
        localStorage.setItem(CHAVE_PIN, valor)
        onEntrou(valor)
      } catch (e) {
        if (e instanceof ErroApi && e.status === 401) localStorage.removeItem(CHAVE_PIN)
        setErro(e instanceof ErroApi ? e.message : 'Erro ao entrar.')
      }
    },
    [onEntrou],
  )

  // PIN já salvo neste aparelho: entra direto (só na abertura, não enquanto digita)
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
        <Logo tone="dark" className="gc-login__logo" />
        <h1>{titulo}</h1>
        <input value={pin} onChange={(e) => setPin(e.target.value)} inputMode="numeric" type="password" placeholder="PIN" aria-label="PIN" autoFocus />
        {erro && <p className="gc-erro">{erro}</p>}
        <button className="gc-btn gc-btn--acento" type="submit">
          Entrar
        </button>
      </form>
    </div>
  )
}

export function Garcom() {
  const [pin, setPin] = useState<string | null>(null)
  useEffect(() => {
    document.title = 'Painel do garçom · Ganê'
  }, [])
  if (!pin) return <Entrar titulo="Painel do garçom" onEntrou={setPin} />
  return <Painel pin={pin} onSair={() => setPin(null)} />
}

/* ------------------------------------------------------------------ */

const minutos = (desde: number) => Math.floor((Date.now() - desde) / 60000)

function Painel({ pin, onSair }: { pin: string; onSair: () => void }) {
  const [eventos, setEventos] = useState<Evento[]>([])
  const [catalogo, setCatalogo] = useState<Produto[]>([])
  const [eventoId, setEventoId] = useState<string | null>(() => new URLSearchParams(location.search).get('e') ?? localStorage.getItem(CHAVE_EVENTO))
  const [pedidos, setPedidos] = useState<Pedido[]>([])
  const [evento, setEvento] = useState<Evento | null>(null)
  const [whatsAuto, setWhatsAuto] = useState(false)
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState<string | null>(null)
  const [aba, setAba] = useState<'fazer' | 'prontos' | 'cardapio'>('fazer')
  const [novos, setNovos] = useState<Set<string>>(new Set())
  const vistos = useRef<Set<string> | null>(null)
  const [, forcar] = useState(0)

  useEffect(() => {
    api
      .admin(pin)
      .then((r) => {
        setEventos(r.eventos)
        setCatalogo(r.catalogo)
        setEventoId((id) => (id && r.eventos.some((e) => e.id === id && e.ativo) ? id : (r.eventos.find((e) => e.ativo)?.id ?? r.eventos[0]?.id ?? null)))
      })
      .catch(() => {})
  }, [pin])

  const ler = useCallback(async () => {
    if (!eventoId) return
    try {
      const r = await api.listar(pin, eventoId)
      setErro('')
      setPedidos(r.pedidos)
      setEvento(r.evento)
      setWhatsAuto(r.whatsAutomatico)
      const chegaram = r.pedidos.filter((p) => p.status === 'novo' && vistos.current && !vistos.current.has(p.id))
      if (chegaram.length) {
        tocarAviso(1)
        setNovos(new Set(chegaram.map((p) => p.id)))
        window.setTimeout(() => setNovos(new Set()), 2500)
      }
      vistos.current = new Set(r.pedidos.map((p) => p.id))
    } catch (e) {
      if (e instanceof ErroApi && e.status === 401) onSair()
      else setErro('Sem conexão… tentando de novo.')
    }
  }, [pin, eventoId, onSair])

  useEffect(() => {
    if (!eventoId) return
    localStorage.setItem(CHAVE_EVENTO, eventoId)
    vistos.current = null
    void ler()
    const t = window.setInterval(ler, 3000)
    const relogio = window.setInterval(() => forcar((n) => n + 1), 20000)
    return () => {
      window.clearInterval(t)
      window.clearInterval(relogio)
    }
  }, [ler, eventoId])

  const mudar = async (p: Pedido, status: StatusPedido) => {
    if (status === 'cancelado' && !confirm(`Cancelar o pedido ${p.codigo} de ${p.nome}?`)) return
    setOcupado(p.id)
    try {
      await api.mudar(pin, p.id, { status })
      await ler()
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Erro ao atualizar.')
    } finally {
      setOcupado(null)
    }
  }

  const avisarWhats = async (p: Pedido) => {
    const texto = `Oi, ${p.nome.split(' ')[0]}! Seu pedido ${p.codigo} está pronto. Retire no carrinho da Ganê.`
    window.open(`https://wa.me/55${p.telefone}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener')
    await api.mudar(pin, p.id, { avisadoWhats: true }).catch(() => {})
    void ler()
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

  const fazer = pedidos.filter((p) => p.status === 'novo')
  const prontos = pedidos.filter((p) => p.status === 'pronto')
  const ativos = useMemo(() => eventos.filter((e) => e.ativo), [eventos])

  if (!eventoId)
    return (
      <div className="gc">
        <p className="gc-vazio">
          Nenhum evento ativo. <a href="/admin">Crie um no painel de administração.</a>
        </p>
      </div>
    )

  return (
    <div className="gc">
      <header className="gc-topo">
        <Logo tone="dark" className="gc-logo" />
        {ativos.length > 1 ? (
          <select className="gc-evento" value={eventoId} onChange={(e) => setEventoId(e.target.value)} aria-label="Evento">
            {ativos.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nome}
              </option>
            ))}
          </select>
        ) : (
          <span className="gc-evento gc-evento--fixo">{evento?.nome}</span>
        )}
        <button type="button" className={`gc-pausa${evento?.pausado ? ' is-on' : ''}`} onClick={alternarPausa}>
          <span className="gc-pausa__ponto" />
          {evento?.pausado ? 'Pausado' : 'Recebendo'}
        </button>
      </header>

      <nav className="gc-abas">
        <button type="button" className={aba === 'fazer' ? 'is-on' : ''} onClick={() => setAba('fazer')}>
          Fazer <b>{fazer.length}</b>
        </button>
        <button type="button" className={aba === 'prontos' ? 'is-on' : ''} onClick={() => setAba('prontos')}>
          Prontos <b>{prontos.length}</b>
        </button>
        <button type="button" className={aba === 'cardapio' ? 'is-on' : ''} onClick={() => setAba('cardapio')}>
          Cardápio
        </button>
      </nav>

      {evento?.pausado && <div className="gc-faixa">Pedidos pelo QR pausados. Toque em "Pausado" para voltar a receber.</div>}
      {erro && <div className="gc-faixa gc-faixa--erro">{erro}</div>}

      {aba === 'cardapio' ? (
        evento && catalogo.length ? (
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
        )
      ) : (
        <main className={`gc-colunas gc-colunas--${aba}`}>
          <section className="gc-col gc-col--fazer">
            <h2 className="gc-col__titulo">
              Fazer agora <b>{fazer.length}</b>
            </h2>
            {fazer.length === 0 && <p className="gc-vazio">Nenhum pedido na fila.</p>}
            {fazer.map((p, i) => (
              <Cartao key={p.id} p={p} ocupado={ocupado === p.id} novo={novos.has(p.id)} primeiro={i === 0}>
                <button className="gc-btn gc-btn--ok" type="button" onClick={() => mudar(p, 'pronto')}>
                  Pronto
                </button>
                <button className="gc-mini" type="button" onClick={() => mudar(p, 'cancelado')}>
                  Cancelar
                </button>
              </Cartao>
            ))}
          </section>

          <section className="gc-col gc-col--prontos">
            <h2 className="gc-col__titulo">
              Esperando retirada <b>{prontos.length}</b>
            </h2>
            {prontos.length === 0 && <p className="gc-vazio">Nada esperando retirada.</p>}
            {prontos.map((p) => (
              <Cartao key={p.id} p={p} ocupado={ocupado === p.id} pronto>
                <button className="gc-btn gc-btn--acento" type="button" onClick={() => mudar(p, 'entregue')}>
                  Entregue
                </button>
                {p.avisadoWhats ? (
                  <span className="gc-whats gc-whats--ok">{whatsAuto ? 'Avisado no WhatsApp' : 'WhatsApp enviado'}</span>
                ) : p.telefone ? (
                  <button className="gc-whats" type="button" onClick={() => avisarWhats(p)}>
                    Avisar no WhatsApp
                  </button>
                ) : null}
                <button className="gc-mini" type="button" onClick={() => mudar(p, 'novo')}>
                  Voltar
                </button>
              </Cartao>
            ))}
          </section>
        </main>
      )}

      <footer className="gc-rodape">
        <a href="/admin" className="gc-mini">
          Administração
        </a>
        {evento && (
          <button
            type="button"
            className="gc-mini"
            onClick={async () => {
              if (!confirm(`Encerrar a fila de "${evento.nome}"? Os pedidos em aberto saem da tela (ficam no relatório).`)) return
              await api.fila_(pin, { e: evento.id, encerrar: true }).catch(() => {})
              void ler()
            }}
          >
            Encerrar fila do evento
          </button>
        )}
      </footer>
    </div>
  )
}

function Cartao({
  p,
  pronto,
  ocupado,
  novo,
  primeiro,
  children,
}: {
  p: Pedido
  pronto?: boolean
  ocupado: boolean
  novo?: boolean
  primeiro?: boolean
  children: React.ReactNode
}) {
  const min = minutos(pronto && p.prontoEm ? p.prontoEm : p.criadoEm)
  const atrasado = !pronto && min >= 8
  return (
    <article className={`gc-card${pronto ? ' is-pronto' : ''}${ocupado ? ' is-ocupado' : ''}${novo ? ' is-novo' : ''}${primeiro ? ' is-primeiro' : ''}`}>
      <div className="gc-card__cab">
        <span className="gc-codigo">{p.codigo}</span>
        <div className="gc-card__quem">
          <strong>{p.nome}</strong>
          <small>
            {p.mesa ? `Mesa ${p.mesa}` : 'Sem mesa'}
            {p.telefone ? ` · ${formatarTelefone(p.telefone)}` : ''}
          </small>
        </div>
        <span className={`gc-tempo${atrasado ? ' is-atrasado' : ''}`}>{min < 1 ? 'agora' : `${min} min`}</span>
      </div>
      <ul className="gc-itens">
        {p.itens.map((l, i) => (
          <li key={i}>
            <img src={l.visual?.fruta?.img ?? l.img} alt="" />
            <div>
              <strong>
                {l.qtd > 1 && <b className="gc-qtd">{l.qtd}×</b>} {l.nome}
              </strong>
              {l.detalhes.length > 0 && <span>{l.detalhes.join(' · ')}</span>}
            </div>
          </li>
        ))}
      </ul>
      <div className="gc-card__acoes">{children}</div>
    </article>
  )
}
