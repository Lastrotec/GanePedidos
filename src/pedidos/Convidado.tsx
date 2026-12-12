import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Logo } from '../components/Logo'
import { api, ErroApi } from './api'
import { prepararSom, tocarAviso } from './aviso'
import { cardapio, type LinhaPedido, type StatusPublico } from './cardapio'

const CHAVE = 'gane:pedido'
const CHAVE_NOME = 'gane:nome'

const chaveLinha = (itemId: string, sabor?: string) => `${itemId}|${sabor ?? ''}`

export function Convidado() {
  const mesa = useMemo(() => (new URLSearchParams(location.search).get('mesa') ?? '').slice(0, 12), [])
  const [pedidoId, setPedidoId] = useState<string | null>(() => localStorage.getItem(CHAVE))

  const acompanhar = (id: string) => {
    localStorage.setItem(CHAVE, id)
    setPedidoId(id)
  }
  const novoPedido = () => {
    localStorage.removeItem(CHAVE)
    setPedidoId(null)
  }

  return (
    <div className="pd">
      <header className="pd-top">
        <Logo className="pd-logo" />
        {mesa && <span className="pd-mesa">Mesa {mesa}</span>}
      </header>
      {pedidoId ? (
        <Acompanhar id={pedidoId} onNovo={novoPedido} />
      ) : (
        <Montar mesa={mesa} onCriado={acompanhar} />
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */

function Montar({ mesa, onCriado }: { mesa: string; onCriado: (id: string) => void }) {
  const [qtds, setQtds] = useState<Record<string, number>>({})
  const [nome, setNome] = useState(() => localStorage.getItem(CHAVE_NOME) ?? '')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [pausado, setPausado] = useState(false)
  const [emPreparo, setEmPreparo] = useState<number | null>(null)

  useEffect(() => {
    let vivo = true
    const ler = () =>
      api
        .fila()
        .then((f) => {
          if (!vivo) return
          setPausado(f.pausado)
          setEmPreparo(f.emPreparo)
        })
        .catch(() => {})
    ler()
    const t = window.setInterval(ler, 15000)
    return () => {
      vivo = false
      window.clearInterval(t)
    }
  }, [])

  const total = Object.values(qtds).reduce((a, b) => a + b, 0)
  const cheio = total >= cardapio.maxItensPorPedido

  const mudar = (k: string, d: number) =>
    setQtds((q) => {
      const v = Math.max(0, (q[k] ?? 0) + d)
      const n = { ...q, [k]: v }
      if (!v) delete n[k]
      return n
    })

  const enviar = async () => {
    setErro('')
    if (!total) return setErro('Escolha pelo menos um item.')
    if (!nome.trim()) return setErro('Diga seu nome para o garçom te chamar.')
    prepararSom()
    const itens: LinhaPedido[] = Object.entries(qtds).map(([k, qtd]) => {
      const [itemId, sabor] = k.split('|')
      const item = cardapio.itens.find((i) => i.id === itemId)!
      return { itemId, nome: item.nome, sabor: sabor || undefined, qtd }
    })
    setEnviando(true)
    try {
      localStorage.setItem(CHAVE_NOME, nome.trim())
      const r = await api.criar(nome.trim(), mesa, itens)
      onCriado(r.id)
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Algo deu errado. Tente de novo.')
      if (e instanceof ErroApi && e.status === 409) setPausado(true)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="pd-main">
      <section className="pd-intro">
        <h1>Peça sem fila 🍹</h1>
        <p>Escolha, envie e curta a festa. A gente avisa quando estiver pronto.</p>
        {emPreparo !== null && emPreparo > 0 && !pausado && (
          <p className="pd-fila">
            {emPreparo} {emPreparo === 1 ? 'pedido' : 'pedidos'} sendo preparados agora
          </p>
        )}
      </section>

      {pausado && (
        <div className="pd-alerta" role="status">
          Muitos pedidos agora! Tente de novo em alguns minutos. 🙏
        </div>
      )}

      <ul className="pd-lista">
        {cardapio.itens.map((item) => (
          <li key={item.id} className="pd-item">
            <div className="pd-item__cab">
              <span className="pd-item__emoji" aria-hidden="true">
                {item.emoji}
              </span>
              <div>
                <h2>{item.nome}</h2>
                <p>{item.descricao}</p>
              </div>
            </div>
            {(item.sabores ?? [undefined]).map((sabor) => {
              const k = chaveLinha(item.id, sabor)
              const q = qtds[k] ?? 0
              return (
                <div key={k} className={`pd-linha${q ? ' is-on' : ''}`}>
                  <span>{sabor ?? 'Quantidade'}</span>
                  <div className="pd-stepper">
                    <button type="button" onClick={() => mudar(k, -1)} disabled={!q} aria-label={`Tirar ${sabor ?? item.nome}`}>
                      −
                    </button>
                    <output aria-live="polite">{q}</output>
                    <button type="button" onClick={() => mudar(k, 1)} disabled={cheio} aria-label={`Adicionar ${sabor ?? item.nome}`}>
                      +
                    </button>
                  </div>
                </div>
              )
            })}
          </li>
        ))}
      </ul>

      <div className="pd-rodape">
        <label className="pd-nome">
          <span>Seu nome</span>
          <input
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            maxLength={30}
            placeholder="Para o garçom te chamar"
            autoComplete="given-name"
          />
        </label>
        {erro && (
          <p className="pd-erro" role="alert">
            {erro}
          </p>
        )}
        <button className="pd-btn" type="button" onClick={enviar} disabled={enviando || pausado || !total}>
          {enviando ? 'Enviando…' : total ? `Fazer pedido · ${total} ${total === 1 ? 'item' : 'itens'}` : 'Escolha seus itens'}
        </button>
        <p className="pd-dica">Até {cardapio.maxItensPorPedido} itens por pedido.</p>
      </div>
    </main>
  )
}

/* ------------------------------------------------------------------ */

function Acompanhar({ id, onNovo }: { id: string; onNovo: () => void }) {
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

  // Título da aba chama atenção quando fica pronto
  useEffect(() => {
    const original = document.title
    if (p?.status !== 'pronto') return
    let alt = false
    const t = window.setInterval(() => {
      alt = !alt
      document.title = alt ? '✅ Seu pedido está pronto!' : `🍹 Retire o pedido #${p.numero}`
    }, 1500)
    return () => {
      window.clearInterval(t)
      document.title = original
    }
  }, [p?.status, p?.numero])

  if (!p) {
    return <main className="pd-main pd-centro">{erro || 'Carregando seu pedido…'}</main>
  }

  const pronto = p.status === 'pronto'
  const fim = p.status === 'entregue' || p.status === 'cancelado'

  return (
    <main className={`pd-main pd-status is-${p.status}`}>
      <p className="pd-status__rotulo">Seu pedido</p>
      <p className="pd-status__num">#{p.numero}</p>

      {p.status === 'novo' && (
        <>
          <h1>Em preparo 👩‍🍳</h1>
          <p>
            {p.naFrente === 0
              ? 'Você é o próximo!'
              : `${p.naFrente} ${p.naFrente === 1 ? 'pedido' : 'pedidos'} na sua frente.`}
          </p>
          <p className="pd-dica">Pode curtir a festa. Deixe esta página aberta: ela toca e vibra quando ficar pronto.</p>
        </>
      )}
      {pronto && (
        <>
          <h1>Pronto! 🎉</h1>
          <p>
            Vá até o carrinho da Ganê e mostre o número <strong>#{p.numero}</strong>.
          </p>
        </>
      )}
      {p.status === 'entregue' && <h1>Bom proveito, {p.nome}! 😋</h1>}
      {p.status === 'cancelado' && (
        <>
          <h1>Pedido cancelado</h1>
          <p>Fale com o garçom no carrinho se precisar.</p>
        </>
      )}

      <ul className="pd-resumo">
        {p.itens.map((l) => (
          <li key={chaveLinha(l.itemId, l.sabor)}>
            {l.qtd}× {l.nome}
            {l.sabor ? ` · ${l.sabor}` : ''}
          </li>
        ))}
      </ul>

      {erro && <p className="pd-erro">{erro}</p>}

      {fim ? (
        <button className="pd-btn" type="button" onClick={onNovo}>
          Fazer novo pedido
        </button>
      ) : (
        <button className="pd-link" type="button" onClick={() => confirm(`Fazer outro pedido? Guarde o número #${p.numero}: ele continua valendo.`) && onNovo()}>
          Fazer outro pedido
        </button>
      )}
    </main>
  )
}
