import { useEffect } from 'react'
import { Header } from './components/Header'
import { Hero } from './components/Hero'
import { LiquidIntro } from './components/LiquidIntro'
import { AboutSection, ComingSoon, EventsSection, ExperiencesSection, Footer, SalvadorSection, WhatsFlutuante } from './components/Sections'
import { ScrollTrigger } from './motion/gsap'
import { MotionProvider, useMotion } from './motion/MotionProvider'
import { ReducedMotionHandler } from './motion/ReducedMotionHandler'
import { useAwayTitle } from './hooks/useAwayTitle'
import { useSite } from './config/useSite'
import { useIdioma } from './idioma'

function Page() {
  const { introActive } = useMotion()
  const site = useSite()
  const en = useIdioma() === 'en'
  // Antes do useAwayTitle: ele guarda o título da aba para restaurar depois
  useEffect(() => {
    document.title = site.seo.title
    document.querySelector('meta[name="description"]')?.setAttribute('content', site.seo.description)
  }, [site])
  useAwayTitle(site.awayTitles, site.welcomeBackTitle, 4000)

  // Recalcula as posições de scroll quando as fontes carregam e após a intro
  useEffect(() => {
    document.fonts?.ready.then(() => ScrollTrigger.refresh()).catch(() => {})
  }, [])
  useEffect(() => {
    if (!introActive) ScrollTrigger.refresh()
  }, [introActive])

  return (
    <>
      <ReducedMotionHandler />
      {introActive && <LiquidIntro />}
      <a className="skip-link" href="#sobre">
        {!en ? 'Pular para o conteúdo' : 'Skip to content'}
      </a>
      <Header />
      <main id="conteudo">
        <Hero />
        <AboutSection />
        <ExperiencesSection />
        <EventsSection />
        <SalvadorSection />
        <ComingSoon />
      </main>
      <Footer />
      {!introActive && <WhatsFlutuante />}
    </>
  )
}

export default function App() {
  return (
    <MotionProvider>
      <Page />
    </MotionProvider>
  )
}
