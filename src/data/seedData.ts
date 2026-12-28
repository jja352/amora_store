import type {Book, DealBundle, GiftItem, Order, WriterSubmission} from '../types';

export const HERO_IMAGE = '/src/assets/images/hero_editorial_bookstore_1798107758943.jpg';
export const BOOK_COVER_POETRY = '/src/assets/images/book_cover_poetry_1798107760276.jpg';
export const BOOK_COVER_CLASSIC = '/src/assets/images/book_cover_classic_1798107757776.jpg';
export const BOOK_COVER_SCIENCE = '/src/assets/images/book_cover_science_1798107757872.jpg';
export const GIFT_BOX_IMAGE = '/src/assets/images/gift_literary_box_1798107760065.jpg';
export const GIFT_ACCESSORIES_IMAGE = '/src/assets/images/gift_reading_accessories_1798107758889.jpg';

export const AVAILABLE_LANGUAGES = [
  'English',
  'Urdu',
  'Arabic',
  'Persian',
  'Spanish',
  'French',
  'German',
  'Japanese',
  'Russian',
  'Hindi',
  'Turkish',
  'Mandarin',
  'Bengali',
  'Italian',
  'Portuguese',
  'Czech',
];

export const AVAILABLE_GENRES = [
  'Urdu Novels',
  'Pakistani Literature',
  'English Classics',
  'Russian Literature',
  'French Literature',
  'Japanese Literature',
  'Romance',
  'Mystery and Thriller',
  'Horror',
  'Psychological Fiction',
  'Philosophical Fiction',
  'Fantasy',
  'Science Fiction',
  'Historical Fiction',
  'Poetry',
  'Philosophy',
  'Psychology',
  'Self-Development',
  'Biography and Autobiography',
  'Islamic Literature',
  'Short Stories',
  'Young Adult Fiction',
  "Children's Literature",
  'Academic and Educational Books',
  'Fiction',
  'Classics',
  'Science',
  'History',
  'Children',
  'Self-Help',
  'Business',
  'Spiritual',
];

export const SHIPPING_OPTIONS = [
  {
    id: 'standard' as const,
    label: 'Standard Global',
    eta: '7–12 business days',
    costUsd: 6,
    freeThreshold: 60,
  },
  {
    id: 'express' as const,
    label: 'Express Courier',
    eta: '3–5 business days',
    costUsd: 16,
  },
  {
    id: 'gift_wrapped' as const,
    label: 'Gift-Wrapped Global',
    eta: '5–8 business days, linen wrap & card',
    costUsd: 12,
  },
];

export const SEED_BOOKS: Book[] = [
  {
    id: 'bk-lantern-verse',
    title: 'Letters Under the Olive Tree',
    author: 'Nadia Al-Mansoor',
    language: 'English',
    genre: 'Poetry',
    description:
      'Intimate meditations on memory, coastal mornings, and the quiet resilience of ordinary homes. Includes bilingual notes and original reading commentary.',
    priceUsd: 22,
    dealPriceUsd: 17,
    hasFreeDownload: true,
    hasAudiobook: true,
    audioDuration: '2h 18m',
    coverImage: BOOK_COVER_POETRY,
    coverTone: '#E8E6DC',
    coverInk: '#1F3A31',
    coverAccent: '#9A6B2F',
    stock: 34,
    pages: 168,
    year: 2025,
    format: 'Clothbound Hardcover',
    featured: true,
    chapters: [
      {
        title: 'Chapter 1: Morning Over the Courtyard',
        content:
          'Before the street awakens, the limestone wall holds the cool memory of night. A single sparrow tests the rim of the brass basin, while the kettle murmurs in the kitchen doorway.\n\nWe keep our histories in small folds: a folded train ticket inside an atlas, a recipe stained with cardamom, a letter written in pencil because the pen had finally run dry.\n\nHold a page gently to the light. Every fiber remembers the tree it once was, and every sentence waits patiently for the reader who needs it on a rainy Tuesday.',
      },
      {
        title: 'Chapter 2: The Geography of Silence',
        content:
          'There are languages spoken without verbs—the way a grandmother slides an extra cup of tea across the table, the sound of shutters closing before dusk, the pause inside a long train tunnel when strangers briefly share the dark.\n\nWhen you return to a book you began months ago, the crease between the pages remembers your thumb. You are not quite the same person who paused there, yet the margin welcomes you home.',
      },
      {
        title: 'Chapter 3: Lanterns for Travellers',
        content:
          'May your bag carry one poem lighter than bread and one story heavy enough to anchor you when the wind turns cold.\n\nRead aloud in small rooms. Pass books across borders without apology. A good sentence never asks where you were born; it asks only whether you have time to listen.',
      },
    ],
  },
  {
    id: 'bk-emerald-archive',
    title: 'The Salt Merchant’s Chronicle',
    author: 'Tariq Mahmood',
    language: 'English',
    genre: 'Classics',
    description:
      'A sweeping historical novel following caravan booksellers who carried astronomy manuscripts and poetry folios between Lahore, Samarkand, and Cairo.',
    priceUsd: 28,
    dealPriceUsd: 21,
    hasFreeDownload: true,
    hasAudiobook: true,
    audioDuration: '6h 42m',
    coverImage: BOOK_COVER_CLASSIC,
    coverTone: '#1F4A3E',
    coverInk: '#FAF8F4',
    coverAccent: '#C59A5A',
    stock: 19,
    pages: 342,
    year: 2024,
    format: 'Smyth-Sewn Hardcover',
    featured: true,
    chapters: [
      {
        title: 'Chapter 1: The Cedar Chest of Manuscripts',
        content:
          'When Yusuf inherited his father’s ledger, he expected debts in silver and sacks of rock salt. Instead, wrapped beneath oiled linen lay fourteen bound folios inked in iron gall and lapis.\n\nOne page mapped the summer constellations above the Indus plain. Another held a margin dispute between two scholars arguing over whether poetry was invented to remember grief or to outlive it.\n\nBefore dawn, Yusuf ordered the saddles tightened. A caravan carrying only spice feeds a week; a caravan carrying books redraws a map for a century.',
      },
      {
        title: 'Chapter 2: Crossing the High Pass',
        content:
          'Wind carved straight down from the glaciers, snapping the canvas straps on the pack mules. Inside the lantern tent, the scribe warmed his fingers beside a tin brazier and refused to shut his notebook.\n\n"A road disappears after the snowmelt," he told Yusuf. "Ink refuses to forget where the bridge once stood."',
      },
      {
        title: 'Chapter 3: The Courtyard of Four Tongues',
        content:
          'At dusk the caravanserai filled with Persian merchants, Arab physicians, Hindi astronomers, and travelers speaking half-forgotten mountain dialects. Over flat bread and dried figs they traded translations—one star chart for three ballads, a medical treatise for a fable meant to soothe sleepless children.',
      },
    ],
  },
  {
    id: 'bk-orbital-atlas',
    title: 'Maps of Invisible Light',
    author: 'Dr. Helena Lindqvist',
    language: 'English',
    genre: 'Science',
    description:
      'An accessible, richly written exploration of optics, celestial navigation, and how humanity learned to measure waves our eyes can never see.',
    priceUsd: 26,
    hasFreeDownload: true,
    hasAudiobook: true,
    audioDuration: '4h 15m',
    coverImage: BOOK_COVER_SCIENCE,
    coverTone: '#314154',
    coverInk: '#F5F3EE',
    coverAccent: '#D1B380',
    stock: 27,
    pages: 296,
    year: 2026,
    format: 'Matte Hardcover',
    featured: true,
    chapters: [
      {
        title: 'Chapter 1: Prisms and Patient Glass',
        content:
          'Human eyes perceive less than a tiny ribbon of the electromagnetic ocean surrounding us every second. Yet by grinding clear glass and patiently tracking shadows across stone observatories, early thinkers expanded our vision ten thousandfold.\n\nEvery instrument of astronomy began as an act of humility: admitting that what we see directly is only the opening chapter.',
      },
      {
        title: 'Chapter 2: Reading the Chemistry of Distant Suns',
        content:
          'Split the light of a star through a narrow slit and faint dark hairlines emerge. Those quiet gaps behave like postal stamps from across the galaxy, announcing the presence of sodium, iron, and hydrogen millions of light-years away.',
      },
      {
        title: 'Chapter 3: Navigating by Quiet Signals',
        content:
          'Today radio telescopes listen in desert bowls beneath moonless skies, stitching together faint murmurs born before our planet had oceans. Curiosity remains our most reliable compass.',
      },
    ],
  },
  {
    id: 'bk-urdu-ghazals',
    title: 'Khwab Aur Khushboo (خواب اور خوشبو)',
    author: 'Sana Farooqui',
    language: 'Urdu',
    genre: 'Poetry',
    description:
      'A celebrated modern Urdu poetry collection with parallel English transliteration, exploring longing, monsoon evenings, and quiet hope.',
    priceUsd: 18,
    dealPriceUsd: 14,
    hasFreeDownload: true,
    hasAudiobook: true,
    audioDuration: '1h 52m',
    coverTone: '#5C3A2E',
    coverInk: '#FAF8F4',
    coverAccent: '#DFBE8C',
    stock: 41,
    pages: 144,
    year: 2025,
    format: 'French-Flap Paperback',
    featured: true,
    chapters: [
      {
        title: 'Part 1: Barish Ki Pehli Dastak',
        content:
          'Kaghaz ki kashti, kachi deewar aur chai ki khushboo — kuch yaadein waqt ke sath dhundli nahi hotin, balki aur gehri ho jati hain.\n\n(Paper boats, rain-damp courtyard walls, and the fragrance of warm tea — some memories never fade with time; they simply settle deeper into the heart.)',
      },
      {
        title: 'Part 2: Sheher-e-Khamoshan',
        content:
          'Har chiragh apni roshni ka waada le kar jalta hai. Raat chahe kitni hi taweel kyun na ho, subah ki pehli kiran darwaze par dastak zaroor deti hai.\n\n(Every lamp burns holding a promise of warmth. However long the night stretches, morning still remembers the latch on the door.)',
      },
    ],
  },
  {
    id: 'bk-arabic-philosophy',
    title: 'Reflections on Wonder (تأملات في الدهشة)',
    author: 'Karim Haddad',
    language: 'Arabic',
    genre: 'Philosophy',
    description:
      'Essays bridging classical Andalusian philosophy with contemporary questions on attention, solitude, and ethical craftsmanship.',
    priceUsd: 24,
    hasFreeDownload: true,
    hasAudiobook: true,
    audioDuration: '3h 30m',
    coverTone: '#2B3A42',
    coverInk: '#F5F2EB',
    coverAccent: '#C59A5A',
    stock: 16,
    pages: 224,
    year: 2024,
    format: 'Sewn Paperback',
    featured: false,
    chapters: [
      {
        title: 'Chapter 1: On Paying Attention',
        content:
          'To read slowly is to refuse the rush of an anxious age. The classical thinkers of Córdoba and Baghdad treated wonder not as a fleeting mood, but as the disciplined beginning of wisdom.',
      },
      {
        title: 'Chapter 2: The Craft of Good Questions',
        content:
          'Answers often close the window; generous questions let the courtyard air circulate. Keep a small notebook for the questions you cannot resolve today.',
      },
    ],
  },
  {
    id: 'bk-spanish-fiction',
    title: 'La Casa de las Estaciones',
    author: 'Mateo Valdés',
    language: 'Spanish',
    genre: 'Fiction',
    description:
      'A luminous coastal novel spanning four summers in a wooden lighthouse keeper’s house filled with unfinished letters.',
    priceUsd: 21,
    hasFreeDownload: true,
    hasAudiobook: true,
    audioDuration: '5h 10m',
    coverTone: '#3B5249',
    coverInk: '#FAF8F4',
    coverAccent: '#E0C08E',
    stock: 22,
    pages: 280,
    year: 2025,
    format: 'Trade Paperback',
    featured: false,
    chapters: [
      {
        title: 'Capítulo 1: El viento del sur',
        content:
          'Cada julio, la madera del muelle recuperaba el olor salado de los veranos anteriores. Clara abrió la ventana más alta y encontró tres sobres sin sello sobre el alféizar.\n\n(Every July the timber of the pier regained the salted scent of earlier summers. Clara opened the highest window and found three unstamped envelopes resting on the sill.)',
      },
      {
        title: 'Capítulo 2: El reloj detenido',
        content:
          'En la cocina el reloj marcaba siempre las seis y cuarto, la hora exacta en que regresaban los barcos pesqueros antes de la tormenta de octubre.',
      },
    ],
  },
  {
    id: 'bk-french-history',
    title: 'Les Carnets de Lyon',
    author: 'Camille Laurent',
    language: 'French',
    genre: 'History',
    description:
      'A vivid social history of silk weavers, independent printers, and neighborhood reading clubs in nineteenth-century Lyon.',
    priceUsd: 25,
    dealPriceUsd: 19,
    hasFreeDownload: true,
    hasAudiobook: false,
    coverTone: '#4A433D',
    coverInk: '#FAF8F4',
    coverAccent: '#D4B483',
    stock: 13,
    pages: 312,
    year: 2023,
    format: 'Linen Paperback',
    featured: false,
    chapters: [
      {
        title: 'Chapitre 1: L’atelier de la colline',
        content:
          'Sur les pentes de la Croix-Rousse, le bruit régulier des métiers à tisser se mêlait aux lectures à voix haute qui raccourcissaient les soirées d’hiver.\n\n(On the slopes of Croix-Rousse, the steady cadence of the looms blended with books read aloud to shorten the winter evenings.)',
      },
    ],
  },
  {
    id: 'bk-japanese-essays',
    title: 'Quiet Tea, Turning Pages',
    author: 'Haruki Sato',
    language: 'Japanese',
    genre: 'Self-Help',
    description:
      'Short contemplative notes on daily rituals, decluttering the mind, seasonal reading habits, and finding unhurried focus.',
    priceUsd: 19,
    hasFreeDownload: true,
    hasAudiobook: true,
    audioDuration: '2h 05m',
    coverTone: '#DDD6CA',
    coverInk: '#1C1917',
    coverAccent: '#1F4A3E',
    stock: 31,
    pages: 156,
    year: 2026,
    format: 'Pocket Hardcover',
    featured: true,
    chapters: [
      {
        title: 'Chapter 1: One Shelf at a Time',
        content:
          'A room breathes easier when every book on the table is genuinely being read. Place your current book beside your teacup so returning to it requires zero effort.',
      },
      {
        title: 'Chapter 2: The Gift of Ten Minutes',
        content:
          'Do not wait for an entire quiet weekend. Ten unhurried pages before sleep will carry you across twenty books in a single year.',
      },
    ],
  },
  {
    id: 'bk-hindi-children',
    title: 'Chandni Ki Kahaniyan',
    author: 'Meera Kulkarni',
    language: 'Hindi',
    genre: 'Children',
    description:
      'Warm bedtime fables about curious foxes, monsoons, and star-gazing children—written for read-aloud evenings across generations.',
    priceUsd: 16,
    dealPriceUsd: 12,
    hasFreeDownload: true,
    hasAudiobook: true,
    audioDuration: '1h 25m',
    coverTone: '#6B4E37',
    coverInk: '#FAF8F4',
    coverAccent: '#F0CE91',
    stock: 48,
    pages: 96,
    year: 2025,
    format: 'Illustrated Board Edition',
    featured: false,
    chapters: [
      {
        title: 'Story 1: The Little Kite of Jaipur',
        content:
          'High above the pink rooftops, a small paper kite wanted to know where the monsoon clouds kept their thunder. The wise crane smiled and said, "Inside every drop that makes the garden laugh."',
      },
    ],
  },
  {
    id: 'bk-persian-mystic',
    title: 'Garden of Reeds (باغ نی)',
    author: 'Farhad Shirazi',
    language: 'Persian',
    genre: 'Spiritual',
    description:
      'Selected reflections and verse drawn from classical Persian storytelling traditions with clear modern annotations.',
    priceUsd: 23,
    hasFreeDownload: true,
    hasAudiobook: true,
    audioDuration: '3h 08m',
    coverTone: '#2E3B36',
    coverInk: '#FAF8F4',
    coverAccent: '#C9A263',
    stock: 20,
    pages: 198,
    year: 2024,
    format: 'Cloth Hardcover',
    featured: false,
    chapters: [
      {
        title: 'Chapter 1: Listening to the Reed',
        content:
          'Every voice carries a memory of the riverbank it left behind. Sit quietly beside the page and listen for what endures beneath the clamor.',
      },
    ],
  },
  {
    id: 'bk-german-business',
    title: 'Craft Before Scale',
    author: 'Jonas Weber',
    language: 'German',
    genre: 'Business',
    description:
      'A grounded handbook for independent makers, bookshop founders, and small teams building durable businesses with care.',
    priceUsd: 27,
    hasFreeDownload: true,
    hasAudiobook: true,
    audioDuration: '4h 40m',
    coverTone: '#383C42',
    coverInk: '#FAF8F4',
    coverAccent: '#C59A5A',
    stock: 24,
    pages: 264,
    year: 2026,
    format: 'Flexibound Edition',
    featured: false,
    chapters: [
      {
        title: 'Chapter 1: Small Foundations Last',
        content:
          'Growth without trust is merely louder noise. Build one reader’s habit, answer one order carefully, and let reputation travel farther than advertising.',
      },
    ],
  },
  {
    id: 'bk-turkish-fiction',
    title: 'Ferry Across the Bosphorus',
    author: 'Elif Demir',
    language: 'Turkish',
    genre: 'Fiction',
    description:
      'A warm contemporary story about two bookbinders on opposite shores of Istanbul exchanging annotated novels by morning ferry.',
    priceUsd: 20,
    hasFreeDownload: true,
    hasAudiobook: false,
    coverTone: '#4E5D63',
    coverInk: '#FAF8F4',
    coverAccent: '#DFC191',
    stock: 29,
    pages: 238,
    year: 2025,
    format: 'Paperback',
    featured: true,
    chapters: [
      {
        title: 'Chapter 1: The Seven-Thirty Crossing',
        content:
          'Seagulls traced lazy loops behind the steamer while passengers balanced tulip glasses of tea against the rail. Tucked inside a faded green paperback was a single pencil note: "Read page forty-two when you reach Kadıköy."',
      },
    ],
  },
];

export const SEED_GIFTS: GiftItem[] = [
  {
    id: 'gift-evening-reader-box',
    name: 'The Evening Reader Gift Box',
    category: 'Gift Box',
    description:
      'Two clothbound editions paired with a brushed brass bookmark, speckled ceramic mug, amber fig candle, and handwritten linen card.',
    priceUsd: 68,
    dealPriceUsd: 56,
    stock: 18,
    image: GIFT_BOX_IMAGE,
    accentTone: '#E8E3DA',
    badgeText: 'Bestseller',
  },
  {
    id: 'gift-heirloom-writing-set',
    name: 'Heirloom Reader & Writer Set',
    category: 'Journal',
    description:
      'Hand-stitched cognac leather journal, solid brass page holder, walnut fountain pen, matte reading clip, and stone pillar candle.',
    priceUsd: 54,
    dealPriceUsd: 46,
    stock: 22,
    image: GIFT_ACCESSORIES_IMAGE,
    accentTone: '#E6E0D6',
    badgeText: 'Limited Run',
  },
  {
    id: 'gift-brass-bookmark',
    name: 'Engraved Botanical Brass Bookmark',
    category: 'Bookmark',
    description:
      'Solid satin-finished brass bookmark with braided cotton tassel, housed in a debossed kraft keepsake sleeve.',
    priceUsd: 16,
    stock: 64,
    accentTone: '#ECE6DA',
  },
  {
    id: 'gift-library-candle',
    name: 'Cedarwood & Old Paper Candle',
    category: 'Candle',
    description:
      'Small-batch soy wax candle poured into reusable amber glass with notes of cedarwood, smoked tea, and warm parchment.',
    priceUsd: 24,
    dealPriceUsd: 20,
    stock: 35,
    accentTone: '#E4DED4',
  },
  {
    id: 'gift-poetry-bundle-box',
    name: 'World Poetry Keepsake Folio',
    category: 'Gift Box',
    description:
      'Gift-wrapped duo of contemporary multilingual poetry with a folded dedication card and cotton ribbon.',
    priceUsd: 44,
    stock: 15,
    accentTone: '#E1E5DF',
  },
  {
    id: 'gift-brass-page-clip',
    name: 'Weighted Brass Page Anchor',
    category: 'Reading Tool',
    description:
      'Minimalist arched brass weight that keeps thick hardcovers open flat while you take notes or sip tea.',
    priceUsd: 22,
    stock: 28,
    accentTone: '#EAE4DA',
  },
];

export const SEED_BUNDLES: DealBundle[] = [
  {
    id: 'bundle-world-voices',
    title: 'Global Voices Trio',
    tagline: 'Save Rs. 5,282 on three flagship editions spanning Poetry, Classics, and Science.',
    bookIds: ['bk-lantern-verse', 'bk-emerald-archive', 'bk-orbital-atlas'],
    regularPriceUsd: 76,
    bundlePriceUsd: 57,
    active: true,
  },
  {
    id: 'bundle-midnight-poetry',
    title: 'Bilingual Poetry Pairing',
    tagline: 'Two intimate verse collections in English and Urdu with free audio access.',
    bookIds: ['bk-lantern-verse', 'bk-urdu-ghazals'],
    regularPriceUsd: 40,
    bundlePriceUsd: 29,
    active: true,
  },
  {
    id: 'bundle-curious-reader',
    title: 'Calm Focus & Craft Duo',
    tagline: 'Pair Japanese quiet-living essays with grounded German studio craftsmanship.',
    bookIds: ['bk-japanese-essays', 'bk-german-business'],
    regularPriceUsd: 46,
    bundlePriceUsd: 35,
    active: true,
  },
];

export const SEED_ORDERS: Order[] = [
  {
    id: 'ord-1001',
    orderNumber: 'WL-1041',
    customerName: 'Amina Siddiqui',
    email: 'amina.reader@example.com',
    phone: '+44 7700 900142',
    address: '14 Elmwood Terrace, Manchester',
    country: 'United Kingdom',
    shippingMethod: 'gift_wrapped',
    shippingCostUsd: 12,
    giftNote: 'For your birthday — may every chapter feel like home.',
    paymentMethod: 'Card on File',
    items: [
      {
        id: 'ci-seed-1',
        type: 'gift',
        refId: 'gift-evening-reader-box',
        title: 'The Evening Reader Gift Box',
        subtitle: 'Gift Box',
        unitPriceUsd: 56,
        quantity: 1,
      },
    ],
    subtotalUsd: 56,
    totalUsd: 68,
    status: 'Processing',
    createdAt: '2026-12-20T14:22:00Z',
  },
  {
    id: 'ord-1002',
    orderNumber: 'WL-1042',
    customerName: 'Daniel Morales',
    email: 'daniel.m@example.com',
    phone: '+1 415 555 0198',
    address: '218 Valencia St, San Francisco, CA',
    country: 'United States',
    shippingMethod: 'standard',
    shippingCostUsd: 0,
    giftNote: '',
    paymentMethod: 'PayPal Express',
    items: [
      {
        id: 'ci-seed-2',
        type: 'bundle',
        refId: 'bundle-world-voices',
        title: 'Global Voices Trio',
        subtitle: '3-Book Deal Bundle',
        unitPriceUsd: 57,
        quantity: 1,
      },
      {
        id: 'ci-seed-3',
        type: 'book',
        refId: 'bk-urdu-ghazals',
        title: 'Khwab Aur Khushboo (خواب اور خوشبو)',
        subtitle: 'Urdu · Poetry',
        unitPriceUsd: 14,
        quantity: 1,
      },
    ],
    subtotalUsd: 71,
    totalUsd: 71,
    status: 'Out for Delivery',
    createdAt: '2026-12-22T09:15:00Z',
  },
];

export const SEED_SUBMISSIONS: WriterSubmission[] = [
  {
    id: 'sub-1',
    title: 'Small Lanterns on Paper Water',
    penName: 'Zara N.',
    email: 'zara.writes@example.com',
    language: 'English',
    form: 'Poem',
    content:
      'We fold our evenings into quiet squares,\nand write the names of cities we miss\nalong the white border of borrowed pages.\n\nNo lamp needs to outshine the harbor;\nit only has to keep one reader warm.',
    allowFreeDownload: true,
    status: 'approved',
    submittedAt: '2026-12-18T11:30:00Z',
  },
  {
    id: 'sub-2',
    title: 'The Secondhand Bookshop at Noon',
    penName: 'Omar Raza',
    email: 'omar.raza@example.com',
    language: 'English',
    form: 'Flash Fiction',
    content:
      'Every Tuesday the clockmaker traded one repaired pocket watch for whichever novel had lost its dust jacket. Inside one he found a dried jasmine leaf pressed between chapters six and seven, still faintly scented after thirty summers.',
    allowFreeDownload: true,
    status: 'pending',
    submittedAt: '2026-12-23T16:40:00Z',
  },
];
