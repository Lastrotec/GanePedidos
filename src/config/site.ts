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
  status: 'launched' as LaunchStatus,
  statusLabel: 'Eventos',

  contacts: {
    /** URL completa, ex.: 'https://www.instagram.com/perfil-real'. Vazio = oculto. */
    instagram: 'https://www.instagram.com/somosgane/',
    /** O @ que aparece ao lado do ícone. */
    instagramUsuario: '@somosgane',
    /** Link completo do WhatsApp, ex.: 'https://wa.me/5571XXXXXXXXX'. Vazio = oculto. */
    whatsapp: 'https://wa.me/5571982075647?text=' + encodeURIComponent('Olá! Vim pelo site da Ganê e quero saber mais para o meu evento.'),
  },

  seo: {
    title: 'Ganê | Carrinhos gastronômicos para eventos em Salvador',
    description:
      'Carrinho de fondue, cascata de chocolate, copinho de frutas e Aroska sem álcool para casamentos, aniversários e eventos em Salvador, Bahia.',
  },

  hero: {
    eyebrow: 'Experiências gastronômicas · Salvador',
    titleLines: ['Momentos que', 'transbordam', 'sabor.'],
    text: 'Drinks sem álcool e tropicais, fondue, cascatas de chocolate e muito mais para a sua festa.',
    cta: 'Conheça a Ganê',
    photo: {
      src: '/images/carrinho-gane-dia.webp',
      alt: 'Carrinho da Ganê com cascata de chocolate, morangos, uvas, marshmallows e palitos, sob um ombrelone branco',
    } as Photo,
  },

  about: {
    label: 'Sobre',
    titleLines: ['Feita para eventos.', 'Pensada para encantar.'],
    paragraphs: [
      'A Ganê leva carrinhos gastronômicos para casamentos, aniversários, formaturas e eventos corporativos em Salvador.',
      'Aroska sem álcool, copinho de frutas e fondue no palito, com apresentação caprichada e pedido pelo celular, sem fila.',
    ],
    photo: {
      src: '/images/gane-evento.webp',
      alt: 'Carrinho da Ganê com fondue e frutas em um evento, com convidados ao fundo',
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
        description: 'Serve de tudo: doces, drinks, fondue e mais.',
        photo: { src: '/images/carrinho-gane-card.webp', alt: 'Carrinho da Ganê com cascata de chocolate e frutas, iluminado, em um evento' },
      },
      {
        id: 'drinks',
        title: 'Drinks sem álcool',
        description: 'Refrescantes, coloridos e tropicais.',
        photo: { src: '/images/drinks-800.webp', alt: 'Drinks sem álcool coloridos, decorados com morango, limão e hortelã' },
      },
      {
        id: 'outras',
        title: 'Outras delícias',
        description: 'Fondue, frutas e muito além do chocolate.',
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
    text: 'A Ganê leva experiências gastronômicas aos eventos de Salvador, Bahia.',
    photo: {
      src: unsplash('1787156154351-70adc350fcac', 1400),
      alt: 'Rua de paralelepípedos do Pelourinho, em Salvador',
    } as Photo,
  },

  /**
   * Mensagens que alternam no título da aba quando o visitante sai do site.
   * Ao voltar, aparece `welcomeBackTitle` por um instante e o título normal retorna.
   */
  awayTitles: ['Volte! 🍓', 'Tem algo te esperando…', 'Você não vai se arrepender 😉'],
  welcomeBackTitle: 'Oba, voltou! 😍',

  comingSoon: {
    titleLines: ['Transforme', 'o seu evento', 'com a Ganê.'],
    signature: 'Orçamento sem compromisso',
    instagramCta: 'Siga no Instagram',
    whatsappCta: 'Orçamento no WhatsApp',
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

/** O mesmo site em inglês (fotos e contatos iguais, só muda o texto). */
export const siteEn: typeof site = {
  ...site,
  statusLabel: 'Events',
  contacts: {
    ...site.contacts,
    whatsapp: 'https://wa.me/5571982075647?text=' + encodeURIComponent("Hi! I found Ganê's website and would like to know more for my event."),
  },
  seo: {
    title: 'Ganê | Food carts for events in Salvador, Brazil',
    description: 'Fondue, chocolate fountain, fruit cups and alcohol-free Aroska carts for weddings, birthdays and events in Salvador, Brazil.',
  },
  hero: {
    ...site.hero,
    eyebrow: 'Food experiences · Salvador',
    titleLines: ['Moments', 'overflowing', 'with flavor.'],
    text: 'Alcohol-free tropical drinks, fondue, chocolate fountains and much more for your party.',
    cta: 'Meet Ganê',
    photo: { ...site.hero.photo, alt: 'Ganê cart with a chocolate fountain, strawberries, grapes, marshmallows and skewers under a white umbrella' },
  },
  about: {
    ...site.about,
    label: 'About',
    titleLines: ['Made for events.', 'Designed to delight.'],
    paragraphs: [
      'Ganê brings food carts to weddings, birthdays, graduations and corporate events in Salvador.',
      'Alcohol-free Aroska, fruit cups and fondue on a stick, beautifully served and ordered by phone, with no line.',
    ],
    photo: { ...site.about.photo, alt: 'Ganê cart with fondue and fruit at an event, with guests in the background' },
  },
  experiences: {
    label: 'Experiences',
    title: 'Flavor is part of the party.',
    items: [
      {
        id: 'cascatas',
        title: 'Chocolate fountains',
        description: 'Chocolate in motion, for an irresistible moment.',
        photo: { src: '/images/cascata.webp', alt: 'Chocolate fountain surrounded by strawberries, marshmallows and pretzels' },
      },
      {
        id: 'carrinhos',
        title: 'Food carts',
        description: 'Serving it all: sweets, drinks, fondue and more.',
        photo: { src: '/images/carrinho-gane-card.webp', alt: 'Ganê cart with a chocolate fountain and fruit, lit up at an event' },
      },
      {
        id: 'drinks',
        title: 'Alcohol-free drinks',
        description: 'Refreshing, colorful and tropical.',
        photo: { src: '/images/drinks-800.webp', alt: 'Colorful alcohol-free drinks with strawberry, lime and mint' },
      },
      {
        id: 'outras',
        title: 'More treats',
        description: 'Fondue, fruit and much more than chocolate.',
        photo: { src: '/images/fondue-800.webp', alt: 'Fondue with strawberry and peach, surrounded by fruit bowls' },
      },
    ],
  },
  events: {
    ...site.events,
    label: 'Events',
    title: 'Wherever there is a reason to celebrate.',
    items: ['Birthdays', 'Weddings', 'Graduations', 'Get-togethers', 'Corporate events', 'Special celebrations'],
    support: 'From intimate gatherings to big celebrations, we want to be part of the moments worth remembering.',
    photo: { ...site.events.photo, alt: 'Event table decorated with flowers and warm lights' },
  },
  salvador: {
    ...site.salvador,
    label: 'Salvador · Bahia',
    title: 'Made to celebrate in Salvador.',
    text: 'Ganê brings food experiences to events in Salvador, Bahia, Brazil.',
    photo: { ...site.salvador.photo, alt: 'Cobblestone street in Pelourinho, Salvador' },
  },
  awayTitles: ['Come back!', 'Something is waiting for you…', 'You will not regret it'],
  welcomeBackTitle: 'Yay, you are back!',
  comingSoon: {
    titleLines: ['Transform', 'your event', 'with Ganê.'],
    signature: 'Free, no-obligation quote',
    instagramCta: 'Follow us on Instagram',
    whatsappCta: 'Quote on WhatsApp',
  },
}
