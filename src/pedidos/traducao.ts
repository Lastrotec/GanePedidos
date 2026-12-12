/**
 * Cardápio em inglês: nomes de produtos, frutas, bases, adicionais e descrições.
 *
 * O cardápio é editado em português no /admin; aqui fica a versão em inglês de cada texto conhecido.
 * Frase que junta itens conhecidos ("Morango, uva e kiwi no chocolate ao leite") também é traduzida.
 * Texto novo, que não está aqui, aparece em português até ganhar uma linha nesta lista.
 * Serve ao site (convidado) e à API (aviso do WhatsApp), sem nada de navegador.
 */

const DICIONARIO: Record<string, string> = {
  // Produtos
  'Aroska sem álcool': 'Alcohol-free Aroska',
  Aroska: 'Aroska',
  'Copinho de frutas': 'Fruit cup',
  'Fondue no palito': 'Fondue on a stick',
  'Escolha uma pronta ou monte a sua.': 'Pick a house favorite or make your own.',
  'Frutas banhadas no chocolate da cascata.': 'Fruit dipped in the chocolate fountain.',
  'Frutas no palito com chocolate.': 'Fruit on a stick with chocolate.',

  // Frutas
  Morango: 'Strawberry',
  Limão: 'Lime',
  Kiwi: 'Kiwi',
  Abacaxi: 'Pineapple',
  Acerola: 'Acerola cherry',
  Umbu: 'Umbu',
  Maracujá: 'Passion fruit',
  Uva: 'Grape',
  Manga: 'Mango',
  Tangerina: 'Tangerine',
  Melancia: 'Watermelon',
  Caju: 'Cashew fruit',
  Banana: 'Banana',
  Marshmallow: 'Marshmallow',
  Coco: 'Coconut',
  Laranja: 'Orange',
  Goiaba: 'Guava',
  Pêssego: 'Peach',
  Cereja: 'Cherry',
  'Frutas vermelhas': 'Berries',
  Mirtilo: 'Blueberry',
  Framboesa: 'Raspberry',
  Amora: 'Blackberry',

  // Bases
  Água: 'Water',
  Sprite: 'Sprite',
  'Água com gás': 'Sparkling water',
  'Água tônica': 'Tonic water',
  'Água de coco': 'Coconut water',
  Refrigerante: 'Soda',

  // Adicionais e coberturas
  'Leite condensado': 'Condensed milk',
  'Leite em pó': 'Powdered milk',
  Hortelã: 'Mint',
  Gengibre: 'Ginger',
  Mel: 'Honey',
  Canela: 'Cinnamon',
  'Chocolate ao leite': 'Milk chocolate',
  'Meio amargo': 'Dark chocolate',
  'Chocolate meio amargo': 'Dark chocolate',
  'Chocolate branco': 'White chocolate',
  Chocolate: 'Chocolate',
  Granulado: 'Chocolate sprinkles',
  'Coco ralado': 'Shredded coconut',
  Castanha: 'Cashew nuts',
  'Castanha de caju': 'Cashew nuts',
  Confete: 'Candy-coated chocolate',
  Amendoim: 'Peanuts',
  Paçoca: 'Paçoca (peanut candy)',
  'Doce de leite': 'Dulce de leche',
  Nutella: 'Nutella',
  Gelo: 'Ice',

  // Grupos
  Fruta: 'Fruit',
  Frutas: 'Fruits',
  'Frutas no palito': 'Fruits on the stick',
  Base: 'Base',
  Adicionais: 'Add-ons',
  Coberturas: 'Toppings',
  Opções: 'Options',
  'Escolha 1': 'Choose 1',
  'Até 2, opcional': 'Up to 2, optional',
  'Até 3': 'Up to 3',
  'Até 4': 'Up to 4',

  // Opções prontas
  'Clássica de morango': 'Classic strawberry',
  'Limão com hortelã': 'Lime and mint',
  'Maracujá cremoso': 'Creamy passion fruit',
  Clássico: 'Classic',
  Clássica: 'Classic',
  Tropical: 'Tropical',
  'Morango trufado': 'Strawberry truffle',
  'Palito de morango': 'Strawberry stick',
  'Palito misto': 'Mixed stick',
  'Palito branco': 'White chocolate stick',
  'Só morango, no chocolate ao leite': 'Just strawberry, in milk chocolate',
}

const chave = (t: string) => t.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR')
const MAPA = new Map(Object.entries(DICIONARIO).map(([pt, en]) => [chave(pt), en]))

/** Palavras que ligam os itens numa descrição: "Morango e uva no chocolate ao leite com granulado". */
const LIGACOES: [RegExp, string][] = [
  [/^,\s*$/, ', '],
  [/^\s+e\s+$/i, ' and '],
  [/^\s+com\s+$/i, ' with '],
  [/^\s+(no|na|em)\s+$/i, ' in '],
  [/^\s*\+\s*$/, '+ '],
]
const SEPARA = /(,\s*|\s+e\s+|\s+com\s+|\s+no\s+|\s+na\s+|\s+em\s+|^\s*\+\s*)/i

const minusculaNoMeio = (en: string, i: number) => (i === 0 ? en : en.charAt(0).toLowerCase() + en.slice(1))

/** Traduz um texto do cardápio. Sem tradução conhecida, devolve o original. */
export function emIngles(texto: string): string {
  if (!texto) return texto
  const direto = MAPA.get(chave(texto))
  if (direto) return direto
  // Frase com itens conhecidos ligados por "e", "com", "no"...
  const partes = texto.split(SEPARA).filter((p) => p !== '')
  if (partes.length < 2) return texto
  let out = ''
  let n = 0
  for (const p of partes) {
    const lig = LIGACOES.find(([re]) => re.test(p))
    if (lig) {
      out += lig[1]
      continue
    }
    const en = MAPA.get(chave(p))
    if (!en) return texto
    // "Chocolate sprinkles" no meio da frase fica "chocolate sprinkles"; nomes próprios (Sprite) ficam
    out += en === 'Sprite' || en === 'Nutella' ? en : minusculaNoMeio(en, n)
    n++
  }
  return out
}

/** Atalho: traduz só quando o idioma é inglês. */
export const noIdioma = (texto: string, idioma: 'pt' | 'en') => (idioma === 'en' ? emIngles(texto) : texto)
