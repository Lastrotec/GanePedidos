/**
 * Imagens do cardápio: remoção automática de fundo no navegador (modelo U²-Net
 * leve, Apache-2.0, servido pelo próprio site) e corte das bordas vazias.
 * O motor (onnxruntime-web) só é baixado quando alguém pede para remover o fundo.
 */
import type { InferenceSession } from 'onnxruntime-web'

const LADO = 320
const MEDIA = [0.485, 0.456, 0.406]
const DESVIO = [0.229, 0.224, 0.225]
const MAIOR_LADO = 800

type Motor = { ort: typeof import('onnxruntime-web/wasm'); sessao: InferenceSession }
let motor: Promise<Motor> | null = null

function carregar(): Promise<Motor> {
  motor ??= (async () => {
    const [ort, { default: wasm }] = await Promise.all([import('onnxruntime-web/wasm'), import('onnxruntime-web/ort-wasm-simd-threaded.wasm?url')])
    ort.env.wasm.wasmPaths = { wasm }
    ort.env.wasm.numThreads = 1
    const sessao = await ort.InferenceSession.create('/modelos/u2netp.onnx', { executionProviders: ['wasm'] })
    return { ort, sessao }
  })().catch((e) => {
    motor = null
    throw e
  })
  return motor
}

const tela = (l: number, a: number) => {
  const c = document.createElement('canvas')
  c.width = l
  c.height = a
  return c
}
const ctx = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: true })!

/** Desenha a imagem com no máximo 800 px (ou o pedido) no maior lado. */
async function desenhar(arquivo: Blob, maiorLado = MAIOR_LADO): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(arquivo)
  const escala = Math.min(1, maiorLado / Math.max(bmp.width, bmp.height))
  const c = tela(Math.max(1, Math.round(bmp.width * escala)), Math.max(1, Math.round(bmp.height * escala)))
  ctx(c).drawImage(bmp, 0, 0, c.width, c.height)
  bmp.close()
  return c
}

/** A imagem já tem fundo transparente? (olha as bordas) */
export async function temTransparencia(arquivo: Blob): Promise<boolean> {
  if (arquivo.type === 'image/jpeg') return false
  const c = await desenhar(arquivo)
  const d = ctx(c).getImageData(0, 0, c.width, c.height).data
  let transparentes = 0
  let total = 0
  const ver = (x: number, y: number) => {
    total++
    if (d[(y * c.width + x) * 4 + 3] < 200) transparentes++
  }
  for (let x = 0; x < c.width; x += 4) {
    ver(x, 0)
    ver(x, c.height - 1)
  }
  for (let y = 0; y < c.height; y += 4) {
    ver(0, y)
    ver(c.width - 1, y)
  }
  return transparentes / total > 0.3
}

/** Corta as bordas transparentes, deixando uma pequena margem. */
function aparar(c: HTMLCanvasElement): HTMLCanvasElement {
  const { width: l, height: a } = c
  const d = ctx(c).getImageData(0, 0, l, a).data
  let x0 = l
  let y0 = a
  let x1 = -1
  let y1 = -1
  for (let y = 0; y < a; y++) {
    for (let x = 0; x < l; x++) {
      if (d[(y * l + x) * 4 + 3] > 16) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
    }
  }
  if (x1 < 0) return c
  const m = Math.round(Math.max(x1 - x0, y1 - y0) * 0.04)
  x0 = Math.max(0, x0 - m)
  y0 = Math.max(0, y0 - m)
  x1 = Math.min(l - 1, x1 + m)
  y1 = Math.min(a - 1, y1 + m)
  if (x0 === 0 && y0 === 0 && x1 === l - 1 && y1 === a - 1) return c
  const r = tela(x1 - x0 + 1, y1 - y0 + 1)
  ctx(r).drawImage(c, x0, y0, r.width, r.height, 0, 0, r.width, r.height)
  return r
}

async function paraBlob(c: HTMLCanvasElement): Promise<Blob> {
  const webp = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/webp', 0.88))
  if (webp && webp.type === 'image/webp') return webp
  return new Promise<Blob>((r, x) => c.toBlob((b) => (b ? r(b) : x(new Error('Não foi possível gerar a imagem.'))), 'image/png'))
}

/** Prepara para envio sem mexer no fundo: reduz e, se houver transparência, corta as bordas vazias. */
export async function prepararImagem(arquivo: Blob, maiorLado = MAIOR_LADO): Promise<Blob> {
  return paraBlob(aparar(await desenhar(arquivo, maiorLado)))
}

/** Remove o fundo e devolve a imagem recortada (WebP/PNG com transparência). */
export async function removerFundo(arquivo: Blob): Promise<Blob> {
  const [{ ort, sessao }, img] = await Promise.all([carregar(), desenhar(arquivo)])

  // Entrada do modelo: 320×320, normalizada como no treino do U²-Net.
  const peq = tela(LADO, LADO)
  ctx(peq).drawImage(img, 0, 0, LADO, LADO)
  const px = ctx(peq).getImageData(0, 0, LADO, LADO).data
  let max = 1e-6
  for (let i = 0; i < px.length; i += 4) max = Math.max(max, px[i], px[i + 1], px[i + 2])
  const n = LADO * LADO
  const entrada = new Float32Array(3 * n)
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) entrada[k * n + i] = (px[i * 4 + k] / max - MEDIA[k]) / DESVIO[k]
  }
  const saida = await sessao.run({ [sessao.inputNames[0]]: new ort.Tensor('float32', entrada, [1, 3, LADO, LADO]) })
  const pred = saida[sessao.outputNames[0]].data as Float32Array

  let mi = Infinity
  let ma = -Infinity
  for (let i = 0; i < n; i++) {
    mi = Math.min(mi, pred[i])
    ma = Math.max(ma, pred[i])
  }
  const faixa = ma - mi || 1
  const mascaraPeq = tela(LADO, LADO)
  const md = ctx(mascaraPeq).createImageData(LADO, LADO)
  for (let i = 0; i < n; i++) {
    const v = Math.round(((pred[i] - mi) / faixa) * 255)
    md.data[i * 4] = md.data[i * 4 + 1] = md.data[i * 4 + 2] = v
    md.data[i * 4 + 3] = 255
  }
  ctx(mascaraPeq).putImageData(md, 0, 0)

  // Máscara no tamanho da imagem (suavizada) vira o canal de transparência.
  const mascara = tela(img.width, img.height)
  const cm = ctx(mascara)
  cm.imageSmoothingQuality = 'high'
  cm.drawImage(mascaraPeq, 0, 0, img.width, img.height)
  const alfa = cm.getImageData(0, 0, img.width, img.height).data
  const ci = ctx(img)
  const dados = ci.getImageData(0, 0, img.width, img.height)
  for (let i = 0; i < dados.data.length; i += 4) dados.data[i + 3] = alfa[i]
  ci.putImageData(dados, 0, 0)
  return paraBlob(aparar(img))
}
