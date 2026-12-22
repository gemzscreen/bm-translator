/* BM Translator - version and changelog.
   VERSION (file) is the single source of truth; keep APP.version, the first CHANGELOG entry,
   the version button in index.html and sw.js in step with:  node scripts/version.mjs bump x.y.z
   then add the new entry at the top of CHANGELOG, run  node scripts/version.mjs changelog  and  check. */
var APP = { name: 'BM Translator', version: '1.5.0', brand: 'DarkwizLab.com', brandUrl: 'https://darkwizlab.com' };
var CHANGELOG = [
  { v:'1.5.0', date:'22 Dec 2026', items:[
    'Opens at once. Before, the app waited for the internet every time it was opened, even when it was already saved on the phone.',
    'Faster typing, searching and tab changes. Buttons now react when you press them.',
    'Cleaner design: a blue bar at the top with the text box in it, white sheets that keep related things together, and fewer outlines.',
    'On a laptop the menu is at the side, and the text and its meaning are next to each other.',
    'Letters and long messages: the free online translation now comes first, above the word-by-word part.',
    'AI translation is taken out for now because it is a paid service. Everything in the app is free to use.'
  ] },
  { v:'1.4.0', date:'22 Dec 2026', items:[
    'Sign in (optional) with your QS CRM email and password: Phrases, Team words. The rest of the app works as before without signing in.',
    'Team words: one shared list. A word that anyone adds is used by the translator on every signed-in phone, also without data. Words from My words can be added with one tap.',
    'AI translation of whole sentences, letters and notices. It keeps the layout, says in short what the letter is about and what you need to do, and explains formal words.',
    'The AI is used only when you tap Translate with AI, with a daily limit. Do not send confidential prices or personal details.',
    'For a letter, the full translation now comes before the word-by-word part. The free online translation stays below it.'
  ] },
  { v:'1.3.0', date:'22 Dec 2026', items:[
    'New look: white, black and sign yellow, with larger text and buttons that are easier to read in sunlight. A dark version follows your phone\'s setting.',
    'Four tabs: Translate, Signs, Practice and Phrases. Camera, Speak and Signs are large buttons on the first screen. Settings is the gear at the top. My words is under Phrases.',
    'Sign gallery: 92 road, site and building signs as drawings. Tap one for the meaning, what to do, where you see it and the words inside it. Works offline.',
    'Practice: five words a day from signs, site and office. Words you looked up come first, missed words come back the next day, and known words come back less and less often.',
    'Show to someone: Malay text full screen in large letters with a Play button.',
    'Jawi reading help: the 37 letters with their shapes, and 54 common words on Brunei signboards, searchable in Jawi, Malay or English.',
    'A word now opens on a sign plate, with its meaning, where you see it, an example and drawings of the signs that use it.',
    'Phrase groups are tiles, so all 42 groups can be seen without scrolling sideways.',
    'The phone\'s Back button closes pages inside the app.',
    'New app icon in the same style.'
  ]},
  { v:'1.2.0', date:'22 Dec 2026', items:[
    'Road signs and public notices: Awas, Perlahan, Beri laluan, Kurangkan laju, Lencongan, Dilarang meletak kenderaan and about 300 more, with a note on where you see them.',
    'Built-in Brunei list grown from 929 to about 3,500 words and phrases: food, body and health, home, places, animals, weather, feelings, religion and royal terms, Brunei Malay, more site, tender and letter wording.',
    'New general Malay-English dictionary behind it (about 12,000 Malay and 17,500 English words), offline. These results are tagged "General dictionary".',
    'The app works out by itself if you typed Malay or English. Before, a Malay word such as "awas" showed as not found when the app was set to English to Malay.',
    'One word now opens a full card: all meanings, where you see it, an example you can listen to, and signs that use the word.',
    'Did you mean: a misspelt word offers the nearest known words.',
    'Search in Phrases also looks in the general dictionary.',
    'Fixed wrong meanings from word roots, for example pekerjaan (was "worker", now "job"), berikan (was "fish", now "give"), seluar and setelah.',
    'Fixed: amounts such as 12.50 stay whole; "want to buy" no longer adds "ke"; "this house" gives "rumah ini"; past forms such as went and bought are understood; "light" gives "lampu".'
  ]},
  { v:'1.1.0', date:'12 Nov 2026', items:[
    'Version number and "What\'s new" list: tap the version in the header. Every update now has a number, a changelog and a GitHub release (same system as QS CRM).',
    'Scanner: drag a box around the text to read only that part; the whole photo is still read first automatically.',
    'Scanner ignores the random marks it "sees" in logos, objects and textured backgrounds, and shows "No readable text found" with tips instead of nonsense. You can still look at what was ignored.',
    'Scanner reads small text better: a boxed area is enlarged before reading.',
    'Settings: Save button for the MyMemory email, with a confirmation of what is saved, and a Remove button.',
    'Security: the app may only load its own files and talk to the translation service (content security policy), will not run inside another website, sends no referrer when opening links, and checks and size-limits imported files.',
    'App updates always download fresh files.',
    'Powered by DarkwizLab.com.'
  ]},
  { v:'1.0.0', date:'12 Nov 2026', items:[
    'First release: offline Malay / Brunei Malay to English translator with phrasebook match, word-by-word meaning and root-word analysis (about 930 built-in entries).',
    'Photo scanner (Malay and English) that works offline after a one-time download.',
    'Voice input (online), read-aloud, phrasebook with favourites, My words with backup and import, online full-sentence translation (MyMemory) and Google Translate link.',
    'Installable on Android and iPhone; works without data.'
  ]}
];
