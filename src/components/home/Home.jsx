import { useEffect, useRef, useState } from 'react'
import '../GoldBackground.css'
import { Heading, Text } from 'oro-kit'
import { HomeCta } from './HomeChrome'
import { getOroStarterText, ORO_TEXT_NUMBER_DISPLAY } from '../../lib/textOro'
import { useHomeMotion } from './useHomeMotion'
import DesignerChat from './DesignerChat'
import DesignerFeatures, { DesignerRibbon } from './DesignerFeatures'
import DesignerHeadline from './DesignerHeadline'
import OutfitGallery from './OutfitGallery'
import GoldBackground from '../GoldBackground'
import wardrobeDemo from '../../assets/demos/camera-roll-closet-polaroid-v3.webp'
import outfitIteration from '../../assets/demos/outfit-iteration-mens.webp'
import jotting from '../../assets/mascot/jotting.webp'
import { hasAnalyticsConsent, trackEvent } from '../../lib/analytics'

const FEATURES = [
  {
    title: 'show her your closet',
    description: 'your camera roll is already a closet. connect it, and oro builds your closet for you.',
    image: wardrobeDemo,
    imageAlt: 'Casual camera-roll photos of clothes in a closet, clothes spread on a bed, a mirror selfie, and a top-down outfit selfie.',
    width: 1254,
    height: 1254,
  },
  {
    title: 'don’t like it? tell her.',
    description: 'make it warmer. less basic. swap the jeans. start over. keep going until it actually feels like you.',
    image: outfitIteration,
    imageAlt: 'Two men’s streetwear outfit collages show black shorts replaced with olive cargo pants after an outgoing text says, “swap the shorts for cargos.”',
    width: 1254,
    height: 1254,
  },
  {
    title: 'the more you text her, the better she gets',
    description: 'she knows you don’t like jewelry, get cold easily, and have pilates on sunday mornings.',
    image: jotting,
    imageAlt: 'oro jotting notes in a notepad.',
    width: 1500,
    height: 1500,
  },
]
function CreatorTextFallback({ creatorReferral }) {
  const starterText = getOroStarterText(creatorReferral)
  const [copyStatus, setCopyStatus] = useState('')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(starterText)
      setCopyStatus('copied')
    } catch {
      setCopyStatus('select the text above to copy it')
    }
  }

  return (
    <details className="home-referral-fallback">
      <summary>can’t open messages?</summary>
      <p>send this to {ORO_TEXT_NUMBER_DISPLAY}</p>
      <p><strong>{starterText}</strong></p>
      <button type="button" onClick={copy}>copy starter text</button>
      {copyStatus && <p role="status">{copyStatus}</p>}
    </details>
  )
}

export default function Home({ creatorReferral }) {
  const motionRef = useHomeMotion()
  const heroRef = useRef(null)
  const viewedSectionsRef = useRef(new Set())
  const [showFloatingCta, setShowFloatingCta] = useState(false)

  useEffect(() => {
    const hero = heroRef.current
    const footer = document.querySelector('.halo-footer--landing')
    if (!hero || !footer || !('IntersectionObserver' in window)) return

    let heroPassed = false
    let footerVisible = false
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.target === hero) heroPassed = !entry.isIntersecting && entry.boundingClientRect.bottom <= 0
        if (entry.target === footer) footerVisible = entry.isIntersecting
      })
      setShowFloatingCta(heroPassed && !footerVisible)
    })
    observer.observe(hero)
    observer.observe(footer)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    let observer
    const observeSections = () => {
      if (!hasAnalyticsConsent() || !('IntersectionObserver' in window)) return

      observer?.disconnect()
      observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting || viewedSectionsRef.current.has(entry.target)) return
          viewedSectionsRef.current.add(entry.target)
          observer.unobserve(entry.target)
          trackEvent('section_view', { section_name: entry.target.dataset.analyticsSection })
        })
      }, { threshold: 0.12, rootMargin: '0px 0px -32px 0px' })

      document.querySelectorAll('[data-analytics-section]').forEach((section) => {
        if (!viewedSectionsRef.current.has(section)) observer.observe(section)
      })
    }

    observeSections()
    window.addEventListener('oro:analytics-consent-change', observeSections)
    return () => {
      observer?.disconnect()
      window.removeEventListener('oro:analytics-consent-change', observeSections)
    }
  }, [])

  return (
    <div className="halo-home" ref={motionRef}>
      <GoldBackground />
      <div className="home-copy">
        <div className="home-grid halo-container">
          <section className="home-panel" ref={heroRef} aria-labelledby="home-title" data-analytics-section="hero">
            <div className="home-hero-copy">
              <Heading as="h1" variant="display" id="home-title" aria-label="the ai fashion assistant you can text">
                <DesignerHeadline />
              </Heading>
              <Text muted className="home-description home-enter">
                personalized outfit advice for your closet, your style, and your plans.
              </Text>
              <div className="home-action">
                <HomeCta place="hero" className="home-enter" creatorReferral={creatorReferral}>find my next look</HomeCta>
                {creatorReferral && <CreatorTextFallback creatorReferral={creatorReferral} />}
              </div>
            </div>
          </section>
          <DesignerChat />
          <DesignerRibbon />
        </div>
        <DesignerFeatures features={FEATURES} />
        <OutfitGallery />
      </div>
      <div className={`home-floating-cta${showFloatingCta ? ' home-floating-cta--visible' : ''}`} inert={showFloatingCta ? undefined : ''}>
        <HomeCta place="floating" creatorReferral={creatorReferral}>find my next look</HomeCta>
      </div>
    </div>
  )
}
