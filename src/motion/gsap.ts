import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { CustomEase } from 'gsap/CustomEase'

gsap.registerPlugin(ScrollTrigger, CustomEase)

/** Easing "viscoso": arranque lento, corpo pesado e leve acomodação no final. */
CustomEase.create('viscous', 'M0,0 C0.2,0 0.24,0.56 0.42,0.84 0.58,1.04 0.7,1.01 1,1')
/** Escorrer: acelera como um líquido denso caindo. */
CustomEase.create('pour', 'M0,0 C0.5,0 0.72,0.42 1,1')
/** Assentar: desacelera longamente, como chocolate se acomodando. */
CustomEase.create('settle', 'M0,0 C0.12,0.6 0.3,0.94 1,1')

gsap.defaults({ ease: 'viscous', duration: 1 })

export { gsap, ScrollTrigger }
