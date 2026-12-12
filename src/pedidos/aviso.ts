/**
 * Som e vibração de aviso. O navegador só libera áudio depois de um toque
 * na tela, então `prepararSom()` deve ser chamado num clique (ex.: "Fazer pedido").
 */
let ctx: AudioContext | null = null

export function prepararSom() {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
  } catch {
    /* sem áudio */
  }
}

export function tocarAviso(vezes = 2) {
  if (ctx) {
    const agora = ctx.currentTime
    for (let i = 0; i < vezes; i++) {
      for (const [j, freq] of [880, 1320].entries()) {
        const o = ctx.createOscillator()
        const g = ctx.createGain()
        const t = agora + i * 0.45 + j * 0.15
        o.frequency.value = freq
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(0.3, t + 0.02)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14)
        o.connect(g).connect(ctx.destination)
        o.start(t)
        o.stop(t + 0.15)
      }
    }
  }
  navigator.vibrate?.([200, 100, 200, 100, 400])
}
