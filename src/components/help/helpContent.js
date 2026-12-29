// What the texting agent can do. Keep in step with its tools and system prompt in
// oro-central: src/agentsystem2/tools/__init__.py and src/agentsystem2/runtime/agent.py.
export const HELP_SECTIONS = [
  {
    id: 'closet',
    title: 'Your closet',
    intro: 'Oro styles you from clothes you already own, so this is the best place to start.',
    features: [
      { title: 'Add clothes by texting photos', text: 'Send up to 10 photos in one message. Single pieces, piles on the bed, and mirror selfies all work. Oro finds each piece and sends back a picture of what was added.', example: 'Add these to my closet' },
      { title: 'Open your closet page', text: 'Get a private link where you can see everything, rename or delete pieces, clear out duplicates, and upload more photos. It works for one hour. Anyone with the link can change your closet, so keep it to yourself.', example: 'Send me my closet link' },
      { title: 'Ask what you own', text: 'Oro can look through your closet and answer questions about it.', example: 'How many black tops do I have?' },
    ],
  },
  {
    id: 'outfits',
    title: 'Outfits',
    intro: 'Full looks from your own closet, sent as a picture with the reasoning behind them.',
    features: [
      { title: 'Get dressed for anything', text: 'Work, a date, a wedding, a flight, a lazy Sunday. Say where you’re going and how you want to feel.', example: 'What should I wear to dinner tonight?' },
      { title: 'See a few options', text: 'Ask for up to 3 outfits at a time.', example: 'Give me 3 fits for the office' },
      { title: 'Build around a piece', text: 'Name something you want to wear, or send a photo of it, and Oro styles the rest.', example: 'Make an outfit with my green jacket' },
      { title: 'Change what you don’t like', text: 'Swap a piece, change the mood, or start over.', example: 'Swap the jeans for something dressier' },
      { title: 'Dress for the weather', text: 'Tell Oro your city once and outfits will take the forecast into account.', example: 'I live in Toronto' },
      { title: 'See an outfit again', text: 'Oro can resend the last look it made for you.', example: 'Send me that outfit again' },
    ],
  },
  {
    id: 'try-on',
    title: 'Try-on',
    intro: 'Send one full-body photo and see clothes on you before you get changed.',
    features: [
      { title: 'Try on an outfit', text: 'See any outfit Oro made for you, on you.', example: 'Show me this on me' },
      { title: 'Try on clothes you don’t own', text: 'Send a store screenshot or a photo of a piece. You can mix it with clothes from your closet too.', example: 'Try this jacket on me with my grey trousers' },
      { title: 'Fix the layers', text: 'If a layer is missing or in the wrong order, say so and Oro will redo it.', example: 'The sweater should go under the coat' },
    ],
  },
  {
    id: 'feedback',
    title: 'Honest opinions',
    intro: 'Oro has taste and will tell you, kindly, when something isn’t working.',
    features: [
      { title: 'Get feedback on your outfit', text: 'Send a photo of what you’re wearing and ask what works and what to change.', example: 'Does this work for a first date?' },
      { title: 'Get a rating', text: 'Ask for a score if you want one.', example: 'Rate my fit' },
      { title: 'Buy it or skip it', text: 'Send something you’re thinking of buying. Oro checks it against your closet and your taste, then gives you a clear answer.', example: 'Should I buy these boots?' },
    ],
  },
  {
    id: 'shopping',
    title: 'Shopping',
    intro: 'When you do want something new, Oro searches online stores and sends picks with prices, reasons, and links. You check out with the store.',
    features: [
      { title: 'Find a specific piece', text: 'Describe it, with a budget if you have one.', example: 'Find me black trousers under $120' },
      { title: 'Match something you own', text: 'Get pieces that go with an item or an outfit in your closet.', example: 'What shoes would go with my navy suit?' },
      { title: 'Find it from a photo', text: 'Send a picture of one piece to find it or something close.', example: 'Where can I get this?' },
      { title: 'Recreate a whole look', text: 'Send an outfit you love. Oro checks what you already have and finds the rest.', example: 'How do I get this look?' },
      { title: 'Fill the gaps', text: 'Find the few pieces that would go with the most of what you own.', example: 'What’s missing from my closet?' },
      { title: 'Shop for an event or trip', text: 'Oro checks your closet first and only looks for what you’re missing.', example: 'I’m going to Tokyo in March, what do I need?' },
      { title: 'Replace or upgrade', text: 'Swap out something worn out for a similar or better version.', example: 'My white sneakers are done, find me new ones' },
      { title: 'Build a capsule', text: 'Get a small set of pieces that all work together.', example: 'Build me a minimalist work capsule' },
      { title: 'Try a new style', text: 'Move toward a different look a few pieces at a time.', example: 'I want to dress more old money' },
      { title: 'Go back to earlier picks', text: 'See something again, or see it on you.', example: 'Send me that second jacket again' },
    ],
  },
  {
    id: 'advice',
    title: 'Style and clothing advice',
    intro: 'You don’t need a closet or a photo for these. If it’s about clothes or style, just ask.',
    features: [
      { title: 'Take care of your clothes', text: 'Washing, stains, storage, and making things last.', example: 'How do I keep my white tees white?' },
      { title: 'Understand a dress code', text: 'What it means, and how far you can bend it.', example: 'What does smart casual actually mean?' },
      { title: 'Work out colours and fit', text: 'What goes together, what to tuck, cuff, or layer, and how things should fit.', example: 'Can I wear navy with black?' },
      { title: 'Find your style', text: 'Talk through what you like, what you keep reaching for, and where you want to go next.', example: 'Help me figure out my style' },
      { title: 'Pack for a trip', text: 'Plan what to bring and how to wear it more than once.', example: 'Help me pack for 4 days in a carry-on' },
    ],
  },
  {
    id: 'mornings',
    title: 'Morning messages',
    intro: 'A text to start the day, usually with two outfits from your closet.',
    features: [
      { title: 'Pick your time', text: 'Choose any hour or half hour, in your own timezone.', example: 'Text me outfits at 7:30 every morning' },
      { title: 'Turn them on or off', text: 'Change your mind whenever you like. Oro skips the morning if you’ve already texted that day, and pauses after two go unanswered until you text again.', example: 'Turn off my morning messages' },
    ],
  },
  {
    id: 'memory',
    title: 'What Oro remembers',
    intro: 'Tell Oro something once and it carries into future advice. You can change or clear it by text.',
    features: [
      { title: 'Your taste', text: 'What you love, what you avoid, and what your week looks like.', example: 'I never wear skinny jeans' },
      { title: 'Your sizes and budget', text: 'Top, bottom, and shoe sizes, whether you shop menswear, womenswear, or both, and what you usually spend on one piece.', example: 'I’m a medium and I wear size 10 shoes' },
      { title: 'Your city', text: 'Used for the weather. The city is enough, no address needed.', example: 'I moved to Montreal' },
    ],
  },
  {
    id: 'account',
    title: 'Your account',
    intro: 'The practical things, also by text.',
    features: [
      { title: 'Manage your subscription', text: 'Get a link to see your price, update your payment method, or cancel.', example: 'I want to cancel my subscription' },
      { title: 'Report a problem', text: 'Tell Oro when something goes wrong and it will let the team know.', example: 'My last outfit never showed up' },
      { title: 'Stop all texts', text: 'Reply STOP to stop every message and START to come back. STOP doesn’t cancel a paid subscription, so cancel that separately.', example: 'STOP' },
    ],
  },
]

export const HELP_LIMITS = [
  'Search the web, make bookings, or help with things that aren’t about clothes or style.',
  'Buy things for you. Oro sends the link and you check out with the store.',
  'Rename or delete a piece in the chat. Use your closet page for that.',
  'Schedule a one-off reminder. Morning messages are the only texts you can schedule.',
]
