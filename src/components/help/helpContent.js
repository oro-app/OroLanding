import businessCasual from '../../assets/outfit-gallery/business-casual.webp'
import classyDinner from '../../assets/outfit-gallery/classy-dinner-v2.webp'
import creativeSmartCasual from '../../assets/outfit-gallery/creative-smart-casual.webp'
import smartCasual from '../../assets/outfit-gallery/smart-casual.webp'
import softDate from '../../assets/outfit-gallery/soft-date.webp'
import tailoredWorkday from '../../assets/outfit-gallery/tailored-workday.webp'

// What the texting agent can do. Keep in step with its tools and system prompt in
// oro-central: src/agentsystem2/tools/__init__.py and src/agentsystem2/runtime/agent.py.
// Replies are examples in Oro's voice. `sends` labels an attachment we don't show.
export const HELP_SECTIONS = [
  {
    id: 'closet',
    category: 'The basics',
    title: 'Add your clothes',
    intro: 'Start with a few favourites. A photo of the clothes on your bed is enough.',
    features: [
      { title: 'Add clothes by texting photos', text: 'Send up to 10 photos in one message. Single pieces, piles on the bed, and mirror selfies all work. Oro finds each piece and sends back a picture of what was added.', example: 'Add these to my closet', reply: 'done, 6 new pieces are in your closet. that’s 23 now - more combos to work with', sends: 'a picture of everything added' },
      { title: 'Open your closet page', text: 'Get a private link where you can see everything, rename or delete pieces, clear out duplicates, and upload more photos. It works for one hour. Anyone with the link can change your closet, so keep it to yourself.', example: 'Send me my closet link', reply: 'here you go. it works for an hour, and anyone with the link can see and change your closet, so keep it to yourself', sends: 'your closet link' },
      { title: 'Ask what you own', text: 'Oro can look through your closet and answer questions about it.', example: 'How many black tops do I have?', reply: 'four, and three of them are tees. the off-shoulder knit is the one you should be wearing more' },
    ],
  },
  {
    id: 'outfits',
    category: 'The basics',
    title: 'Get your first outfit',
    intro: 'Got plans tonight? Tell Oro where you’re going and see what works from your closet.',
    features: [
      { title: 'Get dressed for anything', text: 'Work, a date, a wedding, a flight, a lazy Sunday. Say where you’re going and how you want to feel.', example: 'What should I wear to dinner tonight?', reply: 'the black knit keeps the satin skirt from feeling too dressy, and the slingbacks make it dinner', images: [classyDinner] },
      { title: 'See a few options', text: 'Ask for up to 3 outfits at a time.', example: 'Give me 3 fits for the office', reply: 'here are your fits!\n\n1. easy blue - the oxford and navy chinos do all the work\n2. soft tailoring - the suede jacket relaxes the pleated trousers\n3. big meeting - the double-breasted blazer means business', images: [businessCasual, creativeSmartCasual, tailoredWorkday] },
      { title: 'Build around a piece', text: 'Name something you want to wear, or send a photo of it, and Oro styles the rest.', example: 'Make an outfit with my pink cardigan', reply: 'the cream keeps the pink soft, and the burgundy shoes and bag stop it from getting too sweet', images: [softDate] },
      { title: 'Change what you don’t like', text: 'Swap a piece, change the mood, or start over.', example: 'Swap the jeans for something dressier', reply: 'pleated black trousers sharpen it up, and the white tee keeps it from feeling like a suit', images: [smartCasual] },
      { title: 'Dress for the weather', text: 'Tell Oro your city once and outfits will take the forecast into account.', example: 'I live in Toronto', reply: 'noted, you’re in toronto. i’ll check the weather there when i dress you' },
      { title: 'See an outfit again', text: 'Oro can resend the last look it made for you.', example: 'Send me that outfit again', reply: 'here it is again', images: [classyDinner] },
    ],
  },
  {
    id: 'try-on',
    category: 'Features',
    title: 'Try it on',
    intro: 'Send one full-body photo and see clothes on you before you get changed.',
    features: [
      { title: 'Try on an outfit', text: 'See any outfit Oro made for you, on you.', example: 'Show me this on me', reply: 'your try-on’s ready. tell me if anything looks off', sends: 'a picture of you in the outfit' },
      { title: 'Try on clothes you don’t own', text: 'Send a store screenshot or a photo of a piece. You can mix it with clothes from your closet too.', example: 'Try this jacket on me with my grey trousers', reply: 'ready! have a look and tell me if anything’s off', sends: 'a picture of you in the jacket and trousers' },
      { title: 'Fix the layers', text: 'If a layer is missing or in the wrong order, say so and Oro will redo it.', example: 'The sweater should go under the coat', reply: 'fixed the order, take another look', sends: 'a new try-on picture' },
    ],
  },
  {
    id: 'feedback',
    category: 'Features',
    title: 'Get a second opinion',
    intro: 'Oro has taste and will tell you, kindly, when something isn’t working.',
    features: [
      { title: 'Get feedback on your outfit', text: 'Send a photo of what you’re wearing and ask what works and what to change.', example: 'Does this work for a first date?', reply: 'yes, the jacket is doing a lot for you. i’d swap the running shoes for something cleaner - they’re the only part that says errands' },
      { title: 'Get a rating', text: 'Ask for a score if you want one.', example: 'Rate my fit', reply: '8/10. the proportions are great. lose the belt and it’s a 9, it cuts the line' },
      { title: 'Buy it or skip it', text: 'Send something you’re thinking of buying. Oro checks it against your closet and your taste, then gives you a clear answer.', example: 'Should I buy these boots?', reply: 'pass. you already have two black ankle boots that do the same job. a brown pair would get you a lot more outfits' },
    ],
  },
  {
    id: 'shopping',
    category: 'Features',
    title: 'Shop for something new',
    intro: 'When you do want something new, Oro searches online stores and sends picks with prices, reasons, and links. You check out with the store.',
    features: [
      { title: 'Find a specific piece', text: 'Describe it, with a budget if you have one.', example: 'Find me black trousers under $120', reply: 'wide-leg wool-blend trousers, $98 - they drape well and work with the loafers you own', sends: 'a link to the store' },
      { title: 'Match something you own', text: 'Get pieces that go with an item or an outfit in your closet.', example: 'What shoes would go with my navy suit?', reply: 'dark brown leather loafers, $140 - softer than black against navy, and you can wear them with jeans too', sends: 'a link to the store' },
      { title: 'Find it from a photo', text: 'Send a picture of one piece to find it or something close.', example: 'Where can I get this?', reply: 'here are the closest matches i found, closest first', sends: 'picks with prices and links' },
      { title: 'Recreate a whole look', text: 'Send an outfit you love. Oro checks what you already have and finds the rest.', example: 'How do I get this look?', reply: 'you already have the white tee and the jeans. you’re just missing the suede jacket, so i found you one', sends: 'a pick with its price and link' },
      { title: 'Fill the gaps', text: 'Find the few pieces that would go with the most of what you own.', example: 'What’s missing from my closet?', reply: 'a mid-weight jacket. you go straight from hoodie to winter coat, and one good layer would work with most of your closet', sends: 'picks with prices and links' },
      { title: 'Shop for an event or trip', text: 'Oro checks your closet first and only looks for what you’re missing.', example: 'I’m going to Tokyo in March, what do I need?', reply: 'your knits and jeans will do most of the work. you’re missing a light rain jacket and shoes you can walk in all day', sends: 'picks with prices and links' },
      { title: 'Replace or upgrade', text: 'Swap out something worn out for a similar or better version.', example: 'My white sneakers are done, find me new ones', reply: 'found you a pair just as simple, in leather this time so they’ll clean up easier', sends: 'a pick with its price and link' },
      { title: 'Build a capsule', text: 'Get a small set of pieces that all work together.', example: 'Build me a minimalist work capsule', reply: 'five pieces that all work together: a navy blazer, white shirt, fine knit, grey trousers, and black loafers', sends: 'picks with prices and links' },
      { title: 'Try a new style', text: 'Move toward a different look a few pieces at a time.', example: 'I want to dress more old money', reply: 'start with a cable knit and pleated trousers. they’ll work with the oxford shirts you already have', sends: 'picks with prices and links' },
      { title: 'Go back to earlier picks', text: 'See something again, or see it on you.', example: 'Send me that second jacket again', reply: 'here’s that one again. want to see it on you?', sends: 'the pick with its price and link' },
    ],
  },
  {
    id: 'advice',
    category: 'Features',
    title: 'Ask for style advice',
    intro: 'You don’t need a closet or a photo for these. If it’s about clothes or style, just ask.',
    features: [
      { title: 'Take care of your clothes', text: 'Washing, stains, storage, and making things last.', example: 'How do I keep my white tees white?', reply: 'wash them with whites only and skip the fabric softener, it leaves a film that dulls them. add oxygen bleach instead of chlorine, which can turn them yellow' },
      { title: 'Understand a dress code', text: 'What it means, and how far you can bend it.', example: 'What does smart casual actually mean?', reply: 'relaxed, but on purpose. dark jeans or trousers, a nice knit or shirt, clean shoes. if you’d wear it to the gym, it’s out' },
      { title: 'Work out colours and fit', text: 'What goes together, what to tuck, cuff, or layer, and how things should fit.', example: 'Can I wear navy with black?', reply: 'yes, and it looks great. just make sure the navy is clearly navy, or it looks like you got dressed in the dark' },
      { title: 'Find your style', text: 'Talk through what you like, what you keep reaching for, and where you want to go next.', example: 'Help me figure out my style', reply: 'let’s do it. what’s one outfit you always feel good in, and what do you like about it?' },
      { title: 'Pack for a trip', text: 'Plan what to bring and how to wear it more than once.', example: 'Help me pack for 4 days in a carry-on', reply: 'two bottoms, four tops, one layer, and two pairs of shoes. stick to colours that all go together and wear the bulkiest things on the plane. where are you headed?' },
    ],
  },
  {
    id: 'mornings',
    category: 'Make it yours',
    title: 'Set up morning texts',
    intro: 'A text to start the day, usually with two outfits from your closet.',
    features: [
      { title: 'Pick your time', text: 'Choose any hour or half hour, in your own timezone.', example: 'Text me outfits at 7:30 every morning', reply: 'done, you’ll hear from me at 7:30 every morning' },
      { title: 'Turn them on or off', text: 'Change your mind whenever you like. Oro skips the morning if you’ve already texted that day, and pauses after two go unanswered until you text again.', example: 'Turn off my morning messages', reply: 'i’ve turned off your morning messages' },
    ],
  },
  {
    id: 'memory',
    category: 'Make it yours',
    title: 'Tell Oro what you like',
    intro: 'Tell Oro something once and it carries into future advice. You can change or clear it by text.',
    features: [
      { title: 'Your taste', text: 'What you love, what you avoid, and what your week looks like.', example: 'I never wear skinny jeans', reply: 'noted, no skinny jeans' },
      { title: 'Your sizes and budget', text: 'Top, bottom, and shoe sizes, whether you shop menswear, womenswear, or both, and what you usually spend on one piece.', example: 'I’m a medium and I wear size 10 shoes', reply: 'got it, medium on top and a 10 in shoes' },
      { title: 'Your city', text: 'Used for the weather. The city is enough, no address needed.', example: 'I moved to Montreal', reply: 'noted, i’ll go by montreal weather from now on' },
    ],
  },
  {
    id: 'account',
    category: 'Account & support',
    title: 'Billing and text settings',
    intro: 'You can handle these right in the same conversation.',
    features: [
      { title: 'Manage your subscription', text: 'Get a link to see your price, update your payment method, or cancel.', example: 'I want to cancel my subscription', reply: 'you can manage billing or cancel here', sends: 'your billing link' },
      { title: 'Report a problem', text: 'Tell Oro when something goes wrong and it will let the team know.', example: 'My last outfit never showed up', reply: 'ugh, sorry about that. i’ve let the team know. want me to send it again?' },
      { title: 'Stop all texts', text: 'Reply STOP to stop every message and START to come back. STOP doesn’t cancel a paid subscription, so cancel that separately.', example: 'STOP', reply: 'you’re unsubscribed - no more texts from oro. reply START to resubscribe.' },
    ],
  },
  { id: 'limits', category: 'Account & support', title: 'What Oro can’t do', intro: 'These requests are outside what Oro can do.' },
]

export const HELP_LIMITS = [
  'Search the web, make bookings, or help with things that aren’t about clothes or style.',
  'Buy things for you. Oro sends the link and you check out with the store.',
  'Rename or delete a piece in the chat. Use your closet page for that.',
  'Schedule a one-off reminder. Morning messages are the only texts you can schedule.',
]
