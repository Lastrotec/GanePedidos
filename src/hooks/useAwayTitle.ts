import { useEffect } from 'react'

/**
 * Quando o visitante troca de aba, o título passa a alternar entre mensagens
 * convidando a voltar. Ao retornar, mostra uma saudação rápida e restaura o título.
 */
export function useAwayTitle(messages: string[], welcomeBack?: string, intervalMs = 2000) {
  useEffect(() => {
    if (!messages.length) return
    const original = document.title
    let rotate: number | undefined
    let restore: number | undefined
    let i = 0

    const stop = () => {
      window.clearInterval(rotate)
      window.clearTimeout(restore)
    }

    const onChange = () => {
      stop()
      if (document.hidden) {
        i = 0
        document.title = messages[0]
        rotate = window.setInterval(() => {
          i = (i + 1) % messages.length
          document.title = messages[i]
        }, intervalMs)
      } else if (welcomeBack) {
        document.title = welcomeBack
        restore = window.setTimeout(() => (document.title = original), 1500)
      } else {
        document.title = original
      }
    }

    document.addEventListener('visibilitychange', onChange)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', onChange)
      document.title = original
    }
  }, [messages, welcomeBack, intervalMs])
}
