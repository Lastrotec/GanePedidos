import { useIdioma } from '../idioma'
import { site, siteEn } from './site'

/** Textos do site no idioma escolhido (PT ou EN). */
export const useSite = () => (useIdioma() === 'en' ? siteEn : site)
