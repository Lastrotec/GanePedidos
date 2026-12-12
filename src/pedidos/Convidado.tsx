import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Logo } from '../components/Logo'
import { BananaCortada, Copinho } from './Copinho'
import { api, ErroApi } from './api'
import { prepararSom, tocarAviso } from './aviso'
import {
  descreverEscolhas,
  emAndamento,
  ajustarTelefone,
  AVISO_TELEFONE,
  formatarTelefone,
  limparNome,
  mascaraTelefone,
  nomeValido,
  limites,
  limparTelefone,
  paginaPadrao,
  podeMontar,
  visualDoTema,
  fotoDoItem,
  visualDe,
  telefoneValido,
  type EstadoFila,
  type Grupo,
  type ItemEnviado,
  type Opcao,
  type Produto,
  type Pronto,
  type StatusPedido,
  type StatusPublico,
  type Tema,
} from './cardapio'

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
// Visual do evento (refresh ou chocolate), para o copo de qualquer tela
const TemaCtx = createContext<Tema>('refresh')

const primeiroNome = (n: string) => n.trim().split(/\s+/)[0] ?? ''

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

  const modo: Tema = fila?.evento?.tema ?? 'refresh'
  // Visual: cascata e fondue usam as animações de chocolate
  const tema: Tema = visualDoTema(modo)
  // Personalização do evento (textos, foto de fundo, cor), com o padrão do modo por baixo
  const pagina = useMemo(() => {
    const padrao = paginaPadrao(modo)
    const p = fila?.evento?.pagina ?? {}
    return { ...padrao, ...Object.fromEntries(Object.entries(p).filter(([, v]) => v)) } as typeof padrao
  }, [modo, fila?.evento?.pagina])
  useEffect(() => {
    document.documentElement.dataset.tema = tema
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#0c0a09')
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
    conteudo = <Acompanhar id={pedidoId} telefone={perfil.telefone} fundo={pagina.fundo} msgPronto={pagina.pronto} onNovo={novoPedido} />
  } else if (!fila) {
    conteudo = <div className="lq-carregando">{erroFila || <span className="lq-gira" />}</div>
  } else if (!fila.evento) {
    conteudo = <Aviso titulo="Pedidos fechados" texto="Este evento não está recebendo pedidos pelo QR Code agora. Fale com a equipe no carrinho." />
  } else if (tela === 'buscar') {
    conteudo = (
      <Buscar
        eventoId={fila.evento.id}
        telefone={perfil.telefone}
        onAchou={(id, telefone) => {
          salvarPerfil({ ...perfil, telefone })
          acompanhar(id)
        }}
        onVoltar={() => setTela('entrada')}
      />
    )
  } else if (tela === 'montar') {
    conteudo = (
      <Montar
        produtos={fila.produtos}
        fundo={pagina.fundo}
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
        naMesa={Boolean(fila.evento.naMesa)}
        onRemover={(i) => setSacola((s) => s.filter((_, j) => j !== i))}
        onMais={() => setTela('montar')}
        onEditarPerfil={() => setTela('entrada')}
        onPerfil={salvarPerfil}
        onEnviado={acompanhar}
      />
    )
  } else {
    conteudo = (
      <Entrada
        fila={fila}
        perfil={perfil}
        mesa={mesa}
        pagina={pagina}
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
    <div className={`lq lq--${tema} lq--tela-${tela}`} style={fila?.evento?.pagina?.cor ? ({ '--acento': pagina.cor } as React.CSSProperties) : undefined}>
      <div className="lq-fundo" aria-hidden="true">
        <img src={pagina.fundo} alt="" />
      </div>
      <div className="lq__palco" key={tela}>
        <TemaCtx.Provider value={tema}>{conteudo}</TemaCtx.Provider>
      </div>
    </div>
  )
}

/* ============================== Peças comuns ============================== */

const Seta = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
const Check = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
    <path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
const Voltar = ({ onClick }: { onClick: () => void }) => (
  <button type="button" className="lq-redondo lq-vidro" onClick={onClick} aria-label="Voltar">
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </button>
)
const IconeWhats = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    <path
      fill="currentColor"
      d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z"
    />
  </svg>
)

function Aviso({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <main className="lq-tela lq-centro">
      <Logo tone="dark" className="lq-logo" />
      <div className="lq-vidro lq-cartao">
        <h1 className="lq-titulo">{titulo}</h1>
        <p className="lq-texto">{texto}</p>
      </div>
    </main>
  )
}

/* ================================ Entrada ================================ */

function Entrada({
  fila,
  perfil,
  mesa,
  pagina,
  onContinuar,
  onBuscar,
}: {
  fila: EstadoFila
  perfil: Perfil
  mesa: string
  pagina: ReturnType<typeof paginaPadrao>
  onContinuar: (p: Perfil) => void
  onBuscar: () => void
}) {
  const [nome, setNome] = useState(perfil.nome)
  const [tel, setTel] = useState(formatarTelefone(perfil.telefone))
  const [tocado, setTocado] = useState(false)
  const telLimpo = limparTelefone(tel)
  const nomeLimpo = limparNome(nome)
  const ok = nomeValido(nomeLimpo) && telefoneValido(telLimpo)

  return (
    <main className="lq-entrada">
      <div className="lq-hero" aria-hidden="true">
        <img src={pagina.fundo} alt="" />
      </div>
      <header className="lq-topo">
        <Logo tone="dark" className="lq-logo" />
        {mesa && <span className="lq-chip lq-vidro">Mesa {mesa}</span>}
      </header>

      <section className="lq-folha lq-vidro">
        <p className="lq-sobre">{fila.evento?.nome}</p>
        <h1 className="lq-titulo lq-titulo--grande">
          {pagina.titulo} <em>{pagina.destaque}</em>
        </h1>
        <p className="lq-texto">{pagina.texto}</p>

        <form
          className="lq-form"
          onSubmit={(e) => {
            e.preventDefault()
            setTocado(true)
            setNome(nomeLimpo)
            setTel(ajustarTelefone(tel))
            if (ok) onContinuar({ nome: nomeLimpo, telefone: telLimpo })
          }}
        >
          <div className="lq-campos">
            <label className={`lq-campo${tocado && !nomeValido(nomeLimpo) ? ' is-erro' : ''}`}>
              <span>Nome</span>
              <input
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                onBlur={() => nome.trim() && setNome(nomeLimpo)}
                maxLength={40}
                autoComplete="given-name"
                autoCapitalize="words"
                placeholder="Seu primeiro nome"
              />
            </label>
            <label className={`lq-campo${tocado && !telefoneValido(telLimpo) ? ' is-erro' : ''}`}>
              <span>WhatsApp</span>
              <input
                value={tel}
                onChange={(e) => setTel(mascaraTelefone(e.target.value))}
                onBlur={() => setTel(ajustarTelefone(tel))}
                inputMode="tel"
                autoComplete="tel"
                placeholder="(71) 99999-9999"
              />
            </label>
          </div>
          {tocado && !telefoneValido(telLimpo) && <p className="lq-erro">{AVISO_TELEFONE}</p>}
          <button className="lq-btn" type="submit" disabled={fila.pausado}>
            {fila.motivo === 'pausado' ? 'Pedidos pausados no momento' : fila.pausado ? 'Muitos pedidos agora, aguarde' : pagina.botao}
            {!fila.pausado && <Seta />}
          </button>
        </form>
        <button type="button" className="lq-link" onClick={onBuscar}>
          Já pedi, quero acompanhar
        </button>
      </section>
    </main>
  )
}

/* ================================= Buscar ================================ */

function Buscar({ eventoId, telefone, onAchou, onVoltar }: { eventoId: string; telefone: string; onAchou: (id: string, telefone: string) => void; onVoltar: () => void }) {
  const [tel, setTel] = useState(formatarTelefone(telefone))
  const [res, setRes] = useState<{ id: string; codigo: string; status: StatusPedido }[] | null>(null)
  const [erro, setErro] = useState('')
  const [buscando, setBuscando] = useState(false)

  const buscar = async () => {
    setErro('')
    setBuscando(true)
    try {
      const r = await api.meusPedidos(limparTelefone(tel), eventoId)
      if (r.pedidos.length === 1) return onAchou(r.pedidos[0].id, limparTelefone(tel))
      setRes(r.pedidos)
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Erro ao buscar.')
    } finally {
      setBuscando(false)
    }
  }

  return (
    <main className="lq-tela lq-buscar">
      <header className="lq-barra">
        <Voltar onClick={onVoltar} />
      </header>
      <div className="lq-vidro lq-cartao">
        <p className="lq-sobre">Acompanhar</p>
        <h1 className="lq-titulo">
          Encontre seu <em>pedido</em>
        </h1>
        <p className="lq-texto">Digite o WhatsApp que você usou.</p>
        <form
          className="lq-form"
          onSubmit={(e) => {
            e.preventDefault()
            void buscar()
          }}
        >
          <div className="lq-campos">
            <label className="lq-campo">
              <span>WhatsApp</span>
              <input
                value={tel}
                onChange={(e) => setTel(mascaraTelefone(e.target.value))}
                onBlur={() => setTel(ajustarTelefone(tel))}
                inputMode="tel"
                autoComplete="tel"
                placeholder="(71) 99999-9999"
                autoFocus
              />
            </label>
          </div>
          {erro && <p className="lq-erro">{erro}</p>}
          <button className="lq-btn" type="submit" disabled={buscando || !telefoneValido(limparTelefone(tel))}>
            {buscando ? 'Procurando…' : 'Procurar'}
          </button>
        </form>
        {res && res.length === 0 && <p className="lq-texto lq-vazio">Nenhum pedido em aberto com esse número.</p>}
        {res && res.length > 1 && (
          <div className="lq-lista">
            {res.map((p) => (
              <button key={p.id} type="button" className="lq-linha" onClick={() => onAchou(p.id, limparTelefone(tel))}>
                <strong className="lq-mono">{p.codigo}</strong>
                <span>{p.status === 'pronto' ? 'Pronto' : 'Em preparo'}</span>
                <Seta />
              </button>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}

/* ================================= Montar ================================ */

const TITULOS: Record<string, [string, string]> = {
  fruta: ['Escolha a', 'fruta'],
  liquido: ['Agora, a', 'base'],
  extra: ['Um toque', 'final?'],
}
const TITULOS_GRUPO: Record<string, [string, string]> = {
  chocolate: ['Escolha o', 'chocolate'],
  coberturas: ['Quer uma', 'cobertura?'],
}
function tituloDoGrupo(g: Grupo): [string, string] {
  if (TITULOS_GRUPO[g.id]) return TITULOS_GRUPO[g.id]
  if (g.tipo === 'fruta' && g.max > 1) return ['Escolha as', 'frutas']
  if (g.tipo === 'extra' && g.min > 0) return [g.titulo, '']
  return TITULOS[g.tipo] ?? [g.titulo, '']
}
const SUB_LIQUIDO: Record<string, string> = {
  agua: 'Leve e natural',
  sprite: 'Com gás, docinha',
  'agua-gas': 'Com gás, sem açúcar',
  tonica: 'Amarguinha, com gás',
}

function Montar({
  produtos,
  fundo,
  pausado,
  onVoltar,
  onPronto,
}: {
  produtos: Produto[]
  fundo: string
  pausado: boolean
  onVoltar: () => void
  onPronto: (item: ItemEnviado) => void
}) {
  const escolherProduto = produtos.length !== 1
  const [produto, setProduto] = useState<Produto | null>(escolherProduto ? null : produtos[0])
  const [escolhas, setEscolhas] = useState<Record<string, string[]>>({})
  const [passo, setPasso] = useState(0)
  const [dir, setDir] = useState<1 | -1>(1)
  // Produto com opções prontas: primeiro escolhe uma pronta ou "montar do meu jeito"
  const [montando, setMontando] = useState(false)

  const temProntos = Boolean(produto?.prontos?.length)
  const grupos = produto && (montando || !temProntos) ? produto.grupos : []
  const passos: ('produto' | 'estilo' | Grupo)[] = [
    ...(escolherProduto ? (['produto'] as const) : []),
    ...(temProntos ? (['estilo'] as const) : []),
    ...grupos,
  ]
  const atual = passos[passo]
  const tema = useContext(TemaCtx)
  // Montando: o copo em pé na frente da foto (a do sabor, se houver, ou a do evento) desfocada
  const montandoCopo = Boolean(produto && produto.grupos.length && atual !== 'produto' && atual !== 'estilo')
  const foto = produto && montandoCopo ? fotoDoItem(produto, escolhas) : fundo
  const fotoTopo = produto && foto !== produto.img ? foto : fundo
  const completo = (g: Grupo) => (escolhas[g.id]?.length ?? 0) >= g.min

  const irPara = (prox: number) => {
    if (prox >= passos.length) {
      if (produto) onPronto({ produtoId: produto.id, escolhas })
      return
    }
    setDir(prox > passo ? 1 : -1)
    setPasso(prox)
  }
  const voltar = () => {
    if (passo === 0) return onVoltar()
    if (passos[passo - 1] === 'estilo') {
      setMontando(false)
      setEscolhas({})
    }
    irPara(passo - 1)
  }

  const tocar = (g: Grupo, id: string) => {
    const ids = escolhas[g.id] ?? []
    let novo: string[]
    if (ids.includes(id)) novo = ids.filter((x) => x !== id)
    else if (g.max === 1) novo = [id]
    else if (ids.length >= g.max) return
    else novo = [...ids, id]
    setEscolhas((e) => ({ ...e, [g.id]: novo }))
    if (g.max === 1 && !ids.includes(id)) window.setTimeout(() => irPara(passo + 1), 850)
  }

  // Deslizar: direita volta, esquerda avança (se o passo estiver completo)
  const toque = useRef<{ x: number; y: number } | null>(null)
  const aoTocar = (e: React.TouchEvent) => (toque.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })
  const aoSoltar = (e: React.TouchEvent) => {
    if (!toque.current) return
    const dx = e.changedTouches[0].clientX - toque.current.x
    const dy = e.changedTouches[0].clientY - toque.current.y
    toque.current = null
    if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx)) return
    if (dx > 0) voltar()
    else if (atual !== 'produto' && atual !== 'estilo' && atual && completo(atual)) irPara(passo + 1)
  }

  return (
    <main className="lq-tela lq-montar" onTouchStart={aoTocar} onTouchEnd={aoSoltar}>
      <div className={`lq-heroi${montandoCopo ? ' lq-heroi--palco' : ''}`} aria-hidden="true">
        <img key={fotoTopo} src={fotoTopo} alt="" />
        {montandoCopo && produto && (
          <div className="lq-heroi__copo">
            <Copinho visual={visualDe(produto, escolhas)} tema={tema} tamanho={150} palito={produto.id === 'fondue'} />
          </div>
        )}
      </div>
      <header className="lq-barra lq-barra--heroi">
        <Voltar onClick={voltar} />
        {typeof atual === 'object' && passos.length > 1 && (
          <span className="lq-passos">
            Passo {passo + 1} de {passos.length}
          </span>
        )}
      </header>
      <div className="lq-progresso" aria-hidden="true">
        {passos.map((_, i) => (
          <span key={i} className={i <= passo ? 'is-on' : ''} />
        ))}
      </div>

      {pausado && <p className="lq-alerta lq-vidro">Muitos pedidos agora. O preparo pode demorar um pouco mais.</p>}

      <section className={`lq-passo lq-passo--${dir > 0 ? 'frente' : 'tras'}`} key={passo}>
        {atual === 'produto' ? (
          <>
            <div className="lq-passo__cab">
              <h2 className="lq-titulo">
                O que vai <em>ser?</em>
              </h2>
            </div>
            <div className="lq-produtos">
              {produtos.map((pr, i) => (
                <button
                  key={pr.id}
                  type="button"
                  className={`lq-produto lq-vidro${produto?.id === pr.id ? ' is-on' : ''}`}
                  style={{ animationDelay: `${i * 60}ms` }}
                  onClick={() => {
                    if (!pr.grupos.length && !pr.prontos?.length) return onPronto({ produtoId: pr.id, escolhas: {} })
                    setProduto(pr)
                    setEscolhas({})
                    setMontando(false)
                    window.setTimeout(() => {
                      setDir(1)
                      setPasso(1)
                    }, 200)
                  }}
                >
                  <img src={pr.img} alt="" />
                  <span>
                    <strong>{pr.nome}</strong>
                    <small>{pr.descricao}</small>
                  </span>
                  <Seta />
                </button>
              ))}
            </div>
          </>
        ) : atual === 'estilo' ? (
          produto && <PassoEstilo
            produto={produto}
            onPronto={(x) => onPronto({ produtoId: produto.id, prontoId: x.id, escolhas: x.escolhas })}
            onMontar={() => {
              setMontando(true)
              setEscolhas({})
              setDir(1)
              setPasso(passo + 1)
            }}
          />
        ) : atual ? (
          <PassoGrupo
            g={atual}
            produto={produto!}
            escolhas={escolhas}
            ultimo={passo === passos.length - 1}
            onTocar={(id) => tocar(atual, id)}
            onSeguir={() => irPara(passo + 1)}
          />
        ) : null}
      </section>
    </main>
  )
}

/** Opções prontas do produto, com um toque; e "Montar do meu jeito". */
function PassoEstilo({ produto, onPronto, onMontar }: { produto: Produto; onPronto: (x: Pronto) => void; onMontar: () => void }) {
  return (
    <>
      <div className="lq-passo__cab">
        <p className="lq-sobre lq-sobre--acento">{produto.nome}</p>
        <h2 className="lq-titulo">
          Escolha o <em>seu</em>
        </h2>
        <p className="lq-ajuda">Uma da casa ou do seu jeito</p>
      </div>
      <div className="lq-prontos">
        {(produto.prontos ?? []).map((x, i) => (
          <button key={x.id} type="button" className="lq-pronto lq-vidro" style={{ animationDelay: `${i * 60}ms` }} onClick={() => onPronto(x)}>
            <Miniatura produto={produto} escolhas={x.escolhas} pronto={x} className="lq-pronto__copo" />
            <span className="lq-pronto__txt">
              <strong>{x.nome}</strong>
              <small>{x.descricao || descreverEscolhas(produto, x.escolhas).join(' · ')}</small>
            </span>
            <Seta />
          </button>
        ))}
        {podeMontar(produto) && (
          <button type="button" className="lq-pronto lq-pronto--montar lq-vidro" onClick={onMontar}>
            <span className="lq-pronto__copo lq-pronto__mais" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="26" height="26">
                <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
            </span>
            <span className="lq-pronto__txt">
              <strong>Montar do meu jeito</strong>
              <small>Escolha cada ingrediente</small>
            </span>
            <Seta />
          </button>
        )}
      </div>
    </>
  )
}

function PassoGrupo({
  g,
  produto,
  escolhas: todas,
  ultimo,
  onTocar,
  onSeguir,
}: {
  g: Grupo
  produto: Produto
  escolhas: Record<string, string[]>
  ultimo: boolean
  onTocar: (id: string) => void
  onSeguir: () => void
}) {
  const escolhas = todas[g.id] ?? []
  const [antes, destaque] = tituloDoGrupo(g)
  const ajuda = g.min === 0 ? (g.max > 1 ? `Opcional · até ${g.max}` : 'Opcional') : g.max > 1 ? `Escolha até ${g.max}` : 'Toque para escolher'

  return (
    <>
      <div className="lq-passo__cab">
        <p className="lq-sobre lq-sobre--acento">{produto.nome}</p>
        <h2 className="lq-titulo">
          {antes} <em>{destaque}</em>
        </h2>
        <p className="lq-ajuda">{ajuda}</p>
      </div>

      {g.tipo === 'fruta' && (
        <div className="lq-frutas">
          {g.opcoes.map((o, i) => (
            <button
              key={o.id}
              type="button"
              className={`lq-fruta lq-vidro${escolhas.includes(o.id) ? ' is-on' : ''}`}
              style={{ animationDelay: `${i * 35}ms`, ['--c' as string]: o.cor ?? '#ffb627' }}
              onClick={() => onTocar(o.id)}
              aria-pressed={escolhas.includes(o.id)}
            >
              <span className="lq-fruta__img">
                {o.img && (o.id === 'banana' && escolhas.includes(o.id) ? <BananaCortada src={o.img} /> : <img src={o.img} alt="" draggable={false} />)}
              </span>
              <span className="lq-fruta__nome">{o.nome}</span>
              <span className="lq-marca">
                <Check />
              </span>
            </button>
          ))}
        </div>
      )}

      {g.tipo === 'liquido' && (
        <div className="lq-vidro lq-extras">
          {g.opcoes.map((o) => {
            const on = escolhas.includes(o.id)
            return (
              <button key={o.id} type="button" className={`lq-extra lq-extra--radio${on ? ' is-on' : ''}`} onClick={() => onTocar(o.id)} aria-pressed={on}>
                <IconeExtra o={o} />
                <span className="lq-extra__txt">
                  {o.nome}
                  <small>{SUB_LIQUIDO[o.id] ?? (o.gas ? 'Com gás' : 'Sem gás')}</small>
                </span>
                <span className="lq-marca">
                  <Check />
                </span>
              </button>
            )
          })}
        </div>
      )}

      {g.tipo === 'extra' && (
        <>
          <div className="lq-vidro lq-extras">
            {g.opcoes.map((o) => {
              const on = escolhas.includes(o.id)
              return (
                <button
                  key={o.id}
                  type="button"
                  className={`lq-extra${g.max === 1 ? ' lq-extra--radio' : ''}${on ? ' is-on' : ''}`}
                  disabled={!on && g.max > 1 && escolhas.length >= g.max}
                  onClick={() => onTocar(o.id)}
                  aria-pressed={on}
                >
                  <IconeExtra o={o} />
                  <span className="lq-extra__txt">{o.nome}</span>
                  <span className="lq-marca">
                    <Check />
                  </span>
                </button>
              )
            })}
          </div>
        </>
      )}

      <div className="lq-pe">
        <Composicao produto={produto} escolhas={todas} />
        {(g.tipo === 'extra' || g.max > 1) && (
          <button className="lq-btn" type="button" onClick={onSeguir} disabled={escolhas.length < g.min}>
            {escolhas.length < g.min
              ? g.max > 1
                ? `Escolha até ${g.max}`
                : 'Escolha uma opção'
              : g.tipo === 'extra' && !escolhas.length
                ? 'Sem adicionais'
                : ultimo
                  ? 'Adicionar ao pedido'
                  : 'Continuar'}
            <Seta />
          </button>
        )}
      </div>
    </>
  )
}

/** O que já foi escolhido, em miniaturas reais e texto curto. */
function Composicao({ produto, escolhas }: { produto: Produto; escolhas: Record<string, string[]> }) {
  const ops = produto.grupos.flatMap((g) => (escolhas[g.id] ?? []).map((id) => g.opcoes.find((o) => o.id === id)).filter((o): o is Opcao => Boolean(o)))
  if (!ops.length) return null
  const principais = produto.grupos.filter((g) => g.tipo !== 'extra').flatMap((g) => (escolhas[g.id] ?? []).map((id) => g.opcoes.find((o) => o.id === id)?.nome ?? ''))
  const extras = produto.grupos.filter((g) => g.tipo === 'extra').flatMap((g) => (escolhas[g.id] ?? []).map((id) => g.opcoes.find((o) => o.id === id)?.nome ?? ''))
  return (
    <div className="lq-comp" aria-live="polite">
      <span className="lq-comp__fotos">
        {ops
          .filter((o) => o.img)
          .slice(0, 5)
          .map((o) => (
            <span key={o.id} className="lq-comp__foto">
              <img src={o.img} alt="" />
            </span>
          ))}
      </span>
      <span className="lq-comp__txt">
        <strong>{(principais.length ? principais : extras).filter(Boolean).join(' · ')}</strong>
        {principais.length > 0 && extras.length > 0 && <small>{extras.join(' · ')}</small>}
      </span>
    </div>
  )
}

/** Foto real do item: a da receita ou do sabor (cobre o quadro) ou o recorte da fruta principal. */
function Miniatura({ produto, escolhas, pronto, className }: { produto: Produto; escolhas: Record<string, string[]>; pronto?: Pronto; className?: string }) {
  const tema = useContext(TemaCtx)
  const foto = fotoDoItem(produto, escolhas, pronto)
  const usarFoto = foto !== produto.img || !produto.grupos.length
  return (
    <span className={`lq-mini${usarFoto ? ' lq-mini--foto' : ' lq-mini--copo'}${className ? ` ${className}` : ''}`}>
      {usarFoto ? <img src={foto} alt="" /> : <Copinho visual={visualDe(produto, escolhas)} tema={tema} tamanho={58} modo="pronto" palito={produto.id === 'fondue'} />}
    </span>
  )
}

/** Só foto de verdade: sem foto, a linha fica apenas com o nome. */
function IconeExtra({ o }: { o: Opcao }) {
  return o.img ? <img className="lq-extra__img" src={o.img} alt="" /> : null
}

/* ================================ Revisar ================================ */

function Revisar({
  produtos,
  sacola,
  perfil,
  eventoId,
  mesa,
  naMesa,
  onRemover,
  onMais,
  onEditarPerfil,
  onPerfil,
  onEnviado,
}: {
  produtos: Produto[]
  sacola: ItemEnviado[]
  perfil: Perfil
  eventoId: string
  mesa: string
  naMesa: boolean
  onRemover: (i: number) => void
  onMais: () => void
  onEditarPerfil: () => void
  onPerfil: (p: Perfil) => void
  onEnviado: (id: string) => void
}) {
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  // Quem chegou por "Já pedi" pode não ter nome salvo: pede aqui mesmo, sem sair da tela.
  const [pedirDados] = useState(() => !nomeValido(perfil.nome) || !telefoneValido(perfil.telefone))
  const [nome, setNome] = useState(perfil.nome)
  const [tel, setTel] = useState(formatarTelefone(perfil.telefone))
  // Entrega na mesa sem mesa no link (QR único): o convidado diz a mesa, se tiver
  const [mesaDigitada, setMesaDigitada] = useState('')
  // Trava contra toque duplo: o segundo toque chega antes do botão desabilitar.
  const travado = useRef(false)

  const enviar = async () => {
    if (travado.current) return
    let quem = perfil
    if (pedirDados) {
      quem = { nome: limparNome(nome), telefone: limparTelefone(tel) }
      setNome(quem.nome)
      setTel(ajustarTelefone(tel))
      if (!nomeValido(quem.nome)) return setErro('Informe seu nome.')
      if (!telefoneValido(quem.telefone)) return setErro(AVISO_TELEFONE)
      onPerfil(quem)
    }
    travado.current = true
    setErro('')
    setEnviando(true)
    prepararSom()
    try {
      const r = await api.criar({ e: eventoId, nome: quem.nome, telefone: quem.telefone, mesa: mesa || mesaDigitada.trim(), itens: sacola })
      onEnviado(r.id)
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Algo deu errado. Tente de novo.')
    } finally {
      travado.current = false
      setEnviando(false)
    }
  }

  return (
    <main className="lq-tela lq-revisar">
      <header className="lq-barra">
        <Voltar onClick={onMais} />
        <span className="lq-barra__titulo">Seu pedido</span>
      </header>

      <h1 className="lq-titulo lq-titulo--pagina">
        Tudo <em>certo?</em>
      </h1>

      {sacola.length === 0 && <p className="lq-texto lq-vazio">Seu pedido está vazio.</p>}

      <ul className="lq-itens">
        {sacola.map((it, i) => {
          const p = produtos.find((x) => x.id === it.produtoId)
          if (!p) return null
          const pr = it.prontoId ? p.prontos?.find((x) => x.id === it.prontoId) : undefined
          return (
            <li key={i} className="lq-item lq-vidro" style={{ animationDelay: `${i * 70}ms` }}>
              <Miniatura produto={p} escolhas={it.escolhas} pronto={pr} className="lq-item__copo" />
              <div className="lq-item__txt">
                <strong>{pr ? pr.nome : p.nome}</strong>
                <span>{[pr ? p.nome : '', ...descreverEscolhas(p, it.escolhas)].filter(Boolean).join(' · ')}</span>
              </div>
              <button type="button" className="lq-item__x" aria-label={`Remover ${p.nome}`} onClick={() => onRemover(i)}>
                <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            </li>
          )
        })}
      </ul>

      {sacola.length < limites.maxItensPorPedido && (
        <button type="button" className="lq-mais" onClick={onMais}>
          + Adicionar outra
        </button>
      )}

      <div className="lq-doca lq-vidro">
        {pedirDados ? (
          <div className="lq-campos">
            <label className="lq-campo">
              <span>Nome</span>
              <input
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                onBlur={() => nome.trim() && setNome(limparNome(nome))}
                maxLength={40}
                autoComplete="given-name"
                autoCapitalize="words"
                placeholder="Seu primeiro nome"
              />
            </label>
            <label className="lq-campo">
              <span>WhatsApp</span>
              <input
                value={tel}
                onChange={(e) => setTel(mascaraTelefone(e.target.value))}
                onBlur={() => setTel(ajustarTelefone(tel))}
                inputMode="tel"
                autoComplete="tel"
                placeholder="(71) 99999-9999"
              />
            </label>
          </div>
        ) : (
          <button type="button" className="lq-quem" onClick={onEditarPerfil}>
            <span className="lq-quem__avatar">{primeiroNome(perfil.nome).slice(0, 1).toUpperCase()}</span>
            <span className="lq-quem__txt">
              <strong>{perfil.nome}</strong>
              <small>{formatarTelefone(perfil.telefone)}</small>
            </span>
            <em>Editar</em>
          </button>
        )}
        {naMesa &&
          (mesa ? (
            <p className="lq-entrega">O garçom leva na mesa {mesa}.</p>
          ) : (
            <label className="lq-campo lq-campo--mesa">
              <span>Mesa</span>
              <input value={mesaDigitada} onChange={(e) => setMesaDigitada(e.target.value.slice(0, 12))} inputMode="numeric" placeholder="Número da mesa" />
              <small>{mesaDigitada.trim() ? 'O garçom leva na sua mesa.' : 'Sem mesa? Você retira no balcão.'}</small>
            </label>
          ))}
        {erro && <p className="lq-erro">{erro}</p>}
        <button className="lq-btn" type="button" disabled={enviando || !sacola.length} onClick={enviar}>
          {enviando ? 'Enviando…' : 'Enviar pedido'}
          {!enviando && <Seta />}
        </button>
      </div>
    </main>
  )
}

/* =============================== Acompanhar ============================== */

const ETAPAS = ['Recebido', 'Preparando', 'Pronto']

function Acompanhar({ id, telefone, fundo, msgPronto, onNovo }: { id: string; telefone: string; fundo: string; msgPronto: string; onNovo: () => void }) {
  const tema = useContext(TemaCtx)
  const [p, setP] = useState<StatusPublico | null>(null)
  const [erro, setErro] = useState('')
  // Aviso do WhatsApp: aparece uma vez por pedido, logo que ele é feito
  const chaveAviso = `gane:aviso-whats:${id}`
  const [avisoVisto, setAvisoVisto] = useState(() => localStorage.getItem(chaveAviso) === '1')
  const fecharAviso = () => {
    localStorage.setItem(chaveAviso, '1')
    setAvisoVisto(true)
  }
  const [confirmarCancelar, setConfirmarCancelar] = useState(false)
  const [cancelando, setCancelando] = useState(false)
  const cancelar = async () => {
    setCancelando(true)
    try {
      await api.cancelar(id)
      setConfirmarCancelar(false)
      await ler()
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Não deu para cancelar. Tente de novo.')
    } finally {
      setCancelando(false)
    }
  }
  const anterior = useRef<StatusPedido | null>(null)

  const ler = useCallback(async () => {
    try {
      const s = await api.status(id)
      setErro('')
      setP(s)
      if (anterior.current && emAndamento(anterior.current) && s.status === 'pronto') tocarAviso(3)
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
      document.title = alt ? 'Seu pedido está pronto!' : p.naMesa ? `Pedido ${p.codigo} a caminho` : `Retire o pedido ${p.codigo}`
    }, 1500)
    return () => {
      window.clearInterval(t)
      document.title = original
    }
  }, [p?.status, p?.codigo, p?.naMesa])

  if (!p) return <div className="lq-carregando">{erro || <span className="lq-gira" />}</div>

  if (p.status === 'entregue' || p.status === 'cancelado') {
    return (
      <main className="lq-tela lq-centro">
        <Logo tone="dark" className="lq-logo" />
        <div className="lq-vidro lq-cartao">
          <h1 className="lq-titulo">
            {p.status === 'entregue' ? (
              <>
                Bom proveito, <em>{primeiroNome(p.nome)}!</em>
              </>
            ) : (
              'Pedido cancelado'
            )}
          </h1>
          <p className="lq-texto">{p.status === 'entregue' ? 'Que tal mais uma?' : 'Quer pedir outra coisa?'}</p>
          <button className="lq-btn" type="button" onClick={onNovo}>
            Fazer novo pedido <Seta />
          </button>
        </div>
      </main>
    )
  }

  const pronto = p.status === 'pronto'
  const etapa = pronto ? 3 : p.status === 'preparando' ? 1 : 0

  return (
    <main className={`lq-tela lq-acomp${pronto ? ' is-pronto' : ''}`}>
      <header className="lq-barra lq-barra--centro">
        <Logo tone="dark" className="lq-logo" />
      </header>

      {p.itens[0]?.visual ? (
        <div className={`lq-acomp__foto lq-heroi--palco${pronto ? ' is-pronto' : ''}`} aria-hidden="true">
          <img src={fundo} alt="" />
          <div className="lq-heroi__copo">
            <Copinho visual={p.itens[0].visual} modo={pronto ? 'pronto' : etapa === 1 ? 'batendo' : 'montando'} tema={tema} tamanho={150} palito={p.itens[0].produtoId === 'fondue'} />
          </div>
        </div>
      ) : (
        <div className={`lq-acomp__foto${pronto ? ' is-pronto' : etapa === 1 ? ' is-preparando' : ''}`} aria-hidden="true">
          <img src={p.itens[0]?.img} alt="" />
        </div>
      )}

      <section className="lq-vidro lq-status">
        <p className="lq-sobre">{pronto ? (p.naMesa ? `A caminho da mesa ${p.mesa}` : 'Pronto para retirar') : `Olá, ${primeiroNome(p.nome)}`}</p>
        <h1 className="lq-titulo">
          {pronto && p.naMesa ? (
            <>
              Está pronto, <em>já vai até você.</em>
            </>
          ) : pronto ? (
            <>
              Pode buscar, <em>está pronto.</em>
            </>
          ) : etapa === 1 ? (
            <>
              Preparando <em>com carinho</em>
            </>
          ) : (
            <>
              Pedido <em>recebido</em>
            </>
          )}
        </h1>

        <div className="lq-codigo" aria-label={`Código ${p.codigo.split('').join(' ')}`}>
          <small>Seu código</small>
          <strong>
            {p.codigo.split('').map((l, i) => (
              <span key={i} style={{ animationDelay: `${0.15 + i * 0.1}s` }}>
                {l}
              </span>
            ))}
          </strong>
        </div>

        <ol className="lq-etapas" style={{ ['--feito' as string]: Math.min(etapa, 2) / 2 }}>
          {ETAPAS.map((nome, i) => (
            <li key={nome} className={i < etapa ? 'is-feito' : i === etapa ? 'is-atual' : ''}>
              <span className="lq-etapas__ponto">{i < etapa && <Check />}</span>
              {nome}
            </li>
          ))}
        </ol>

        <p className="lq-texto lq-destaque">
          {pronto ? (p.naMesa ? `O garçom leva na mesa ${p.mesa}. Pode ficar à vontade.` : msgPronto) : p.naFrente === 0 ? 'Você é o próximo.' : `${p.naFrente} ${p.naFrente === 1 ? 'pedido' : 'pedidos'} na sua frente.`}
        </p>
      </section>

      {!pronto && p.avisoWhats && !avisoVisto && (
        <div className="lq-modal" role="dialog" aria-modal="true" aria-labelledby="lq-modal-titulo" onClick={fecharAviso}>
          <div className="lq-modal__caixa lq-vidro" onClick={(e) => e.stopPropagation()}>
            <span className="lq-modal__icone">
              <IconeWhats />
            </span>
            <h2 id="lq-modal-titulo" className="lq-modal__titulo">
              Fique de olho no <em>WhatsApp</em>
            </h2>
            <p className="lq-modal__texto">Assim que seu pedido ficar pronto, mandamos uma mensagem para</p>
            {telefone && <strong className="lq-modal__tel">{formatarTelefone(telefone)}</strong>}
            <p className="lq-modal__texto">
              com o código <b>{p.codigo}</b>. Pode curtir a festa.
            </p>
            <button type="button" className="lq-btn" onClick={fecharAviso} autoFocus>
              Ok, entendi
            </button>
          </div>
        </div>
      )}

      <ul className="lq-vidro lq-resumo">
        {p.itens.map((l, i) => (
          <li key={i}>
            <span className="lq-resumo__qtd">{l.qtd}×</span>
            <span>
              <strong>{l.pronto ?? l.nome}</strong>
              {(l.pronto || l.detalhes.length > 0) && <small>{[l.pronto ? l.nome : '', ...l.detalhes].filter(Boolean).join(' · ')}</small>}
            </span>
          </li>
        ))}
      </ul>
      {/* Pode pedir mais enquanto este é preparado (este continua em "Já pedi, quero acompanhar") */}
      <button type="button" className="lq-mais" onClick={onNovo}>
        + Fazer outro pedido
      </button>
      <button type="button" className="lq-link lq-cancelar" onClick={() => setConfirmarCancelar(true)}>
        Cancelar este pedido
      </button>

      {confirmarCancelar && (
        <div className="lq-modal" role="dialog" aria-modal="true" aria-labelledby="lq-cancelar-titulo" onClick={() => !cancelando && setConfirmarCancelar(false)}>
          <div className="lq-modal__caixa lq-vidro" onClick={(e) => e.stopPropagation()}>
            <h2 id="lq-cancelar-titulo" className="lq-modal__titulo">
              Cancelar o pedido <em className="lq-modal__codigo">{p.codigo}</em>?
            </h2>
            <p className="lq-modal__texto">{p.status === 'novo' ? 'Ele ainda não começou a ser feito.' : 'A equipe já começou a preparar. Tudo bem, a gente avisa no carrinho.'}</p>
            <button type="button" className="lq-btn lq-btn--perigo" disabled={cancelando} onClick={cancelar}>
              {cancelando ? 'Cancelando…' : 'Sim, cancelar'}
            </button>
            <button type="button" className="lq-link" disabled={cancelando} onClick={() => setConfirmarCancelar(false)}>
              Não, manter o pedido
            </button>
          </div>
        </div>
      )}
      {erro && <p className="lq-erro">{erro}</p>}
    </main>
  )
}
