import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Logo } from '../components/Logo'
import { api, ErroApi } from './api'
import { prepararSom, tocarAviso } from './aviso'
import {
  cardapio,
  cardapioAtivo,
  descreverEscolhas,
  desligadosPadrao,
  type Grupo,
  type ItemEnviado,
  type Produto,
  type StatusPublico,
} from './cardapio'

const CHAVE = 'gane:pedido'
const CHAVE_NOME = 'gane:nome'

export function Convidado() {
  const mesa = useMemo(() => (new URLSearchParams(location.search).get('mesa') ?? '').slice(0, 12), [])
  const [pedidoId, setPedidoId] = useState<string | null>(() => localStorage.getItem(CHAVE))

  const acompanhar = (id: string) => {
    localStorage.setItem(CHAVE, id)
    setPedidoId(id)
    scrollTo(0, 0)
  }
  const novoPedido = useCallback(() => {
    localStorage.removeItem(CHAVE)
    setPedidoId(null)
  }, [])

  return (
    <div className="pd">
      <header className="pd-top">
        <Logo className="pd-logo" />
        {mesa && <span className="pd-mesa">Mesa {mesa}</span>}
      </header>
      {pedidoId ? <Acompanhar id={pedidoId} onNovo={novoPedido} /> : <Montar mesa={mesa} onCriado={acompanhar} />}
    </div>
  )
}

/* ------------------------------------------------------------------ */

function Montar({ mesa, onCriado }: { mesa: string; onCriado: (id: string) => void }) {
  const [sacola, setSacola] = useState<ItemEnviado[]>([])
  const [montando, setMontando] = useState<Produto | null>(null)
  const [nome, setNome] = useState(() => localStorage.getItem(CHAVE_NOME) ?? '')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [pausado, setPausado] = useState(false)
  const [emPreparo, setEmPreparo] = useState<number | null>(null)
  const [desligados, setDesligados] = useState<string[] | null>(null)

  useEffect(() => {
    let vivo = true
    const ler = () =>
      api
        .fila()
        .then((f) => {
          if (!vivo) return
          setPausado(f.pausado)
          setEmPreparo(f.emPreparo)
          setDesligados(f.desligados)
        })
        .catch(() => vivo && setDesligados((d) => d ?? desligadosPadrao()))
    ler()
    const t = window.setInterval(ler, 15000)
    return () => {
      vivo = false
      window.clearInterval(t)
    }
  }, [])

  const produtos = useMemo(() => (desligados ? cardapioAtivo(desligados) : []), [desligados])
  const cheio = sacola.length >= cardapio.maxItensPorPedido

  const adicionar = (item: ItemEnviado) => {
    setErro('')
    setSacola((s) => (s.length >= cardapio.maxItensPorPedido ? s : [...s, item]))
  }

  const enviar = async () => {
    setErro('')
    if (!sacola.length) return setErro('Escolha pelo menos um item.')
    if (!nome.trim()) return setErro('Diga seu nome para o garçom te chamar.')
    prepararSom()
    setEnviando(true)
    try {
      localStorage.setItem(CHAVE_NOME, nome.trim())
      const r = await api.criar(nome.trim(), mesa, sacola)
      onCriado(r.id)
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Algo deu errado. Tente de novo.')
      if (e instanceof ErroApi && e.status === 409) setPausado(true)
    } finally {
      setEnviando(false)
    }
  }

  if (montando) {
    return (
      <Montador
        produto={montando}
        onCancelar={() => setMontando(null)}
        onPronto={(escolhas) => {
          adicionar({ produtoId: montando.id, escolhas })
          setMontando(null)
          scrollTo(0, 0)
        }}
      />
    )
  }

  if (!desligados) return <main className="pd-main pd-centro">Carregando o cardápio…</main>

  const [destaque, ...outros] = produtos

  return (
    <main className="pd-main">
      <section className="pd-intro">
        <h1>Peça sem fila</h1>
        <p>Monte, envie e curta a festa. A gente avisa quando estiver pronto.</p>
        {emPreparo !== null && emPreparo > 0 && !pausado && (
          <p className="pd-fila">
            {emPreparo} {emPreparo === 1 ? 'pedido sendo preparado' : 'pedidos sendo preparados'} agora
          </p>
        )}
      </section>

      {pausado && (
        <div className="pd-alerta" role="status">
          Muitos pedidos agora. Tente de novo em alguns minutos.
        </div>
      )}

      {destaque && (
        <article className="pd-destaque">
          <img src={destaque.img} alt="" />
          <div className="pd-destaque__txt">
            <h2>{destaque.nome}</h2>
            <p>{destaque.descricao}</p>
            <Frutinhas produto={destaque} />
            <button className="pd-btn pd-btn--claro" type="button" disabled={cheio || pausado} onClick={() => setMontando(destaque)}>
              {destaque.grupos.length ? 'Montar a minha' : 'Adicionar'}
            </button>
          </div>
        </article>
      )}

      {outros.length > 0 && (
        <>
          <h3 className="pd-sub">Também temos</h3>
          <ul className="pd-lista">
            {outros.map((p) => (
              <li key={p.id} className="pd-produto">
                <img src={p.img} alt="" />
                <div>
                  <h2>{p.nome}</h2>
                  <p>{p.descricao}</p>
                </div>
                <button
                  type="button"
                  className="pd-mais"
                  disabled={cheio || pausado}
                  aria-label={`Adicionar ${p.nome}`}
                  onClick={() => (p.grupos.length ? setMontando(p) : adicionar({ produtoId: p.id, escolhas: {} }))}
                >
                  +
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {produtos.length === 0 && <div className="pd-alerta">O cardápio ainda não foi aberto. Fale com o garçom.</div>}

      <div className="pd-rodape">
        {sacola.length > 0 && (
          <ul className="pd-sacola" aria-label="Seu pedido">
            {sacola.map((item, i) => {
              const p = cardapio.produtos.find((x) => x.id === item.produtoId)!
              const fruta = p.grupos.find((g) => g.comImagem)?.opcoes.find((o) => o.id === item.escolhas[p.grupos.find((g) => g.comImagem)!.id]?.[0])
              return (
                <li key={i}>
                  <img src={fruta?.img ?? p.img} alt="" className={fruta ? '' : 'is-foto'} />
                  <div>
                    <strong>{p.nome}</strong>
                    <span>{descreverEscolhas(p, item.escolhas).join(' · ')}</span>
                  </div>
                  <button type="button" aria-label={`Remover ${p.nome}`} onClick={() => setSacola((s) => s.filter((_, j) => j !== i))}>
                    ×
                  </button>
                </li>
              )
            })}
          </ul>
        )}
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
        <button className="pd-btn" type="button" onClick={enviar} disabled={enviando || pausado || !sacola.length}>
          {enviando
            ? 'Enviando…'
            : sacola.length
              ? `Fazer pedido · ${sacola.length} ${sacola.length === 1 ? 'item' : 'itens'}`
              : 'Monte seu pedido'}
        </button>
        <p className="pd-dica">Até {cardapio.maxItensPorPedido} itens por pedido.</p>
      </div>
    </main>
  )
}

/** Mostra as frutas do dia em miniatura no cartão da Aroska. */
function Frutinhas({ produto }: { produto: Produto }) {
  const frutas = produto.grupos.find((g) => g.comImagem)?.opcoes ?? []
  if (!frutas.length) return null
  return (
    <div className="pd-frutinhas" aria-label={`Frutas de hoje: ${frutas.map((f) => f.nome).join(', ')}`}>
      {frutas.slice(0, 8).map((f) => (
        <img key={f.id} src={f.img} alt="" />
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */

function Montador({
  produto,
  onCancelar,
  onPronto,
}: {
  produto: Produto
  onCancelar: () => void
  onPronto: (escolhas: Record<string, string[]>) => void
}) {
  const [escolhas, setEscolhas] = useState<Record<string, string[]>>({})
  const valido = produto.grupos.every((g) => (escolhas[g.id]?.length ?? 0) >= g.min)

  useEffect(() => {
    scrollTo(0, 0)
  }, [])

  const tocar = (g: Grupo, id: string) =>
    setEscolhas((e) => {
      const atual = e[g.id] ?? []
      if (atual.includes(id)) return { ...e, [g.id]: atual.filter((x) => x !== id) }
      if (g.max === 1) return { ...e, [g.id]: [id] }
      if (atual.length >= g.max) return e
      return { ...e, [g.id]: [...atual, id] }
    })

  const resumo = descreverEscolhas(produto, escolhas)

  return (
    <main className="pd-main pd-montador">
      <button type="button" className="pd-voltar" onClick={onCancelar}>
        ‹ Voltar
      </button>
      <h1>{produto.nome}</h1>

      {produto.grupos.map((g, i) => (
        <section key={g.id} className="pd-grupo">
          <h2>
            <span className="pd-grupo__n">{i + 1}</span> {g.titulo}
            <small>{g.ajuda}</small>
          </h2>
          <div className={g.comImagem ? 'pd-frutas' : 'pd-chips'}>
            {g.opcoes.map((o) => {
              const on = escolhas[g.id]?.includes(o.id) ?? false
              const travado = !on && g.max > 1 && (escolhas[g.id]?.length ?? 0) >= g.max
              return (
                <button
                  key={o.id}
                  type="button"
                  className={`${g.comImagem ? 'pd-fruta' : 'pd-chip'}${on ? ' is-on' : ''}`}
                  aria-pressed={on}
                  disabled={travado}
                  onClick={() => tocar(g, o.id)}
                >
                  {o.img && <img src={o.img} alt="" />}
                  <span>{o.nome}</span>
                </button>
              )
            })}
          </div>
        </section>
      ))}

      <div className="pd-rodape pd-rodape--fixo">
        <p className="pd-resumo-linha">{resumo.length ? resumo.join(' · ') : 'Escolha a fruta e a base.'}</p>
        <button className="pd-btn" type="button" disabled={!valido} onClick={() => onPronto(escolhas)}>
          Adicionar ao pedido
        </button>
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
      document.title = alt ? 'Seu pedido está pronto!' : `Retire o pedido #${p.numero}`
    }, 1500)
    return () => {
      window.clearInterval(t)
      document.title = original
    }
  }, [p?.status, p?.numero])

  if (!p) return <main className="pd-main pd-centro">{erro || 'Carregando seu pedido…'}</main>

  const fim = p.status === 'entregue' || p.status === 'cancelado'

  return (
    <main className={`pd-main pd-status is-${p.status}`}>
      <p className="pd-status__rotulo">Seu pedido</p>
      <p className="pd-status__num">#{p.numero}</p>

      {p.status === 'novo' && (
        <>
          <h1>Em preparo</h1>
          <p>
            {p.naFrente === 0 ? 'Você é o próximo!' : `${p.naFrente} ${p.naFrente === 1 ? 'pedido' : 'pedidos'} na sua frente.`}
          </p>
          <p className="pd-dica">Pode curtir a festa. Deixe esta página aberta: ela toca e vibra quando ficar pronto.</p>
        </>
      )}
      {p.status === 'pronto' && (
        <>
          <h1>Pronto!</h1>
          <p>
            Vá até o carrinho da Ganê e mostre o número <strong>#{p.numero}</strong>.
          </p>
        </>
      )}
      {p.status === 'entregue' && <h1>Bom proveito, {p.nome}!</h1>}
      {p.status === 'cancelado' && (
        <>
          <h1>Pedido cancelado</h1>
          <p>Fale com o garçom no carrinho se precisar.</p>
        </>
      )}

      <ul className="pd-resumo">
        {p.itens.map((l, i) => (
          <li key={i}>
            <strong>
              {l.qtd}× {l.nome}
            </strong>
            {l.detalhes.length > 0 && <span>{l.detalhes.join(' · ')}</span>}
          </li>
        ))}
      </ul>

      {erro && <p className="pd-erro">{erro}</p>}

      {fim ? (
        <button className="pd-btn" type="button" onClick={onNovo}>
          Fazer novo pedido
        </button>
      ) : (
        <button
          className="pd-link"
          type="button"
          onClick={() => confirm(`Fazer outro pedido? Guarde o número #${p.numero}: ele continua valendo.`) && onNovo()}
        >
          Fazer outro pedido
        </button>
      )}
    </main>
  )
}
