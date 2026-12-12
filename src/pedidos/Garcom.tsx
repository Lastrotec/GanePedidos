import { useCallback, useEffect, useRef, useState } from 'react'
import { Logo } from '../components/Logo'
import { api, ErroApi } from './api'
import { prepararSom, tocarAviso } from './aviso'
import { cardapio, chaveOpcao, type Pedido, type StatusPedido } from './cardapio'

const CHAVE_PIN = 'gane:pin'

export function Garcom() {
  const [pin, setPin] = useState(() => localStorage.getItem(CHAVE_PIN) ?? '')
  const [logado, setLogado] = useState(false)
  const [erro, setErro] = useState('')

  const entrar = async (valor: string) => {
    setErro('')
    prepararSom()
    try {
      await api.listar(valor)
      localStorage.setItem(CHAVE_PIN, valor)
      setPin(valor)
      setLogado(true)
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Erro ao entrar.')
    }
  }

  useEffect(() => {
    document.title = 'Painel do garçom · Ganê'
  }, [])

  if (!logado) {
    return (
      <div className="pd pd-garcom">
        <header className="pd-top">
          <Logo className="pd-logo" />
          <span className="pd-mesa">Garçom</span>
        </header>
        <form
          className="pd-main pd-login"
          onSubmit={(e) => {
            e.preventDefault()
            void entrar(pin)
          }}
        >
          <h1>Painel do garçom</h1>
          <label className="pd-nome">
            <span>PIN</span>
            <input value={pin} onChange={(e) => setPin(e.target.value)} inputMode="numeric" type="password" autoFocus />
          </label>
          {erro && <p className="pd-erro">{erro}</p>}
          <button className="pd-btn" type="submit">
            Entrar
          </button>
        </form>
      </div>
    )
  }

  return <Painel pin={pin} onSair={() => setLogado(false)} />
}

/* ------------------------------------------------------------------ */

const minutos = (desde: number) => {
  const m = Math.floor((Date.now() - desde) / 60000)
  return m < 1 ? 'agora' : `${m} min`
}

function Painel({ pin, onSair }: { pin: string; onSair: () => void }) {
  const [pedidos, setPedidos] = useState<Pedido[]>([])
  const [pausado, setPausado] = useState(false)
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState<string | null>(null)
  const vistos = useRef<Set<string> | null>(null)
  const [, forcar] = useState(0)
  const [aba, setAba] = useState<'fila' | 'cardapio'>('fila')

  const ler = useCallback(async () => {
    try {
      const r = await api.listar(pin)
      setErro('')
      setPedidos(r.pedidos)
      setPausado(r.pausado)
      const ids = new Set(r.pedidos.map((p) => p.id))
      if (vistos.current && r.pedidos.some((p) => p.status === 'novo' && !vistos.current!.has(p.id))) tocarAviso(1)
      vistos.current = ids
    } catch (e) {
      if (e instanceof ErroApi && e.status === 401) onSair()
      else setErro('Sem conexão… tentando de novo.')
    }
  }, [pin, onSair])

  useEffect(() => {
    void ler()
    const t = window.setInterval(ler, 3000)
    const relogio = window.setInterval(() => forcar((n) => n + 1), 30000)
    return () => {
      window.clearInterval(t)
      window.clearInterval(relogio)
    }
  }, [ler])

  const mudar = async (p: Pedido, status: StatusPedido) => {
    if (status === 'cancelado' && !confirm(`Cancelar o pedido #${p.numero} de ${p.nome}?`)) return
    setOcupado(p.id)
    try {
      await api.mudar(pin, p.id, status)
      await ler()
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Erro ao atualizar.')
    } finally {
      setOcupado(null)
    }
  }

  const alternarPausa = async () => {
    try {
      const r = await api.pausar(pin, !pausado)
      setPausado(r.pausado)
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Erro.')
    }
  }

  const zerar = async () => {
    if (!confirm('Começar um novo evento? A numeração volta para #1 e a fila é limpa.')) return
    await api.zerar(pin).catch(() => {})
    vistos.current = null
    await ler()
  }

  const novos = pedidos.filter((p) => p.status === 'novo')
  const prontos = pedidos.filter((p) => p.status === 'pronto')

  return (
    <div className="pd pd-garcom">
      <header className="pd-top">
        <Logo className="pd-logo" />
        <button type="button" className={`pd-pausa${pausado ? ' is-on' : ''}`} onClick={alternarPausa}>
          {pausado ? 'Retomar pedidos' : 'Pausar pedidos'}
        </button>
      </header>

      <nav className="pd-abas">
        <button type="button" className={aba === 'fila' ? 'is-on' : ''} onClick={() => setAba('fila')}>
          Fila {novos.length > 0 && <span>{novos.length}</span>}
        </button>
        <button type="button" className={aba === 'cardapio' ? 'is-on' : ''} onClick={() => setAba('cardapio')}>
          Cardápio do evento
        </button>
      </nav>

      {pausado && <div className="pd-alerta">QR pausado: convidados não conseguem pedir agora.</div>}
      {erro && <div className="pd-alerta">{erro}</div>}

      {aba === 'cardapio' ? (
        <EditorCardapio pin={pin} />
      ) : (
      <>
      <main className="pd-colunas">
        <section>
          <h2 className="pd-col__titulo">
            Preparar <span>{novos.length}</span>
          </h2>
          {novos.length === 0 && <p className="pd-vazio">Nenhum pedido na fila.</p>}
          {novos.map((p) => (
            <Cartao key={p.id} p={p} ocupado={ocupado === p.id}>
              <button className="pd-btn pd-btn--ok" type="button" onClick={() => mudar(p, 'pronto')}>
                Pronto
              </button>
              <button className="pd-link" type="button" onClick={() => mudar(p, 'cancelado')}>
                Cancelar
              </button>
            </Cartao>
          ))}
        </section>

        <section>
          <h2 className="pd-col__titulo">
            Aguardando retirada <span>{prontos.length}</span>
          </h2>
          {prontos.length === 0 && <p className="pd-vazio">Nada esperando retirada.</p>}
          {prontos.map((p) => (
            <Cartao key={p.id} p={p} ocupado={ocupado === p.id} pronto>
              <button className="pd-btn" type="button" onClick={() => mudar(p, 'entregue')}>
                Entregue
              </button>
              <button className="pd-link" type="button" onClick={() => mudar(p, 'novo')}>
                Voltar para preparo
              </button>
            </Cartao>
          ))}
        </section>
      </main>

      <footer className="pd-garcom__rodape">
        <button className="pd-link" type="button" onClick={zerar}>
          Novo evento (zerar numeração)
        </button>
      </footer>
      </>
      )}
    </div>
  )
}

function Cartao({ p, pronto, ocupado, children }: { p: Pedido; pronto?: boolean; ocupado: boolean; children: React.ReactNode }) {
  return (
    <article className={`pd-cartao${pronto ? ' is-pronto' : ''}${ocupado ? ' is-ocupado' : ''}`}>
      <div className="pd-cartao__cab">
        <span className="pd-cartao__num">#{p.numero}</span>
        <div>
          <strong>{p.nome}</strong>
          <small>
            {p.mesa ? `Mesa ${p.mesa} · ` : ''}
            {minutos(pronto && p.prontoEm ? p.prontoEm : p.criadoEm)}
          </small>
        </div>
      </div>
      <ul>
        {p.itens.map((l, i) => (
          <li key={i}>
            <b>{l.qtd}×</b> {l.nome}
            {l.detalhes.length > 0 && <span className="pd-cartao__det">{l.detalhes.join(' · ')}</span>}
          </li>
        ))}
      </ul>
      <div className="pd-cartao__acoes">{children}</div>
    </article>
  )
}

/* ------------------------------------------------------------------ */

/** Liga/desliga produtos e opções para o evento de hoje. */
function EditorCardapio({ pin }: { pin: string }) {
  const [desligados, setDesligados] = useState<Set<string> | null>(null)
  const [salvo, setSalvo] = useState(true)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    api
      .fila()
      .then((f) => setDesligados(new Set(f.desligados)))
      .catch(() => setMsg('Não consegui carregar o cardápio.'))
  }, [])

  if (!desligados) return <p className="pd-vazio pd-editor">{msg || 'Carregando…'}</p>

  const alternar = (k: string) => {
    const n = new Set(desligados)
    if (n.has(k)) n.delete(k)
    else n.add(k)
    setDesligados(n)
    setSalvo(false)
    setMsg('')
  }

  const salvar = async () => {
    try {
      const r = await api.salvarCardapio(pin, [...desligados])
      setDesligados(new Set(r.desligados))
      setSalvo(true)
      setMsg('Cardápio salvo. Os convidados já veem a versão nova.')
    } catch (e) {
      setMsg(e instanceof ErroApi ? e.message : 'Erro ao salvar.')
    }
  }

  return (
    <main className="pd-editor">
      <p className="pd-editor__ajuda">Toque para ligar ou desligar o que vai ser servido hoje. Depois, salve.</p>
      {cardapio.produtos.map((p) => {
        const prodOn = !desligados.has(p.id)
        return (
          <section key={p.id} className={`pd-editor__prod${prodOn ? '' : ' is-off'}`}>
            <label className="pd-switch">
              <input type="checkbox" checked={prodOn} onChange={() => alternar(p.id)} />
              <img src={p.img} alt="" className="pd-editor__img" />
              <strong>{p.nome}</strong>
              <span className="pd-switch__ui" aria-hidden="true" />
            </label>
            {prodOn &&
              p.grupos.map((g) => (
                <div key={g.id} className="pd-editor__grupo">
                  <h3>{g.titulo}</h3>
                  <div className={g.comImagem ? 'pd-frutas pd-frutas--mini' : 'pd-chips'}>
                    {g.opcoes.map((o) => {
                      const k = chaveOpcao(p.id, g.id, o.id)
                      const on = !desligados.has(k)
                      return (
                        <button
                          key={o.id}
                          type="button"
                          className={`${g.comImagem ? 'pd-fruta' : 'pd-chip'}${on ? ' is-on' : ' is-off'}`}
                          aria-pressed={on}
                          onClick={() => alternar(k)}
                        >
                          {o.img && <img src={o.img} alt="" />}
                          <span>{o.nome}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
          </section>
        )
      })}
      <div className="pd-editor__salvar">
        {msg && <p className="pd-dica">{msg}</p>}
        <button className="pd-btn" type="button" disabled={salvo} onClick={salvar}>
          {salvo ? 'Tudo salvo' : 'Salvar cardápio'}
        </button>
      </div>
    </main>
  )
}
