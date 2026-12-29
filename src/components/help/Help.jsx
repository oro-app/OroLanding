import { Heading, Text } from 'oro-kit'
import { HomeCta } from '../home/HomeChrome'
import SmsBubble from '../home/SmsBubble'
import { HELP_LIMITS, HELP_SECTIONS } from './helpContent'
import './Help.css'

const COMMANDS = /\b(STOP|START)\b/

// The page is lowercased with CSS, but STOP and START are shown as they should be sent.
function withCommands(text) {
  return text.split(COMMANDS).map((part, index) => (
    COMMANDS.test(part) ? <span key={index} className="help-command">{part}</span> : part
  ))
}

function Thread({ feature }) {
  return (
    <div className="help-thread">
      <SmsBubble tone="light-purple" side="right"><span className="sr-only">You: </span>{withCommands(feature.example)}</SmsBubble>
      {feature.images && (
        <div className="help-images">
          {feature.images.map((image) => <img key={image} src={image} alt="Outfit picture from Oro" width="1086" height="1448" loading="lazy" decoding="async" />)}
        </div>
      )}
      <SmsBubble><span className="sr-only">Oro: </span>{withCommands(feature.reply)}</SmsBubble>
      {feature.sends && <p className="help-sends">+ {feature.sends}</p>}
    </div>
  )
}

export default function Help() {
  return (
    <div className="help halo-container">
      <section className="help-hero">
        <Text variant="label" muted className="help-kicker">What Oro can do.</Text>
        <Heading as="h1" variant="display">Everything you can <span className="help-em">text <em>Oro</em></span>.</Heading>
        <Text muted className="help-sub">
          There are no commands to learn. Text the way you’d text a friend with great taste. Here’s what Oro can help with, with examples of what you might text and what Oro might say back.
        </Text>
      </section>

      <div className="help-layout">
        <nav className="help-nav" aria-label="On this page">
          <ul>
            {HELP_SECTIONS.map(({ id, title }) => <li key={id}><a href={`#${id}`}>{title}</a></li>)}
            <li><a href="#limits">What Oro can’t do</a></li>
          </ul>
        </nav>

        <div>
          {HELP_SECTIONS.map(({ id, title, intro, features }) => (
            <section key={id} id={id} className="help-section" aria-labelledby={`${id}-title`}>
              <Heading as="h2" variant="title" id={`${id}-title`}>{title}</Heading>
              <Text muted className="help-intro">{intro}</Text>
              <ul className="help-features">
                {features.map((feature) => (
                  <li key={feature.title}>
                    <div>
                      <h3>{feature.title}</h3>
                      <p>{withCommands(feature.text)}</p>
                    </div>
                    <Thread feature={feature} />
                  </li>
                ))}
              </ul>
            </section>
          ))}

          <section id="limits" className="help-section" aria-labelledby="limits-title">
            <Heading as="h2" variant="title" id="limits-title">What Oro can’t do</Heading>
            <Text muted className="help-intro">Oro is a stylist, not a general assistant. It won’t:</Text>
            <ul className="help-limits">{HELP_LIMITS.map((limit) => <li key={limit}>{limit}</li>)}</ul>
          </section>

          <aside className="help-cta" aria-labelledby="help-cta-title">
            <Heading as="h2" variant="section" id="help-cta-title">Not sure where to start?</Heading>
            <p>Text Oro what you’re doing today and go from there. For anything else, <a href="/contact">write to the team</a>.</p>
            <HomeCta place="help">find my next look</HomeCta>
          </aside>
        </div>
      </div>
    </div>
  )
}
