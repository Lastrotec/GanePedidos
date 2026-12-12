/**
 * Ilustrações das frutas (SVG) → PNG transparentes em /public/frutas.
 * Rodar: node design/frutas/gerar.cjs   (precisa do Playwright)
 */
const fs = require('fs'), path = require('path')
const sombra = '<ellipse cx="50" cy="93" rx="26" ry="4" fill="#24140c" opacity=".10"/>'
const brilho = (cx, cy, rx, ry, rot = -30) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${cx} ${cy})" fill="#fff" opacity=".45"/>`
const folha = (x, y, rot, cor = '#3d9a3d', s = 1) =>
  `<path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="M0 0 C6 -10 18 -12 26 -6 C18 0 8 4 0 0Z" fill="${cor}"/><path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="M1 -1 L22 -6" stroke="#2a7a2a" stroke-width="1" opacity=".6"/>`

function semente(cx, cy, r, ang, n, rx, ry, cor) {
  let s = ''
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + ang
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r
    s += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${rx}" ry="${ry}" transform="rotate(${((a * 180) / Math.PI).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${cor}"/>`
  }
  return s
}

const F = {
  morango: `
    <defs><radialGradient id="g" cx="38%" cy="35%" r="70%"><stop offset="0" stop-color="#ff6f6f"/><stop offset="1" stop-color="#c3141e"/></radialGradient></defs>
    ${sombra}
    <path d="M50 90 C30 80 15 62 17 45 C19 31 33 26 50 31 C67 26 81 31 83 45 C85 62 70 80 50 90Z" fill="url(#g)"/>
    ${[[34,46],[50,44],[66,46],[28,58],[42,57],[58,57],[72,58],[36,69],[50,68],[64,69],[44,79],[56,79]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="1.6" ry="2.4" fill="#ffd970"/>`).join('')}
    ${brilho(34, 42, 7, 3.5)}
    <path d="M50 33 L33 26 L43 25 L36 15 L48 22 L50 10 L52 22 L64 15 L57 25 L67 26Z" fill="#2f9e44"/>
    <path d="M50 22 L50 8" stroke="#2b7a2b" stroke-width="3" stroke-linecap="round"/>`,

  limao: `
    ${sombra}
    <circle cx="50" cy="52" r="38" fill="#4f9d2b"/>
    <circle cx="50" cy="52" r="34" fill="#e9f7c6"/>
    <circle cx="50" cy="52" r="31" fill="#a9d65a"/>
    ${Array.from({length:10},(_,i)=>{const a=i/10*Math.PI*2;return `<line x1="50" y1="52" x2="${(50+Math.cos(a)*31).toFixed(1)}" y2="${(52+Math.sin(a)*31).toFixed(1)}" stroke="#e9f7c6" stroke-width="2.2"/>`}).join('')}
    <circle cx="50" cy="52" r="4" fill="#e9f7c6"/>
    ${brilho(36, 38, 9, 4)}`,

  kiwi: `
    ${sombra}
    <circle cx="50" cy="52" r="39" fill="#8a6234"/>
    <circle cx="50" cy="52" r="35" fill="#7cbc2c"/>
    <circle cx="50" cy="52" r="24" fill="#a6d652"/>
    <ellipse cx="50" cy="52" rx="10" ry="8" fill="#f3f7d8"/>
    ${semente(50, 52, 15, 0, 18, 1.2, 2.6, '#2b1a0e')}
    ${Array.from({length:24},(_,i)=>{const a=i/24*Math.PI*2;return `<line x1="${(50+Math.cos(a)*12).toFixed(1)}" y1="${(52+Math.sin(a)*12).toFixed(1)}" x2="${(50+Math.cos(a)*33).toFixed(1)}" y2="${(52+Math.sin(a)*33).toFixed(1)}" stroke="#c7e98a" stroke-width=".8" opacity=".7"/>`}).join('')}
    ${brilho(35, 37, 8, 3.5)}`,

  abacaxi: `
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd23f"/><stop offset="1" stop-color="#e59a12"/></linearGradient>
    <clipPath id="c"><ellipse cx="50" cy="64" rx="24" ry="28"/></clipPath></defs>
    ${sombra}
    <path d="M50 38 L38 10 L47 26 L50 4 L53 26 L62 10Z" fill="#3a9a3a"/>
    <path d="M50 40 L30 20 L44 32Z M50 40 L70 20 L56 32Z" fill="#2f8a33"/>
    <ellipse cx="50" cy="64" rx="24" ry="28" fill="url(#g)"/>
    <g clip-path="url(#c)" stroke="#c97c10" stroke-width="1.6" opacity=".75">
      ${Array.from({length:9},(_,i)=>`<line x1="${i*10-10}" y1="30" x2="${i*10+40}" y2="100"/><line x1="${i*10+40}" y1="30" x2="${i*10-10}" y2="100"/>`).join('')}
    </g>
    ${brilho(40, 52, 5, 9, 15)}`,

  acerola: `
    <defs><radialGradient id="g" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#ff6b5b"/><stop offset="1" stop-color="#b3121b"/></radialGradient></defs>
    ${sombra}
    <path d="M42 40 C44 28 50 20 58 14 M64 38 C62 28 60 20 58 14" stroke="#6b4a2a" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    ${folha(58, 14, -20, '#3d9a3d', 1)}
    <circle cx="38" cy="62" r="23" fill="url(#g)"/>
    <circle cx="65" cy="58" r="20" fill="url(#g)"/>
    <path d="M30 50 C34 56 34 70 30 78 M44 44 C47 56 47 72 43 82" stroke="#9e0f17" stroke-width="1" fill="none" opacity=".35"/>
    ${brilho(31, 53, 6, 3)}${brilho(59, 49, 5, 2.6)}`,

  umbu: `
    <defs><radialGradient id="g" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#e3ea7a"/><stop offset="1" stop-color="#8fae2c"/></radialGradient></defs>
    ${sombra}
    <path d="M50 24 C50 18 52 13 56 10" stroke="#6b4a2a" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    ${folha(55, 12, -15, '#3d9a3d', 1)}
    <ellipse cx="50" cy="56" rx="33" ry="32" fill="url(#g)"/>
    ${[[34,50],[60,44],[66,64],[44,70],[54,58],[38,62],[62,76],[28,62],[48,42]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.3" fill="#6f8a1f" opacity=".6"/>`).join('')}
    ${brilho(38, 42, 8, 4)}`,

  maracuja: `
    ${sombra}
    <circle cx="50" cy="52" r="39" fill="#f2c12e"/>
    <circle cx="50" cy="52" r="34" fill="#fff4cf"/>
    <circle cx="50" cy="52" r="29" fill="#f4a51c"/>
    ${[[40,42],[52,38],[62,45],[36,55],[48,50],[60,57],[42,66],[54,64],[64,68],[47,74],[33,47],[57,48]].map(([x,y],i)=>`<g><circle cx="${x}" cy="${y}" r="4.6" fill="#ffc94a" opacity=".85"/><ellipse cx="${x}" cy="${y}" rx="2" ry="2.8" transform="rotate(${i*30} ${x} ${y})" fill="#2a1a0c"/></g>`).join('')}
    ${brilho(36, 36, 8, 3.5)}`,

  uva: `
    <defs><radialGradient id="g" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#b06ad8"/><stop offset="1" stop-color="#5a1f86"/></radialGradient></defs>
    ${sombra}
    <path d="M50 22 C50 14 54 9 60 6" stroke="#6b4a2a" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    ${folha(52, 16, 200, '#3d9a3d', 1)}
    ${[[38,32],[52,30],[66,33],[31,46],[45,45],[59,45],[72,47],[38,59],[52,59],[66,60],[45,72],[59,72],[52,85]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="9" fill="url(#g)"/><circle cx="${x-3}" cy="${y-3}" r="2.2" fill="#fff" opacity=".4"/>`).join('')}`,

  manga: `
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5fae3e"/><stop offset=".45" stop-color="#ffb627"/><stop offset="1" stop-color="#e63a1f"/></linearGradient></defs>
    ${sombra}
    <path d="M28 30 C42 14 72 18 80 44 C88 72 64 92 44 88 C22 84 14 54 28 30Z" fill="url(#g)"/>
    <path d="M30 28 C28 22 30 16 34 12" stroke="#6b4a2a" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    ${folha(33, 14, -10, '#3d9a3d', 1.1)}
    ${brilho(40, 38, 9, 4, -40)}`,

  tangerina: `
    <defs><radialGradient id="g" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#ffb347"/><stop offset="1" stop-color="#e2620b"/></radialGradient></defs>
    ${sombra}
    <ellipse cx="50" cy="57" rx="36" ry="32" fill="url(#g)"/>
    ${Array.from({length:34},(_,i)=>{const a=i*2.39996,r=Math.sqrt((i+.5)/34)*30;return `<circle cx="${(50+Math.cos(a)*r).toFixed(1)}" cy="${(57+Math.sin(a)*r*.88).toFixed(1)}" r=".9" fill="#c14f05" opacity=".4"/>`}).join('')}
    <path d="M50 26 C50 22 51 19 53 17" stroke="#6b4a2a" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    ${folha(52, 20, -25, '#3d9a3d', 1.1)}
    ${brilho(37, 43, 9, 4)}`,

  melancia: `
    ${sombra}<g transform="translate(0 14)">
    <path d="M10 40 A40 40 0 0 0 90 40Z" fill="#2f8a3a"/>
    <path d="M14 40 A36 36 0 0 0 86 40Z" fill="#e9f5d2"/>
    <path d="M18 40 A32 32 0 0 0 82 40Z" fill="#f2464e"/>
    ${[[34,50],[46,56],[58,54],[68,48],[40,64],[54,66],[28,46]].map(([x,y],i)=>`<ellipse cx="${x}" cy="${y}" rx="1.6" ry="3" transform="rotate(${i*20-30} ${x} ${y})" fill="#2a1a0c"/>`).join('')}
    ${brilho(30, 44, 6, 2.5, 20)}</g>`,

  caju: `
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffcf3f"/><stop offset=".6" stop-color="#f97b1c"/><stop offset="1" stop-color="#d9301c"/></linearGradient></defs>
    ${sombra}
    <path d="M50 20 C50 14 52 10 56 8" stroke="#6b4a2a" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    ${folha(54, 10, -20, '#3d9a3d', 1)}
    <path d="M34 22 C40 18 60 18 66 22 C74 30 72 52 64 66 C60 72 40 72 36 66 C28 52 26 30 34 22Z" fill="url(#g)"/>
    <path d="M42 70 C36 76 38 88 48 90 C58 92 64 84 58 78 C54 74 56 70 52 69Z" fill="#9a9a5a"/>
    ${brilho(42, 32, 5, 9, 10)}`,
}

const dir = path.join(__dirname)
const out = path.join(__dirname, '../../public/frutas')
fs.mkdirSync(out, { recursive: true })
for (const [id, corpo] of Object.entries(F)) {
  fs.writeFileSync(path.join(dir, `${id}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g transform="translate(7 9) scale(.86)">${corpo}</g></svg>\n`)
}
;(async () => {
  const { chromium } = require('playwright')
  const b = await chromium.launch()
  const p = await b.newPage({ viewport: { width: 240, height: 240 } })
  for (const id of Object.keys(F)) {
    const svg = fs.readFileSync(path.join(dir, `${id}.svg`), 'utf8')
    await p.setContent(`<style>html,body{margin:0;background:transparent}svg{width:240px;height:240px;display:block}</style>${svg}`)
    await p.screenshot({ path: path.join(out, `${id}.png`), omitBackground: true })
  }
  // folha de contato para conferir
  await p.setViewportSize({ width: 960, height: 760 })
  await p.setContent(`<body style="margin:0;background:#f6f4f2;display:grid;grid-template-columns:repeat(4,1fr);gap:10px;padding:10px;font-family:sans-serif">${Object.keys(F).map((id) => `<div style="background:#fff;border-radius:16px;text-align:center;padding:6px"><img src="data:image/png;base64,${fs.readFileSync(path.join(out, id + '.png')).toString('base64')}" width="140"><div>${id}</div></div>`).join('')}</body>`)
  await p.screenshot({ path: process.env.CONTATO || path.join(dir, 'contato.png') })
  await b.close()
  console.log('ok', Object.keys(F).length)
})()
