import { useEffect, useState } from 'react'
import { aoMudarInstalacao, ehIos, instalado, instalar, podeInstalar } from './pwa'

/** Botão "Instalar app" do Ganê Painel. Some quando já está instalado. */
export function InstalarApp({ jeito }: { jeito: 'opcao' | 'mini' }) {
  const [, atualizar] = useState(0)
  const [dica, setDica] = useState(false)
  useEffect(() => aoMudarInstalacao(() => atualizar((n) => n + 1)), [])

  if (instalado()) return null
  const ios = ehIos()
  if (!podeInstalar() && !ios) return null

  const clicar = () => (podeInstalar() ? void instalar() : setDica((d) => !d))
  const texto = ios ? 'No Safari: Compartilhar e depois Adicionar à Tela de Início' : 'Abre como app, em tela cheia'

  if (jeito === 'opcao')
    return (
      <button type="button" onClick={clicar}>
        <strong>Instalar app</strong>
        <span>{dica || !ios ? texto : 'Ícone na tela de início, atualiza sozinho'}</span>
      </button>
    )
  return (
    <>
      <button type="button" className="gc-mini" onClick={clicar}>
        Instalar app
      </button>
      {dica && <p className="gc-dica-instalar">{texto}</p>}
    </>
  )
}
