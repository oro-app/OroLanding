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

function HelpLink({ href, children }) {
  return <a className="help-link" href={href}>{children}</a>
}

function HelpContents({ categories }) {
  return (
    <nav className="help-nav" id="contents" tabIndex={-1} aria-labelledby="contents-title">
      <Heading as="h2" variant="card" id="contents-title">Contents</Heading>
      {categories.map(({ category, sections }) => (
        <div key={category}>
          <Heading as="h3" variant="subheading">{category}</Heading>
          <ul>
            {sections.map(({ id, title }) => (
              <li key={id}><HelpLink href={`#${id}`}>{title}</HelpLink></li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}

function Examples({ features, title, id }) {
  const [first, ...more] = features.map((feature, index) => (
    <details key={feature.title} open={index === 0}>
      <summary>{feature.title}</summary>
      <Thread feature={feature} />
      <p>{withCommands(feature.text)}</p>
    </details>
  ))

  return (
    <>
      {first}
      {more.length === 1 || id === 'closet' || id === 'account' ? more : (
        <details className="help-more">
          <summary>More examples ({more.length})<span className="sr-only"> for {title}</span></summary>
          {more}
        </details>
      )}
    </>
  )
}

export default function Help() {
  const categories = [...new Set(HELP_SECTIONS.map(section => section.category))].map(category => ({
    category,
    sections: HELP_SECTIONS.filter(section => section.category === category),
  }))

  return (
    <div className="help halo-container">
      <section className="help-hero">
        <Heading as="h1" variant="display">What should I <span className="help-em">text <em>Oro</em></span>?</Heading>
        <Text muted className="help-sub">Start with what’s on your mind. Here’s how your first chat might go.</Text>
        <Thread feature={{
          example: 'Dinner in an hour and I have no idea what to wear',
          reply: 'let’s start with one piece you love. what are you in the mood to wear?',
        }} />
      </section>

      <div className="help-layout">
        <HelpContents categories={categories} />

        <div>
          {categories.map(({ category, sections }) => (
            <section key={category} className="help-category">
              <Heading as="h2" variant="title">{category}</Heading>
              {sections.map(({ id, title, intro, features }) => (
                <section key={id} id={id} tabIndex={-1} className="help-section" aria-labelledby={`${id}-title`}>
                  <Heading as="h3" variant="card" id={`${id}-title`}>{title}</Heading>
                  <Text muted className="help-intro">{intro}</Text>
                  {features ? (
                    <Examples features={features} title={title} id={id} />
                  ) : (
                    <ul className="help-limits">{HELP_LIMITS.map(limit => <li key={limit}>{limit}</li>)}</ul>
                  )}
                </section>
              ))}
            </section>
          ))}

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
