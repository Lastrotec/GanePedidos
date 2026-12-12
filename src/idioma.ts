/**
 * Idioma do site e da página de pedidos (português ou inglês).
 *
 * A escolha fica num cookie do domínio ganeeventos.com.br, então vale nos dois endereços:
 * quem troca para EN no pedido (pedidos.ganeeventos.com.br) abre o site principal em inglês, e vice-versa.
 * Ordem: ?lang=en|pt no link > escolha salva > idioma do celular (fora de português, abre em inglês).
 * O painel do garçom e o admin ficam sempre em português.
 */
import { useSyncExternalStore } from 'react'

export type Idioma = 'pt' | 'en'

const CHAVE = 'gane_lang'
const noNavegador = typeof window !== 'undefined'

function salvo(): Idioma | null {
  const c = document.cookie.match(/(?:^|;\s*)gane_lang=(pt|en)/)?.[1]
  if (c) return c as Idioma
  try {
    const l = localStorage.getItem(CHAVE)
    return l === 'pt' || l === 'en' ? l : null
  } catch {
    return null
  }
}

function inicial(): Idioma {
  const doLink = new URLSearchParams(location.search).get('lang')?.toLowerCase()
  if (doLink === 'en' || doLink === 'pt') {
    guardar(doLink)
    return doLink
  }
  const s = salvo()
  if (s) return s
  const nav = (navigator.languages?.[0] ?? navigator.language ?? 'pt').toLowerCase()
  return nav.startsWith('pt') ? 'pt' : 'en'
}

function guardar(l: Idioma) {
  const dominio = /(^|\.)ganeeventos\.com\.br$/.test(location.hostname) ? '; domain=.ganeeventos.com.br' : ''
  document.cookie = `${CHAVE}=${l}; path=/; max-age=31536000; SameSite=Lax${dominio}`
  try {
    localStorage.setItem(CHAVE, l)
  } catch {
    /* modo privado */
  }
}

let atual: Idioma = noNavegador ? inicial() : 'pt'
const ouvintes = new Set<() => void>()
if (noNavegador) document.documentElement.lang = atual === 'en' ? 'en' : 'pt-BR'

export const idioma = () => atual
export const emIngles = () => atual === 'en'

export function trocarIdioma(l: Idioma) {
  if (l === atual) return
  atual = l
  guardar(l)
  document.documentElement.lang = l === 'en' ? 'en' : 'pt-BR'
  ouvintes.forEach((f) => f())
}

/** Componente que chama isto redesenha quando o idioma muda (e, com ele, os filhos). */
export function useIdioma(): Idioma {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f)
      return () => ouvintes.delete(f)
    },
    idioma,
    () => 'pt' as Idioma,
  )
}

/** Texto no idioma atual: tx('Enviar pedido', 'Place order'). */
export const tx = (pt: string, en: string) => (atual === 'en' ? en : pt)
