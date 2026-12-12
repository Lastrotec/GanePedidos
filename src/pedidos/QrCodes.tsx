import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Logo } from '../components/Logo'

/** Página para gerar e imprimir os QR Codes das mesas. */
export function QrCodes() {
  const [qtd, setQtd] = useState(10)
  const evento = new URLSearchParams(location.search).get('e')
  const [codigos, setCodigos] = useState<{ mesa: number; url: string; img: string }[]>([])

  useEffect(() => {
    document.title = 'QR Codes das mesas · Ganê'
  }, [])

  useEffect(() => {
    let vivo = true
    const n = Math.min(Math.max(qtd, 1), 200)
    Promise.all(
      Array.from({ length: n }, async (_, i) => {
        const url = `${location.origin}/pedido?${evento ? `e=${encodeURIComponent(evento)}&` : ''}mesa=${i + 1}`
        const img = await QRCode.toDataURL(url, { width: 480, margin: 1, color: { dark: '#24140c', light: '#ffffff' } })
        return { mesa: i + 1, url, img }
      }),
    ).then((c) => vivo && setCodigos(c))
    return () => {
      vivo = false
    }
  }, [qtd, evento])

  return (
    <div className="pd pd-qr">
      <header className="pd-top pd-no-print">
        <Logo className="pd-logo" />
        <label className="pd-qr__qtd">
          Mesas
          <input type="number" min={1} max={200} value={qtd} onChange={(e) => setQtd(Number(e.target.value) || 1)} />
        </label>
        <button className="pd-btn" type="button" onClick={() => print()}>
          Imprimir
        </button>
      </header>
      <div className="pd-qr__grade">
        {codigos.map((c) => (
          <figure key={c.mesa} className="pd-qr__cartao">
            <Logo className="pd-qr__logo" />
            <p className="pd-qr__chamada">Peça sua Aroska sem fila</p>
            <img src={c.img} alt={`QR Code da mesa ${c.mesa}`} />
            <figcaption>
              <strong>Mesa {c.mesa}</strong>
              <span>Aponte a câmera do celular</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  )
}
