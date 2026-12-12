import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Logo } from '../components/Logo'

/**
 * O QR sempre aponta para o site oficial, mesmo quando esta página é aberta
 * num endereço de teste (preview da Vercel) ou no computador.
 */
const SITE = (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/+$/, '') || 'https://pedidos.ganeeventos.com.br'

type Modo = 'geral' | 'mesas'
const CHAMADA = {
  refresh: ['Peça sua Aroska', 'sem álcool, sem fila'],
  chocolate: ['Monte seu copinho', 'no chocolate, sem fila'],
  fondue: ['Peça seu fondue', 'no palito, sem fila'],
} as const
interface Cartao {
  mesa: number | null
  url: string
  img: string
}

const linkPedido = (evento: string | null, mesa: number | null) => {
  const q = new URLSearchParams()
  if (evento) q.set('e', evento)
  if (mesa) q.set('mesa', String(mesa))
  const s = q.toString()
  return `${SITE}/${s ? `?${s}` : ''}`
}

const gerar = (url: string, largura: number) => QRCode.toDataURL(url, { width: largura, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#24140c', light: '#ffffff' } })

/** QR Codes para imprimir: um geral (evento sem mesas) ou um por mesa. */
export function QrCodes() {
  const params = new URLSearchParams(location.search)
  const evento = params.get('e')
  const [modo, setModo] = useState<Modo>(params.get('modo') === 'mesas' ? 'mesas' : 'geral')
  const [qtd, setQtd] = useState(10)
  const [nomeEvento, setNomeEvento] = useState('')
  const [tema, setTema] = useState<'refresh' | 'chocolate' | 'fondue'>('refresh')
  const [cartoes, setCartoes] = useState<Cartao[]>([])

  useEffect(() => {
    document.title = 'QR Codes · Ganê'
    fetch(`/api/fila${evento ? `?e=${encodeURIComponent(evento)}` : ''}`)
      .then((r) => r.json())
      .then((d: { evento?: { nome: string; tema?: 'refresh' | 'chocolate' | 'fondue' } | null }) => {
        setNomeEvento(d.evento?.nome ?? '')
        if (d.evento?.tema) setTema(d.evento.tema)
      })
      .catch(() => {})
  }, [evento])

  useEffect(() => {
    let vivo = true
    const mesas = modo === 'geral' ? [null] : Array.from({ length: Math.min(Math.max(qtd, 1), 200) }, (_, i) => i + 1)
    Promise.all(
      mesas.map(async (mesa) => {
        const url = linkPedido(evento, mesa)
        return { mesa, url, img: await gerar(url, mesa ? 520 : 900) }
      }),
    ).then((c) => vivo && setCartoes(c))
    return () => {
      vivo = false
    }
  }, [modo, qtd, evento])

  return (
    <div className={`qr qr--${modo}`}>
      <header className="qr-topo qr-sem-imprimir">
        <Logo className="qr-topo__logo" />
        <div className="qr-topo__info">
          <strong>QR Codes</strong>
          {nomeEvento && <span>{nomeEvento}</span>}
        </div>

        <div className="qr-seg" role="tablist" aria-label="Tipo de QR Code">
          <button type="button" role="tab" aria-selected={modo === 'geral'} className={modo === 'geral' ? 'is-on' : ''} onClick={() => setModo('geral')}>
            QR geral
          </button>
          <button type="button" role="tab" aria-selected={modo === 'mesas'} className={modo === 'mesas' ? 'is-on' : ''} onClick={() => setModo('mesas')}>
            QR por mesa
          </button>
        </div>

        {modo === 'mesas' && (
          <label className="qr-qtd">
            Mesas
            <input type="number" inputMode="numeric" min={1} max={200} value={qtd} onChange={(e) => setQtd(Number(e.target.value) || 1)} />
          </label>
        )}

        <div className="qr-topo__acoes">
          {modo === 'geral' && cartoes[0] && (
            <a className="qr-btn qr-btn--claro" href={cartoes[0].img} download="qrcode-gane.png">
              Baixar imagem
            </a>
          )}
          <button className="qr-btn" type="button" onClick={() => print()}>
            Imprimir
          </button>
        </div>
      </header>

      <p className="qr-dica qr-sem-imprimir">
        {modo === 'geral'
          ? 'Um QR só para o evento todo. Ideal para eventos sem mesas: cole no carrinho, no balcão ou mande no grupo.'
          : 'Um QR por mesa. O garçom vê no pedido de qual mesa ele veio.'}{' '}
        O link leva para <b>{SITE.replace(/^https?:\/\//, '')}</b>.
      </p>

      <div className="qr-grade">
        {cartoes.map((c) => (
          <figure key={c.mesa ?? 'geral'} className="qr-cartao">
            <Logo className="qr-cartao__logo" />
            <p className="qr-cartao__chamada">
              {CHAMADA[tema][0]}
              <br />
              {CHAMADA[tema][1]}
            </p>
            <img src={c.img} alt={c.mesa ? `QR Code da mesa ${c.mesa}` : 'QR Code para fazer o pedido'} />
            <figcaption>
              {c.mesa ? <strong className="qr-cartao__mesa">Mesa {c.mesa}</strong> : null}
              <span>Aponte a câmera do celular</span>
              <small>{c.url.replace(/^https?:\/\//, '').split('?')[0].replace(/\/$/, '')}</small>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  )
}
