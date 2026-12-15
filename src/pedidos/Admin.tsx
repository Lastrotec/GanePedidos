import { useCallback, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Logo } from '../components/Logo'
import { api, ErroApi } from './api'
import { InstalarApp } from './Instalar'
import { gruposAroska, mascaraTelefone, paginaPadrao, paginaPadraoEn, slug, TEMAS, temasDoEvento, type Efeito, type Evento, type Grupo, type Opcao, type PaginaEvento, type Pedido, type Produto, type Pronto, type Tema, type TipoGrupo } from './cardapio'
import { EditorCardapio } from './EditorCardapio'
import { Entrar } from './Garcom'

type Aba = 'eventos' | 'catalogo' | 'relatorios' | 'sistema'

export function Admin() {
  const [pin, setPin] = useState<string | null>(null)
  useEffect(() => {
    document.title = 'Administração · Ganê'
  }, [])
  if (!pin) return <Entrar titulo="Administração" onEntrou={setPin} />
  return <Painel pin={pin} />
}

function Painel({ pin }: { pin: string }) {
  const [aba, setAba] = useState<Aba>('eventos')
  const [eventos, setEventos] = useState<Evento[]>([])
  const [catalogo, setCatalogo] = useState<Produto[]>([])
  const [msg, setMsg] = useState('')
  const [whats, setWhats] = useState<boolean | null>(null)

  const recarregar = useCallback(async () => {
    const r = await api.admin(pin)
    setEventos(r.eventos)
    setCatalogo(r.catalogo)
    setWhats(Boolean(r.whatsAutomatico))
  }, [pin])

  useEffect(() => {
    void recarregar()
  }, [recarregar])

  const avisar = useCallback((t: string) => {
    setMsg(t)
    window.setTimeout(() => setMsg(''), 3500)
  }, [])
  const falha = useCallback((e: unknown) => avisar(e instanceof ErroApi ? e.message : 'Algo deu errado.'), [avisar])

  return (
    <div className="gc gc-admin">
      <header className="gc-topo">
        <Logo className="gc-logo" />
        <span className="gc-evento gc-evento--fixo">Administração</span>
        <InstalarApp jeito="mini" />
        <a className="gc-mini" href="/garcom">
          Painel do garçom
        </a>
      </header>
      <nav className="gc-abas">
        {(
          [
            ['eventos', 'Eventos'],
            ['catalogo', 'Catálogo'],
            ['relatorios', 'Relatórios'],
            ['sistema', 'Sistema'],
          ] as [Aba, string][]
        ).map(([id, nome]) => (
          <button key={id} type="button" className={aba === id ? 'is-on' : ''} onClick={() => setAba(id)}>
            {nome}
          </button>
        ))}
      </nav>
      {msg && <div className="gc-faixa gc-faixa--msg">{msg}</div>}

      {aba === 'eventos' && <Eventos pin={pin} eventos={eventos} catalogo={catalogo} setEventos={setEventos} avisar={avisar} falha={falha} />}
      {aba === 'catalogo' && <Catalogo pin={pin} catalogo={catalogo} setCatalogo={setCatalogo} avisar={avisar} falha={falha} />}
      {aba === 'relatorios' && <Relatorios pin={pin} eventos={eventos} falha={falha} />}
      {aba === 'sistema' && <Sistema pin={pin} eventos={eventos} whats={whats} avisar={avisar} falha={falha} />}
    </div>
  )
}

interface Comum {
  pin: string
  avisar: (t: string) => void
  falha: (e: unknown) => void
}

/* -------------------------------- Eventos -------------------------------- */

function Eventos({ pin, eventos, catalogo, setEventos, avisar, falha }: Comum & { eventos: Evento[]; catalogo: Produto[]; setEventos: (e: Evento[]) => void }) {
  const [novo, setNovo] = useState({ nome: '', data: '', temas: ['refresh'] as Tema[] })
  const [aberto, setAberto] = useState<string | null>(null)

  const salvar = async (ev: Partial<Evento> & { temas?: Tema[] }) => {
    try {
      const r = await api.salvarEvento(pin, ev)
      setEventos(r.eventos)
      return true
    } catch (e) {
      falha(e)
      return false
    }
  }

  return (
    <main className="gc-pagina">
      <form
        className="gc-bloco gc-novo-evento"
        onSubmit={async (e) => {
          e.preventDefault()
          if (await salvar({ nome: novo.nome, data: novo.data || undefined, tema: novo.temas[0], temas: novo.temas })) {
            setNovo({ nome: '', data: '', temas: novo.temas })
            avisar('Evento criado.')
          }
        }}
      >
        <h2>Novo evento</h2>
        <div className="gc-linha">
          <input required placeholder="Nome do evento (ex.: Casamento Ana e João)" value={novo.nome} onChange={(e) => setNovo({ ...novo, nome: e.target.value })} />
          <input type="date" value={novo.data} onChange={(e) => setNovo({ ...novo, data: e.target.value })} aria-label="Data" />
        </div>
        <Temas valor={novo.temas} onChange={(temas) => setNovo({ ...novo, temas })} />
        <button className="gc-btn gc-btn--acento" type="submit">
          Criar evento
        </button>
      </form>

      {eventos.map((ev) => {
        const link = `https://pedidos.ganeeventos.com.br/?e=${ev.id}`
        const linkGarcom = `https://pedidos.ganeeventos.com.br/garcom?e=${ev.id}`
        return (
          <section key={ev.id} className={`gc-bloco gc-ev${ev.ativo ? '' : ' is-off'} gc-ev--${ev.tema}`}>
            <div className="gc-ev__cab">
              <div>
                <strong>{ev.nome}</strong>
                <small>
                  {ev.data ? new Date(ev.data + 'T12:00').toLocaleDateString('pt-BR') + ' · ' : ''}
                  {temasDoEvento(ev, catalogo).map((t) => TEMAS.find((x) => x.id === t)?.nome).join(' + ') || 'Sem produto ligado'} · {ev.naMesa ? 'garçom leva na mesa · ' : ''}{ev.ativo ? (ev.pausado ? 'pausado' : 'recebendo pedidos') : 'desativado'}
                </small>
              </div>
              <button type="button" className={`gc-switch${ev.ativo ? ' is-on' : ''}`} aria-label={ev.ativo ? 'Desativar' : 'Ativar'} onClick={() => salvar({ ...ev, ativo: !ev.ativo })} />
            </div>
            <div className="gc-ev__acoes">
              <a className="gc-mini" href={`/qrcodes?e=${ev.id}`} target="_blank" rel="noreferrer">
                QR Codes
              </a>
              <a className="gc-mini" href={`/garcom?e=${ev.id}`}>
                Abrir painel do garçom
              </a>
              <button type="button" className="gc-mini" onClick={() => navigator.clipboard?.writeText(link).then(() => avisar('Link do convidado copiado.'))}>
                Link do convidado
              </button>
              <button type="button" className="gc-mini" onClick={() => navigator.clipboard?.writeText(linkGarcom).then(() => avisar('Link do garçom copiado.'))}>
                Link do garçom
              </button>
              <button type="button" className="gc-mini" onClick={() => setAberto(aberto === ev.id ? null : ev.id)}>
                {aberto === ev.id ? 'Fechar' : 'Editar e cardápio'}
              </button>
            </div>
            {aberto === ev.id && (
              <EditarEvento
                pin={pin}
                falha={falha}
                ev={ev}
                catalogo={catalogo}
                onSalvar={async (d) => {
                  if (await salvar(d)) avisar('Evento salvo.')
                }}
                onCardapio={async (desligados) => {
                  const r = await api.fila_(pin, { e: ev.id, desligados })
                  setEventos(eventos.map((x) => (x.id === ev.id ? r.evento : x)))
                }}
                onExcluir={
                  ev.id === 'padrao'
                    ? undefined
                    : async () => {
                        if (!confirm(`Excluir o evento "${ev.nome}"? Os pedidos dele continuam no relatório até você apagar.`)) return
                        try {
                          setEventos((await api.excluirEvento(pin, ev.id)).eventos)
                          avisar('Evento excluído.')
                        } catch (e) {
                          falha(e)
                        }
                      }
                }
              />
            )}
          </section>
        )
      })}
    </main>
  )
}

/** O que o evento serve: dá para marcar mais de um. O primeiro marcado define o visual da página. */
function Temas({ valor, onChange }: { valor: Tema[]; onChange: (t: Tema[]) => void }) {
  return (
    <div className="gc-temas-bloco">
      <span className="gc-temas-rotulo">O que vai ter no evento (pode marcar mais de um)</span>
      <div className="gc-temas">
        {TEMAS.map((t) => {
          const on = valor.includes(t.id)
          return (
            <button
              key={t.id}
              type="button"
              aria-pressed={on}
              className={`gc-tema gc-tema--${t.id}${on ? ' is-on' : ''}`}
              onClick={() => {
                if (on && valor.length === 1) return
                onChange(on ? valor.filter((x) => x !== t.id) : [...valor, t.id])
              }}
            >
              <strong>{t.nome}</strong>
              <span>{t.descricao}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function EditarEvento({
  pin,
  falha,
  ev,
  catalogo,
  onSalvar,
  onCardapio,
  onExcluir,
}: {
  pin: string
  falha: (e: unknown) => void
  ev: Evento
  catalogo: Produto[]
  onSalvar: (e: Partial<Evento> & { temas?: Tema[] }) => Promise<void>
  onCardapio: (d: string[]) => Promise<void>
  onExcluir?: () => void
}) {
  const [f, setF] = useState(() => {
    const temas = temasDoEvento(ev, catalogo)
    return { nome: ev.nome, data: ev.data ?? '', temas: temas.length ? temas : [ev.tema] }
  })
  const tema = f.temas[0]
  const misto = f.temas.length > 1
  const [pg, setPg] = useState<PaginaEvento>(ev.pagina ?? {})
  const [naMesa, setNaMesa] = useState(Boolean(ev.naMesa))
  const padrao = paginaPadrao(tema, misto)
  const padraoEn = paginaPadraoEn(tema, misto)
  type Texto = 'titulo' | 'destaque' | 'texto' | 'botao' | 'pronto'
  const campo = (k: Texto, rotulo: string, max: number) => (
    <label className="gc-campo">
      <span>{rotulo}</span>
      <input value={pg[k] ?? ''} maxLength={max} placeholder={padrao[k]} onChange={(e) => setPg({ ...pg, [k]: e.target.value })} />
    </label>
  )
  const campoEn = (k: Texto, rotulo: string, max: number) => (
    <label className="gc-campo">
      <span>{rotulo}</span>
      <input lang="en" value={pg.en?.[k] ?? ''} maxLength={max} placeholder={padraoEn[k]} onChange={(e) => setPg({ ...pg, en: { ...pg.en, [k]: e.target.value } })} />
    </label>
  )
  return (
    <div className="gc-ev__editar">
      <div className="gc-linha">
        <input value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} aria-label="Nome" />
        <input type="date" value={f.data} onChange={(e) => setF({ ...f, data: e.target.value })} aria-label="Data" />
      </div>
      <Temas valor={f.temas} onChange={(temas) => setF({ ...f, temas })} />

      <div className="gc-opcao-linha">
        <span>
          <strong>Garçom leva na mesa</strong>
          <small>{naMesa ? 'O garçom leva o pedido até a mesa do QR. Sem mesa, o convidado retira no balcão.' : 'Desligado: o convidado retira no balcão com o código.'}</small>
        </span>
        <button type="button" className={`gc-switch${naMesa ? ' is-on' : ''}`} aria-label="Garçom leva na mesa" aria-pressed={naMesa} onClick={() => setNaMesa(!naMesa)} />
      </div>

      <h3 className="gc-sub">Página do convidado</h3>
      <p className="gc-editor__ajuda">Deixe em branco para usar o texto padrão (em cinza).</p>
      <div className="gc-pagina-ev">
        <div className="gc-pagina-ev__campos">
          {campo('titulo', 'Título', 40)}
          {campo('destaque', 'Destaque do título (colorido)', 30)}
          {campo('texto', 'Texto abaixo do título', 140)}
          {campo('botao', 'Botão', 30)}
          {campo('pronto', 'Mensagem quando fica pronto', 90)}
          <details className="gc-en">
            <summary>Textos em inglês (para quem escolhe EN)</summary>
            <p className="gc-editor__ajuda">Em branco, vale o texto padrão em inglês (em cinza).</p>
            {campoEn('titulo', 'Title', 40)}
            {campoEn('destaque', 'Highlight', 30)}
            {campoEn('texto', 'Text', 140)}
            {campoEn('botao', 'Button', 30)}
            {campoEn('pronto', 'Ready message', 90)}
          </details>
          <label className="gc-campo gc-campo--cor">
            <span>Cor de destaque</span>
            <input type="color" value={pg.cor ?? padrao.cor} onChange={(e) => setPg({ ...pg, cor: e.target.value })} />
            {pg.cor && (
              <button type="button" className="gc-mini" onClick={() => setPg({ ...pg, cor: undefined })}>
                Usar padrão
              </button>
            )}
          </label>
        </div>
        <div className="gc-pagina-ev__foto">
          <span>Foto de fundo</span>
          <Imagem pin={pin} recorte={false} src={pg.fundo ?? padrao.fundo} falha={falha} onChange={(url) => setPg({ ...pg, fundo: url })} />
          {pg.fundo && (
            <button type="button" className="gc-mini" onClick={() => setPg({ ...pg, fundo: undefined })}>
              Usar foto padrão
            </button>
          )}
          {/* Prévia */}
          <div className="gc-previa" style={{ backgroundImage: `url(${pg.fundo ?? padrao.fundo})` }}>
            <div className="gc-previa__folha">
              <small>{f.nome}</small>
              <strong>
                {pg.titulo || padrao.titulo} <em style={{ color: pg.cor ?? padrao.cor }}>{pg.destaque || padrao.destaque}</em>
              </strong>
              <p>{pg.texto || padrao.texto}</p>
              <span>{pg.botao || padrao.botao}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="gc-linha">
        <button
          type="button"
          className="gc-btn gc-btn--acento"
          onClick={() => onSalvar({ id: ev.id, ativo: ev.ativo, nome: f.nome, data: f.data || undefined, tema, temas: f.temas, pagina: pg, naMesa })}
        >
          Salvar evento
        </button>
        {onExcluir && (
          <button type="button" className="gc-btn gc-btn--perigo" onClick={onExcluir}>
            Excluir
          </button>
        )}
      </div>
      <h3 className="gc-sub">Cardápio deste evento</h3>
      <EditorCardapio key={ev.desligados.join()} catalogo={catalogo} desligados={ev.desligados} onSalvar={onCardapio} />
    </div>
  )
}

/* -------------------------------- Catálogo ------------------------------- */

const EFEITOS: { id: Efeito | ''; nome: string }[] = [
  { id: '', nome: 'Sem animação' },
  { id: 'calda', nome: 'Calda escorrendo' },
  { id: 'po', nome: 'Pó caindo' },
  { id: 'folha', nome: 'Folhinhas' },
  { id: 'pedaco', nome: 'Pedacinhos' },
]
const TIPOS: { id: TipoGrupo; nome: string }[] = [
  { id: 'fruta', nome: 'Fruta' },
  { id: 'liquido', nome: 'Líquido' },
  { id: 'extra', nome: 'Adicionais' },
]

type Envio = { arquivo: File; previa: string; transparente: boolean; recortada?: Blob; previaRecorte?: string; etapa: 'escolher' | 'recortando' | 'ver' | 'enviando'; erro?: string }

/**
 * Botão de imagem do cardápio. Ao escolher um arquivo, pergunta se é para
 * remover o fundo (feito no próprio navegador) ou enviar como está.
 */
function Imagem({
  pin,
  src,
  onChange,
  falha,
  recorte = true,
  rotulo = '+ PNG',
  dica,
}: {
  pin: string
  src?: string
  onChange: (url: string) => void
  falha: (e: unknown) => void
  recorte?: boolean
  rotulo?: string
  dica?: string
}) {
  const [enviando, setEnviando] = useState(false)
  const [envio, setEnvio] = useState<Envio | null>(null)

  const fechar = () => {
    if (envio) {
      URL.revokeObjectURL(envio.previa)
      if (envio.previaRecorte) URL.revokeObjectURL(envio.previaRecorte)
    }
    setEnvio(null)
  }

  const enviar = async (blob: Blob, preparar: boolean) => {
    setEnviando(true)
    setEnvio((e) => (e ? { ...e, etapa: 'enviando', erro: undefined } : e))
    try {
      const { prepararImagem } = await import('./recorte')
      const { url } = await api.upload(pin, preparar ? await prepararImagem(blob, recorte ? 800 : 1400) : blob)
      onChange(url)
      fechar()
    } catch (err) {
      if (envio) setEnvio((e) => (e ? { ...e, etapa: e.recortada ? 'ver' : 'escolher' } : e))
      falha(err)
    } finally {
      setEnviando(false)
    }
  }

  const recortar = async () => {
    if (!envio) return
    setEnvio({ ...envio, etapa: 'recortando', erro: undefined })
    try {
      const { removerFundo } = await import('./recorte')
      const blob = await removerFundo(envio.arquivo)
      setEnvio((e) => (e ? { ...e, etapa: 'ver', recortada: blob, previaRecorte: URL.createObjectURL(blob) } : e))
    } catch {
      setEnvio((e) => (e ? { ...e, etapa: 'escolher', erro: 'Não foi possível remover o fundo neste aparelho. Envie a imagem já sem fundo.' } : e))
    }
  }

  const modal =
    envio &&
    createPortal(
      <div className="gc-recorte" role="dialog" aria-modal="true" aria-label="Enviar imagem">
        <div className="gc-recorte__caixa">
          <div className={`gc-recorte__previa${envio.etapa === 'recortando' ? ' is-recortando' : ''}`}>
            <img src={envio.previaRecorte ?? envio.previa} alt="" />
          </div>
          {envio.etapa === 'recortando' ? (
            <p className="gc-recorte__texto">Removendo o fundo… Na primeira vez demora um pouco mais.</p>
          ) : envio.etapa === 'ver' || (envio.etapa === 'enviando' && envio.recortada) ? (
            <>
              <p className="gc-recorte__texto">Ficou bom?</p>
              <div className="gc-recorte__acoes">
                <button type="button" className="gc-btn gc-btn--escuro" disabled={envio.etapa === 'enviando'} onClick={() => void enviar(envio.recortada!, false)}>
                  {envio.etapa === 'enviando' ? 'Enviando…' : 'Usar sem fundo'}
                </button>
                <button type="button" className="gc-btn" disabled={envio.etapa === 'enviando'} onClick={() => void enviar(envio.arquivo, true)}>
                  Usar a original
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="gc-recorte__texto">{envio.transparente ? 'Esta imagem já está sem fundo.' : 'Quer tirar o fundo desta imagem?'}</p>
              {envio.erro && <p className="gc-recorte__erro">{envio.erro}</p>}
              <div className="gc-recorte__acoes">
                <button type="button" className={`gc-btn${envio.transparente ? '' : ' gc-btn--escuro'}`} disabled={envio.etapa === 'enviando'} onClick={() => void recortar()}>
                  Remover fundo
                </button>
                <button type="button" className={`gc-btn${envio.transparente ? ' gc-btn--escuro' : ''}`} disabled={envio.etapa === 'enviando'} onClick={() => void enviar(envio.arquivo, true)}>
                  {envio.etapa === 'enviando' ? 'Enviando…' : 'Já está sem fundo'}
                </button>
              </div>
            </>
          )}
          <button type="button" className="gc-recorte__cancelar" disabled={envio.etapa === 'enviando'} onClick={fechar}>
            Cancelar
          </button>
        </div>
      </div>,
      document.querySelector('.gc') ?? document.body,
    )

  return (
    <>
      <label className={`gc-img${enviando ? ' is-enviando' : ''}${recorte ? '' : ' gc-img--foto'}`} title={dica ?? (recorte ? 'Trocar imagem (dá para remover o fundo)' : 'Trocar imagem')}>
        {src ? <img src={src} alt="" /> : <span>{rotulo}</span>}
        <input
          type="file"
          accept="image/png,image/webp,image/jpeg"
          hidden
          onChange={async (e) => {
            const arq = e.target.files?.[0]
            e.target.value = ''
            if (!arq) return
            if (!recorte) return void enviar(arq, true)
            const { temTransparencia } = await import('./recorte')
            const transparente = await temTransparencia(arq).catch(() => false)
            setEnvio({ arquivo: arq, previa: URL.createObjectURL(arq), transparente, etapa: 'escolher' })
          }}
        />
      </label>
      {modal}
    </>
  )
}

const idUnico = (base: string, usados: string[]) => {
  const b = slug(base) || 'item'
  let id = b
  for (let n = 2; usados.includes(id); n++) id = `${b}-${n}`
  return id
}

function Catalogo({ pin, catalogo, setCatalogo, avisar, falha }: Comum & { catalogo: Produto[]; setCatalogo: (c: Produto[]) => void }) {
  const [rascunho, setRascunho] = useState<Produto[]>(catalogo)
  const [alterado, setAlterado] = useState(false)
  const [aberto, setAberto] = useState<string | null>(catalogo[0]?.id ?? null)

  useEffect(() => {
    setRascunho(catalogo)
    setAlterado(false)
  }, [catalogo])

  const mudar = (fn: (c: Produto[]) => Produto[]) => {
    setRascunho((c) => fn(structuredClone(c)))
    setAlterado(true)
  }
  const mudarProduto = (pid: string, fn: (p: Produto) => void) =>
    mudar((c) => {
      const p = c.find((x) => x.id === pid)
      if (p) fn(p)
      return c
    })

  const novoProduto = (montavel: boolean) => {
    const nome = prompt(montavel ? 'Nome do produto montável (ex.: Aroska de frutas vermelhas)' : 'Nome do produto (ex.: Cascata de chocolate)')
    if (!nome?.trim()) return
    const id = idUnico(nome, rascunho.map((p) => p.id))
    mudar((c) => [...c, { id, nome: nome.trim(), descricao: '', img: '/frutas/morango.png', grupos: montavel ? gruposAroska() : [] }])
    setAberto(id)
  }

  const salvar = async () => {
    try {
      const r = await api.salvarCatalogo(pin, rascunho)
      setCatalogo(r.catalogo)
      avisar('Catálogo salvo.')
    } catch (e) {
      falha(e)
    }
  }

  return (
    <main className="gc-pagina">
      <p className="gc-editor__ajuda">Aqui fica tudo o que a Ganê sabe servir. Em cada evento você escolhe o que estará disponível.</p>
      {rascunho.map((p, pi) => (
        <section key={p.id} className="gc-bloco gc-prod">
          <div className="gc-prod__cab">
            <Imagem pin={pin} src={p.img} falha={falha} onChange={(url) => mudarProduto(p.id, (x) => (x.img = url))} />
            <div className="gc-prod__campos">
              <input value={p.nome} onChange={(e) => mudarProduto(p.id, (x) => (x.nome = e.target.value))} aria-label="Nome do produto" />
              <input value={p.descricao} placeholder="Descrição curta" onChange={(e) => mudarProduto(p.id, (x) => (x.descricao = e.target.value))} aria-label="Descrição" />
            </div>
            <button type="button" className="gc-mini" onClick={() => setAberto(aberto === p.id ? null : p.id)}>
              {aberto === p.id ? 'Fechar' : `${p.grupos.length ? 'Opções' : 'Simples'}`}
            </button>
          </div>
          {aberto === p.id && (
            <div className="gc-prod__corpo">
              {p.grupos.length > 0 && (
                <label className="gc-check gc-prod__montar">
                  <input
                    type="checkbox"
                    checked={p.personalizavel !== false}
                    onChange={(e) => mudarProduto(p.id, (x) => (x.personalizavel = e.target.checked ? undefined : false))}
                  />
                  Cliente pode montar do jeito dele
                </label>
              )}
              {p.grupos.length > 0 && (
                <ProntosEditor
                  pin={pin}
                  p={p}
                  falha={falha}
                  onChange={(fn) => mudarProduto(p.id, (x) => fn(x))}
                />
              )}
              <h3 className="gc-prod__sub">Ingredientes</h3>
              {p.grupos.map((g, gi) => (
                <GrupoEditor
                  key={g.id}
                  pin={pin}
                  g={g}
                  falha={falha}
                  onChange={(fn) => mudarProduto(p.id, (x) => fn(x.grupos[gi]))}
                  onRemover={() => confirm(`Remover o grupo "${g.titulo}"?`) && mudarProduto(p.id, (x) => x.grupos.splice(gi, 1))}
                />
              ))}
              <div className="gc-linha">
                <button
                  type="button"
                  className="gc-mini"
                  onClick={() =>
                    mudarProduto(p.id, (x) => {
                      const id = idUnico('grupo', x.grupos.map((y) => y.id))
                      x.grupos.push({ id, tipo: 'extra', titulo: 'Adicionais', ajuda: 'Opcional', min: 0, max: 1, opcoes: [] })
                    })
                  }
                >
                  + Grupo de opções
                </button>
                <button
                  type="button"
                  className="gc-mini gc-mini--perigo"
                  onClick={() => confirm(`Remover "${p.nome}" do catálogo?`) && mudar((c) => c.filter((_, i) => i !== pi))}
                >
                  Remover produto
                </button>
              </div>
            </div>
          )}
        </section>
      ))}
      <div className="gc-linha">
        <button type="button" className="gc-btn" onClick={() => novoProduto(true)}>
          + Produto montável
        </button>
        <button type="button" className="gc-btn" onClick={() => novoProduto(false)}>
          + Produto simples
        </button>
      </div>
      <div className="gc-editor__salvar">
        <button type="button" className="gc-btn gc-btn--acento" disabled={!alterado} onClick={salvar}>
          {alterado ? 'Salvar catálogo' : 'Tudo salvo'}
        </button>
      </div>
    </main>
  )
}

/** Opções prontas: nome, descrição e os ingredientes marcados com toques. */
function ProntosEditor({ pin, p, onChange, falha }: { pin: string; p: Produto; onChange: (fn: (p: Produto) => void) => void; falha: (e: unknown) => void }) {
  const prontos = p.prontos ?? []
  const mudar = (i: number, fn: (x: Pronto) => void) => onChange((x) => fn(x.prontos![i]))
  return (
    <div className="gc-prontos">
      <h3 className="gc-prod__sub">Opções prontas</h3>
      {!prontos.length && <p className="gc-editor__ajuda">Nenhuma. O convidado só monta do jeito dele.</p>}
      {prontos.map((x, i) => (
        <div key={x.id} className="gc-pronto">
          <div className="gc-pronto__cab">
            <Imagem pin={pin} src={x.img} falha={falha} onChange={(url) => mudar(i, (y) => (y.img = url))} />
            <div className="gc-prod__campos">
              <input value={x.nome} onChange={(e) => mudar(i, (y) => (y.nome = e.target.value))} aria-label="Nome da opção pronta" />
              <input value={x.descricao ?? ''} placeholder="Descrição (opcional)" onChange={(e) => mudar(i, (y) => (y.descricao = e.target.value))} aria-label="Descrição" />
            </div>
            <button type="button" className="gc-mini gc-mini--perigo" onClick={() => confirm(`Remover "${x.nome}"?`) && onChange((y) => y.prontos!.splice(i, 1))}>
              Remover
            </button>
          </div>
          {p.grupos.map((g) => {
            const sel = x.escolhas[g.id] ?? []
            return (
              <div key={g.id} className="gc-pronto__grupo">
                <span>{g.titulo}</span>
                <div className="gc-editor__opcoes">
                  {g.opcoes.map((o) => {
                    const on = sel.includes(o.id)
                    return (
                      <button
                        key={o.id}
                        type="button"
                        className={`gc-opcao${on ? ' is-on' : ''}`}
                        aria-pressed={on}
                        onClick={() =>
                          mudar(i, (y) => {
                            const atual = y.escolhas[g.id] ?? []
                            if (atual.includes(o.id)) y.escolhas[g.id] = atual.filter((id) => id !== o.id)
                            else y.escolhas[g.id] = g.max === 1 ? [o.id] : [...atual, o.id].slice(-g.max)
                          })
                        }
                      >
                        {o.img ? <img src={o.img} alt="" /> : <span className="gc-opcao__cor" style={{ background: o.cor ?? '#888' }} />}
                        <span>{o.nome}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      ))}
      <button
        type="button"
        className="gc-mini"
        onClick={() => {
          const nome = prompt('Nome da opção pronta (ex.: Copinho tropical)')
          if (!nome?.trim()) return
          onChange((y) => {
            y.prontos = [...(y.prontos ?? []), { id: idUnico(nome, (y.prontos ?? []).map((z) => z.id)), nome: nome.trim(), escolhas: {} }]
          })
        }}
      >
        + Opção pronta
      </button>
    </div>
  )
}

function GrupoEditor({
  pin,
  g,
  onChange,
  onRemover,
  falha,
}: {
  pin: string
  g: Grupo
  onChange: (fn: (g: Grupo) => void) => void
  onRemover: () => void
  falha: (e: unknown) => void
}) {
  const mudarOp = (oi: number, fn: (o: Opcao) => void) => onChange((x) => fn(x.opcoes[oi]))
  return (
    <div className="gc-grupo">
      <div className="gc-grupo__cab">
        <input value={g.titulo} onChange={(e) => onChange((x) => (x.titulo = e.target.value))} aria-label="Título do grupo" />
        <select value={g.tipo} onChange={(e) => onChange((x) => (x.tipo = e.target.value as TipoGrupo))} aria-label="Tipo">
          {TIPOS.map((t) => (
            <option key={t.id} value={t.id}>
              {t.nome}
            </option>
          ))}
        </select>
        <label>
          mín
          <input type="number" min={0} max={5} value={g.min} onChange={(e) => onChange((x) => (x.min = Number(e.target.value)))} />
        </label>
        <label>
          máx
          <input type="number" min={1} max={5} value={g.max} onChange={(e) => onChange((x) => (x.max = Number(e.target.value)))} />
        </label>
        <button type="button" className="gc-mini gc-mini--perigo" onClick={onRemover}>
          Remover grupo
        </button>
      </div>
      <div className="gc-ops">
        {g.opcoes.map((o, oi) => (
          <div key={o.id} className="gc-op">
            <Imagem pin={pin} src={o.img} falha={falha} onChange={(url) => mudarOp(oi, (x) => (x.img = url))} />
            {g.tipo === 'fruta' && (
              <Imagem
                pin={pin}
                recorte={false}
                rotulo="+ Foto"
                dica="Foto do produto pronto com este sabor. Aparece no topo quando o convidado escolhe."
                src={o.foto}
                falha={falha}
                onChange={(url) => mudarOp(oi, (x) => (x.foto = url))}
              />
            )}
            <input value={o.nome} onChange={(e) => mudarOp(oi, (x) => (x.nome = e.target.value))} aria-label="Nome" />
            <input type="color" value={o.cor ?? '#ffb627'} onChange={(e) => mudarOp(oi, (x) => (x.cor = e.target.value))} aria-label="Cor na animação" title="Cor na animação" />
            {g.tipo === 'liquido' && (
              <label className="gc-check">
                <input type="checkbox" checked={!!o.gas} onChange={(e) => mudarOp(oi, (x) => (x.gas = e.target.checked || undefined))} />
                gás
              </label>
            )}
            {g.tipo === 'extra' && (
              <select value={o.efeito ?? ''} onChange={(e) => mudarOp(oi, (x) => (x.efeito = (e.target.value || undefined) as Efeito | undefined))} aria-label="Animação">
                {EFEITOS.map((ef) => (
                  <option key={ef.id} value={ef.id}>
                    {ef.nome}
                  </option>
                ))}
              </select>
            )}
            <button type="button" className="gc-x" aria-label={`Remover ${o.nome}`} onClick={() => onChange((x) => x.opcoes.splice(oi, 1))}>
              ×
            </button>
          </div>
        ))}
        <button
          type="button"
          className="gc-mini"
          onClick={() => {
            const nome = prompt('Nome da opção')
            if (!nome?.trim()) return
            onChange((x) => x.opcoes.push({ id: idUnico(nome, x.opcoes.map((y) => y.id)), nome: nome.trim(), cor: '#ffb627' }))
          }}
        >
          + Opção
        </button>
      </div>
    </div>
  )
}

/* ------------------------------- Relatórios ------------------------------ */

const STATUS_NOME: Record<string, string> = { novo: 'Em preparo', pronto: 'Pronto', entregue: 'Entregue', cancelado: 'Cancelado' }

function baixarPlanilha(nome: string, linhas: (string | number)[][]) {
  const cel = (v: string | number) => {
    const s = String(v)
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const csv = '﻿' + linhas.map((l) => l.map(cel).join(';')).join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  a.download = nome
  a.click()
  URL.revokeObjectURL(a.href)
}

function Relatorios({ pin, eventos, falha }: { pin: string; eventos: Evento[]; falha: (e: unknown) => void }) {
  const [eid, setEid] = useState(eventos[0]?.id ?? '')
  const [pedidos, setPedidos] = useState<Pedido[] | null>(null)

  useEffect(() => {
    if (!eid) return
    setPedidos(null)
    api
      .relatorio(pin, eid)
      .then((r) => setPedidos(r.pedidos))
      .catch(falha)
  }, [pin, eid, falha])

  const ev = eventos.find((e) => e.id === eid)
  const stats = useMemo(() => {
    if (!pedidos) return null
    const validos = pedidos.filter((p) => p.status !== 'cancelado')
    const itens = validos.reduce((s, p) => s + p.itens.reduce((t, l) => t + l.qtd, 0), 0)
    const espera = validos.filter((p) => p.prontoEm).map((p) => (p.prontoEm! - p.criadoEm) / 60000)
    const media = espera.length ? espera.reduce((a, b) => a + b, 0) / espera.length : 0
    const ranking = new Map<string, number>()
    for (const p of validos) for (const l of p.itens) for (const d of [l.pronto ? `${l.nome} ${l.pronto}` : l.nome, ...l.detalhes]) ranking.set(d, (ranking.get(d) ?? 0) + l.qtd)
    const top = [...ranking.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10)
    const maxTop = top[0]?.[1] ?? 1
    return { total: validos.length, cancelados: pedidos.length - validos.length, itens, media, top, maxTop }
  }, [pedidos])

  const exportar = () => {
    if (!pedidos || !ev) return
    const hora = (t?: number) => (t ? new Date(t).toLocaleString('pt-BR') : '')
    const linhas: (string | number)[][] = [['Código', 'Nome', 'WhatsApp', 'Mesa', 'Status', 'Pedido em', 'Pronto em', 'Espera (min)', 'Qtd', 'Produto', 'Escolhas']]
    for (const p of pedidos)
      for (const l of p.itens)
        linhas.push([
          p.codigo,
          p.nome,
          p.telefone,
          p.mesa,
          STATUS_NOME[p.status] ?? p.status,
          hora(p.criadoEm),
          hora(p.prontoEm),
          p.prontoEm ? Math.round((p.prontoEm - p.criadoEm) / 6000) / 10 : '',
          l.qtd,
          l.pronto ? `${l.nome} (${l.pronto})` : l.nome,
          l.detalhes.join(', '),
        ])
    baixarPlanilha(`gane-${ev.id}-${new Date().toISOString().slice(0, 10)}.csv`, linhas)
  }

  return (
    <main className="gc-pagina">
      <div className="gc-linha">
        <select className="gc-evento" value={eid} onChange={(e) => setEid(e.target.value)} aria-label="Evento">
          {eventos.map((e) => (
            <option key={e.id} value={e.id}>
              {e.nome}
            </option>
          ))}
        </select>
        <button type="button" className="gc-btn gc-btn--acento" disabled={!pedidos?.length} onClick={exportar}>
          Baixar planilha (Excel)
        </button>
      </div>
      {!stats ? (
        <p className="gc-vazio">Carregando…</p>
      ) : (
        <>
          <div className="gc-stats">
            <div>
              <b>{stats.total}</b>
              <span>pedidos</span>
            </div>
            <div>
              <b>{stats.itens}</b>
              <span>itens servidos</span>
            </div>
            <div>
              <b>{stats.media ? stats.media.toFixed(1) : '–'}</b>
              <span>min de espera média</span>
            </div>
            <div>
              <b>{stats.cancelados}</b>
              <span>cancelados</span>
            </div>
          </div>
          {stats.top.length > 0 && (
            <section className="gc-bloco">
              <h2>Mais pedidos</h2>
              <ul className="gc-ranking">
                {stats.top.map(([nome, n]) => (
                  <li key={nome}>
                    <span>{nome.replace(/^\+ /, '')}</span>
                    <i style={{ width: `${(n / stats.maxTop) * 100}%` }} />
                    <b>{n}</b>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </main>
  )
}

/* -------------------------------- Sistema -------------------------------- */

function TesteWhats({ pin, whats, falha }: { pin: string; whats: boolean | null; falha: (e: unknown) => void }) {
  const [tel, setTel] = useState('')
  const [tipo, setTipo] = useState<'pronto' | 'mesa' | 'pronto-en'>('pronto')
  const [enviando, setEnviando] = useState(false)
  const [res, setRes] = useState<{ ok: boolean; detalhe: string } | null>(null)
  return (
    <section className="gc-bloco">
      <h2>WhatsApp automático</h2>
      <p className={`gc-whats-status${whats ? ' is-ok' : ''}`}>
        <i />
        {whats === null ? 'Verificando…' : whats ? 'Configurado. Os avisos saem sozinhos.' : 'Ainda não configurado. Enquanto isso, o garçom avisa pelo botão do painel.'}
      </p>
      <p className="gc-editor__ajuda">Manda uma mensagem de teste com dados de exemplo (Teste, código ABC) e mostra o que a Meta respondeu.</p>
      <div className="gc-linha">
        <input value={tel} onChange={(e) => setTel(mascaraTelefone(e.target.value))} inputMode="tel" placeholder="(71) 99999-9999" aria-label="WhatsApp para o teste" />
        <select className="gc-evento" value={tipo} onChange={(e) => setTipo(e.target.value as typeof tipo)} aria-label="Modelo">
          <option value="pronto">Pedido pronto (balcão)</option>
          <option value="mesa">Pedido pronto (na mesa)</option>
          <option value="pronto-en">Pedido pronto (inglês)</option>
        </select>
        <button
          type="button"
          className="gc-btn gc-btn--acento"
          disabled={enviando || !tel}
          onClick={async () => {
            setEnviando(true)
            setRes(null)
            try {
              setRes(await api.testeWhats(pin, tel, tipo))
            } catch (e) {
              falha(e)
            } finally {
              setEnviando(false)
            }
          }}
        >
          {enviando ? 'Enviando…' : 'Enviar teste'}
        </button>
      </div>
      {res && <p className={`gc-whats-res${res.ok ? ' is-ok' : ''}`}>{res.ok ? 'Enviado. Confira o WhatsApp.' : res.detalhe}</p>}
    </section>
  )
}

function Sistema({ pin, eventos, whats, avisar, falha }: Comum & { eventos: Evento[]; whats: boolean | null }) {
  const [eid, setEid] = useState('')
  const [frase, setFrase] = useState('')
  return (
    <main className="gc-pagina">
      <TesteWhats pin={pin} whats={whats} falha={falha} />
      <section className="gc-bloco">
        <h2>Apagar pedidos de eventos antigos</h2>
        <p className="gc-editor__ajuda">Remove do banco os pedidos já encerrados (entregues, cancelados ou de filas encerradas). Pedidos em andamento não são tocados. Baixe a planilha antes, se quiser guardar.</p>
        <div className="gc-linha">
          <select className="gc-evento" value={eid} onChange={(e) => setEid(e.target.value)} aria-label="Evento">
            <option value="">Todos os eventos</option>
            {eventos.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nome}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="gc-btn"
            onClick={async () => {
              if (!confirm('Apagar os pedidos encerrados? Isso não pode ser desfeito.')) return
              try {
                await api.apagarEncerrados(pin, eid || undefined)
                avisar('Pedidos encerrados apagados.')
              } catch (e) {
                falha(e)
              }
            }}
          >
            Apagar encerrados
          </button>
        </div>
      </section>
      <section className="gc-bloco gc-bloco--perigo">
        <h2>Resetar banco de pedidos</h2>
        <p className="gc-editor__ajuda">Apaga TODOS os pedidos, inclusive os em andamento. Eventos e catálogo continuam. Digite APAGAR para confirmar.</p>
        <div className="gc-linha">
          <input value={frase} onChange={(e) => setFrase(e.target.value)} placeholder="APAGAR" aria-label="Confirmação" />
          <button
            type="button"
            className="gc-btn gc-btn--perigo"
            disabled={frase !== 'APAGAR'}
            onClick={async () => {
              try {
                await api.apagarTudo(pin)
                setFrase('')
                avisar('Banco de pedidos zerado.')
              } catch (e) {
                falha(e)
              }
            }}
          >
            Resetar tudo
          </button>
        </div>
      </section>
    </main>
  )
}
