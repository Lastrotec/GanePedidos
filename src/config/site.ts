/**
 * Configuração editável da Ganê.
 *
 * - Contatos: preencha somente com URLs reais. Links vazios não são exibidos.
 * - Imagens: por enquanto são fotos ilustrativas do Unsplash (licença livre).
 *   Para usar as fotos da Ganê, coloque os arquivos em /public/images/ e troque
 *   o valor por um caminho local, ex.: '/images/hero.jpg'.
 */

export type LaunchStatus = 'coming-soon' | 'launched'

export interface Photo {
  src: string
  alt: string
}

export interface Experience {
  id: string
  title: string
  description: string
  photo: Photo
}

/** Foto temporária do Unsplash recortada no tamanho certo. */
const unsplash = (id: string, w = 1400) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`

export const site = {
  name: 'Ganê',
  city: 'Salvador',
  state: 'BA',
  status: 'coming-soon' as LaunchStatus,
  statusLabel: 'Em breve',

  contacts: {
    /** URL completa, ex.: 'https://www.instagram.com/perfil-real'. Vazio = oculto. */
    instagram: '',
    /** Link completo do WhatsApp, ex.: 'https://wa.me/5571XXXXXXXXX'. Vazio = oculto. */
    whatsapp: '',
  },

  seo: {
    title: 'Ganê — Experiências gastronômicas para eventos em Salvador | Em breve',
    description:
      'Carrinhos gastronômicos para eventos em Salvador: caipiroskas sem álcool, drinks tropicais, frutas, fondue, cascatas de chocolate e muito mais. A Ganê está chegando.',
  },

  hero: {
    eyebrow: 'Experiências gastronômicas · Salvador',
    titleLines: ['Momentos que', 'transbordam', 'sabor.'],
    text: 'Caipiroskas sem álcool, drinks tropicais, frutas, fondue, cascatas de chocolate e muito mais: carrinhos gastronômicos pensados para transformar celebrações em lembranças.',
    cta: 'Conheça a Ganê',
    photo: {
      src: '/images/carrinho-1-1400.webp',
      alt: 'Carrinho Ganê com cascata de chocolate, docinhos e frutas sob um ombrelone branco',
    } as Photo,
  },

  about: {
    label: 'Sobre',
    titleLines: ['Mais do que doces.', 'Momentos para lembrar.'],
    paragraphs: [
      'A Ganê nasce para levar sabor, encanto e uma experiência especial a cada celebração.',
      'Nossa proposta combina apresentação, cuidado e experiências gastronômicas que tornam cada encontro ainda mais gostoso.',
    ],
    photo: {
      src: unsplash('1630953900113-ab915924aab2', 1200),
      alt: 'Docinhos de chocolate em forminhas',
    } as Photo,
  },

  experiences: {
    label: 'Experiências',
    title: 'O sabor faz parte da festa.',
    items: [
      {
        id: 'cascatas',
        title: 'Cascatas de chocolate',
        description: 'O chocolate em movimento, criando um momento irresistível.',
        photo: { src: '/images/cascata.webp', alt: 'Cascata de chocolate cercada de morangos, marshmallows e pretzels' },
      },
      {
        id: 'carrinhos',
        title: 'Carrinhos gastronômicos',
        description: 'Um carrinho que serve de tudo: doces, drinks, fondue e o que a sua festa pedir, com charme e sabor.',
        photo: { src: '/images/carrinho-2-800.webp', alt: 'Carrinho gastronômico Ganê montado em um jardim' },
      },
      {
        id: 'drinks',
        title: 'Caipiroskas sem álcool e coquetéis',
        description: 'Drinks refrescantes, coloridos e com sabores tropicais para brindar a noite toda.',
        photo: { src: '/images/drinks-800.webp', alt: 'Caipiroskas sem álcool coloridas decoradas com morango, limão e hortelã' },
      },
      {
        id: 'outras',
        title: 'Outras delícias',
        description: 'Fondue, frutas tropicais e novidades no cardápio que vão muito além do chocolate.',
        photo: { src: '/images/fondue-800.webp', alt: 'Fondue com morango e pêssego, cercado de potes de frutas' },
      },
    ] as Experience[],
  },

  events: {
    label: 'Eventos',
    title: 'Onde houver um motivo para celebrar.',
    items: [
      'Aniversários',
      'Casamentos',
      'Formaturas',
      'Confraternizações',
      'Eventos corporativos',
      'Comemorações especiais',
    ],
    support:
      'De encontros intimistas a grandes celebrações, queremos fazer parte dos momentos que merecem ser lembrados.',
    photo: {
      src: unsplash('1776267890245-a54746d62d1a', 1800),
      alt: 'Mesa de evento decorada com flores e luzes quentes',
    } as Photo,
  },

  salvador: {
    label: 'Salvador · Bahia',
    title: 'Feito para celebrar em Salvador.',
    text: 'A Ganê está chegando para levar experiências gastronômicas aos eventos de Salvador, Bahia.',
    photo: {
      src: unsplash('1787156154351-70adc350fcac', 1400),
      alt: 'Rua de paralelepípedos do Pelourinho, em Salvador',
    } as Photo,
  },

  /**
   * Mensagens que alternam no título da aba quando o visitante sai do site.
   * Ao voltar, aparece `welcomeBackTitle` por um instante e o título normal retorna.
   */
  awayTitles: [
    'Volte! 🍓 Você não vai se arrepender',
    '🍹 Tem caipiroska te esperando…',
    '🍍 Sabores tropicais te chamando!',
    '🍫 Muitas delícias por aqui…',
    'Ei, a festa é aqui! 🎉',
  ],
  welcomeBackTitle: 'Que bom que voltou! 😍',

  comingSoon: {
    titleLines: ['Algo delicioso', 'está chegando.'],
    signature: 'Em breve em Salvador',
    instagramCta: 'Acompanhe no Instagram',
  },
}

/** Aceita apenas URLs https reais; qualquer outra coisa desativa o link. */
export function safeUrl(url: string | null | undefined): string | null {
  if (!url) return null
  try {
    const u = new URL(url)
    return u.protocol === 'https:' ? u.toString() : null
  } catch {
    return null
  }
}
