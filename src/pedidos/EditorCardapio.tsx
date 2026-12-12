import { useEffect, useState } from 'react'
import { chaveOpcao, chavePronto, type Produto } from './cardapio'

/** Liga/desliga produtos e opções para um evento. Usado no painel do garçom e no /admin. */
export function EditorCardapio({
  catalogo,
  desligados: inicial,
  onSalvar,
}: {
  catalogo: Produto[]
  desligados: string[]
  onSalvar: (desligados: string[]) => Promise<void>
}) {
  const [off, setOff] = useState(() => new Set(inicial))
  const [salvo, setSalvo] = useState(true)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    setOff(new Set(inicial))
    setSalvo(true)
  }, [inicial])

  const alternar = (k: string) => {
    const n = new Set(off)
    if (n.has(k)) n.delete(k)
    else n.add(k)
    setOff(n)
    setSalvo(false)
    setMsg('')
  }

  const salvar = async () => {
    try {
      await onSalvar([...off])
      setSalvo(true)
      setMsg('Salvo. Os convidados já veem o cardápio novo.')
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Erro ao salvar.')
    }
  }

  return (
    <main className="gc-editor">
      <p className="gc-editor__ajuda">Toque para ligar ou desligar o que vai ser servido. Acabou uma fruta? Desligue e salve.</p>
      {catalogo.map((p) => {
        const prodOn = !off.has(p.id)
        return (
          <section key={p.id} className={`gc-editor__prod${prodOn ? '' : ' is-off'}`}>
            <button type="button" className="gc-editor__cab" onClick={() => alternar(p.id)} aria-pressed={prodOn}>
              <img src={p.img} alt="" />
              <strong>{p.nome}</strong>
              <span className={`gc-switch${prodOn ? ' is-on' : ''}`} />
            </button>
            {prodOn && !!p.prontos?.length && (
              <div className="gc-editor__grupo">
                <h3>Opções prontas</h3>
                <div className="gc-editor__opcoes">
                  {p.prontos.map((x) => {
                    const k = chavePronto(p.id, x.id)
                    const on = !off.has(k)
                    return (
                      <button key={x.id} type="button" className={`gc-opcao${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => alternar(k)}>
                        <span>{x.nome}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
            {prodOn &&
              p.grupos.map((g) => (
                <div key={g.id} className="gc-editor__grupo">
                  <h3>{g.titulo}</h3>
                  <div className="gc-editor__opcoes">
                    {g.opcoes.map((o) => {
                      const k = chaveOpcao(p.id, g.id, o.id)
                      const on = !off.has(k)
                      return (
                        <button key={o.id} type="button" className={`gc-opcao${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => alternar(k)}>
                          {o.img ? <img src={o.img} alt="" /> : <span className="gc-opcao__cor" style={{ background: o.cor ?? '#888' }} />}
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
      <div className="gc-editor__salvar">
        {msg && <p>{msg}</p>}
        <button className="gc-btn gc-btn--acento" type="button" disabled={salvo} onClick={salvar}>
          {salvo ? 'Tudo salvo' : 'Salvar cardápio'}
        </button>
      </div>
    </main>
  )
}
