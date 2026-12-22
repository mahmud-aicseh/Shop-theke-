import {
  CategoryItem,
  ContentPost,
  Coupon,
  GeneralSettings,
  Product,
  StoreDesign,
} from '../types';

export const HERO_IMAGE =
  '/src/assets/images/hero_curated_collection_1797423905032.jpg';

export const DEFAULT_STORE_DESIGN: StoreDesign = {
  brandName: 'Shop Theke',
  announcementText:
    'Complimentary express shipping over $150 · Code KURA10 for 10% off',
  showAnnouncement: true,
  heroKicker: 'Five Disciplines · Autumn–Winter Edition',
  heroHeadline: 'Quiet objects crafted for daily ritual.',
  heroSubtitle:
    'A multi-niche storefront uniting stoneware, precision acoustics, botanical skincare, waxed carry, and mechanical timekeeping under one calm roof.',
  heroImageUrl: HERO_IMAGE,
  themePreset: 'chalk',
  accentColor: '#2C4A3E',
  headingFont: 'editorial',
  gridColumns: 3,
  cardRadius: 'sharp',
  philosophyHeadline: 'One standard across every category.',
  philosophyBody:
    'Whether selecting a pour-over vessel or a titanium timepiece, we partner directly with independent workshops that prioritize repairability and honest raw materials.',
};

export const DEFAULT_GENERAL_SETTINGS: GeneralSettings = {
  tagline: 'Independent multi-niche goods curated for unhurried daily use.',
  supportEmail: 'studio@kuragoods.com',
  currencySymbol: '$',
  freeShippingThreshold: 150,
  standardShippingFee: 14,
  enableCod: true,
  maintenanceMode: false,
  maintenanceMessage:
    'Our studio catalog is undergoing scheduled curation. Please check back shortly.',
};

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  {
    id: 'home',
    label: 'Home & Living',
    summary: 'Architectural ceramics, lighting, and tactile kitchen vessels.',
    sortOrder: 1,
  },
  {
    id: 'audio',
    label: 'Audio & Tech',
    summary: 'Precision-milled acoustic instruments and desktop peripherals.',
    sortOrder: 2,
  },
  {
    id: 'skincare',
    label: 'Skincare & Scent',
    summary: 'Cold-pressed botanical formulations in UV-shielded glass.',
    sortOrder: 3,
  },
  {
    id: 'carry',
    label: 'Apparel & Carry',
    summary: 'Heavyweight natural textiles and weatherproof travel goods.',
    sortOrder: 4,
  },
  {
    id: 'objects',
    label: 'Watches & Objects',
    summary: 'Field horology and solid-metal writing instruments.',
    sortOrder: 5,
  },
];

export const NICHES: {id: string; label: string; summary: string}[] = [
  {
    id: 'all',
    label: 'All Niches',
    summary: 'Complete cross-disciplinary catalog of everyday utility.',
  },
  ...DEFAULT_CATEGORIES.map((c) => ({
    id: c.id,
    label: c.label,
    summary: c.summary,
  })),
];

export const DEFAULT_POSTS: ContentPost[] = [
  {
    id: 'about-us',
    title: 'About us',
    slug: 'about-us',
    kind: 'page',
    status: 'published',
    excerpt:
      'Discover Shop Theke — curated everyday essentials built for reliability, honest value, and smooth delivery.',
    body: 'Welcome to Shop Theke. We curate dependable products across everyday home, lifestyle, audio, skincare, carry, and utility categories under one clean roof.\n\nOur goal is straightforward: honest descriptions, careful quality checks before dispatch, transparent pricing, and responsive customer support from checkout to doorstep delivery.',
    authorEmail: 'mahmud.encode@gmail.com',
  },
  {
    id: 'contact-us',
    title: 'Contact us',
    slug: 'contact-us',
    kind: 'page',
    status: 'published',
    excerpt:
      'Reach our customer care team for order updates, product questions, or wholesale inquiries.',
    body: 'Need help with an order, sizing, or delivery timing? Our support team is happy to assist.\n\nEmail: Use the support email shown in the footer\nHours: Saturday – Thursday, 10:00 AM – 8:00 PM\n\nFor the fastest response, please include your Order ID in your message.',
    authorEmail: 'mahmud.encode@gmail.com',
  },
  {
    id: 'company-information',
    title: 'Company Information',
    slug: 'company-information',
    kind: 'page',
    status: 'published',
    excerpt:
      'Official business overview, sourcing standards, and store fulfillment details.',
    body: 'Shop Theke operates as a direct-to-customer online retail store focused on curated multi-niche goods.\n\nEvery order is inspected, packed securely, and dispatched with tracked nationwide courier partners. You can update our official business address, registration numbers, and hotline directly from Pages & Posts in the Admin Panel.',
    authorEmail: 'mahmud.encode@gmail.com',
  },
  {
    id: 'ghorer-bazar-stories',
    title: 'Ghorer Bazar Stories',
    slug: 'ghorer-bazar-stories',
    kind: 'post',
    status: 'published',
    excerpt:
      'Behind-the-scenes sourcing notes, community stories, and everyday product guides.',
    body: 'Explore stories from our sourcing trips, trusted partner workshops, and customer favorites.\n\nPublish new articles, buying guides, and brand updates anytime inside the Admin Panel under Pages & Posts.',
    authorEmail: 'mahmud.encode@gmail.com',
  },
  {
    id: 'terms-conditions',
    title: 'Terms & Conditions',
    slug: 'terms-conditions',
    kind: 'page',
    status: 'published',
    excerpt:
      'Storefront ordering, shipping timelines, return eligibility, and customer responsibilities.',
    body: 'By placing an order on Shop Theke, you agree to provide accurate delivery and contact details so our courier partners can complete shipment without delay.\n\nOrders are confirmed upon verification. Prices, availability, and promotional codes may change prior to checkout completion. Eligible unopened or defective items may be exchanged or returned within 7 days of delivery upon contacting support.',
    authorEmail: 'mahmud.encode@gmail.com',
  },
  {
    id: 'privacy-policy',
    title: 'Privacy Policy',
    slug: 'privacy-policy',
    kind: 'page',
    status: 'published',
    excerpt:
      'How customer contact details, order records, and browser preferences are collected and protected.',
    body: 'We collect only the information required to process and deliver your orders—such as your name, email address, phone number, and shipping address.\n\nWe do not sell your personal information to third parties. Local browser storage is used to keep your shopping bag and saved items intact between visits.',
    authorEmail: 'mahmud.encode@gmail.com',
  },
  {
    id: 'careers',
    title: 'Careers',
    slug: 'careers',
    kind: 'page',
    status: 'published',
    excerpt:
      'Join a growing e-commerce team across operations, marketing, fulfillment, and customer care.',
    body: 'We are always glad to hear from thoughtful people interested in e-commerce operations, product photography, digital marketing, logistics, and customer support.\n\nSend a short introduction and your experience to our support email with the subject line "Careers — [Role]".',
    authorEmail: 'mahmud.encode@gmail.com',
  },
];

export const CONSUMER_POLICY_POSTS: ContentPost[] = [
  {
    id: 'happy-return',
    title: 'Happy Return',
    slug: 'happy-return',
    kind: 'page',
    status: 'published',
    excerpt:
      'Hassle-free returns for damaged, defective, or incorrect items upon delivery.',
    body: 'We stand behind every order you place with Shop Theke. If an item arrives damaged, defective, or different from what you ordered, contact our support team within 7 days of delivery with your Order ID and a brief photo.\n\nWe will coordinate a quick pickup or return option so you can shop with confidence.',
    authorEmail: 'mahmud.encode@gmail.com',
  },
  {
    id: 'refund-policy',
    title: 'Refund Policy',
    slug: 'refund-policy',
    kind: 'page',
    status: 'published',
    excerpt:
      'Clear refund timelines and supported payout methods for eligible returns and canceled orders.',
    body: 'Once a returned item is inspected and approved—or a prepaid order is canceled prior to dispatch—refunds are initiated within 3–5 business days.\n\nRefunds are processed back to your original payment method or mobile banking account (bKash / Nagad) as confirmed by our support desk.',
    authorEmail: 'mahmud.encode@gmail.com',
  },
  {
    id: 'exchange-policy',
    title: 'Exchange',
    slug: 'exchange-policy',
    kind: 'page',
    status: 'published',
    excerpt:
      'Simple size, variant, or replacement exchanges on unused items in original packaging.',
    body: 'Need a different finish, variant, or replacement? Unused items in their original packaging are eligible for exchange within 7 days of delivery.\n\nReach out to customer support with your Order ID and desired replacement so we can reserve stock and arrange courier handoff.',
    authorEmail: 'mahmud.encode@gmail.com',
  },
  {
    id: 'cancellation-policy',
    title: 'Cancellation',
    slug: 'cancellation-policy',
    kind: 'page',
    status: 'published',
    excerpt:
      'How to cancel or update your order before courier dispatch.',
    body: 'You may cancel or modify an order free of charge at any time before it has been handed over to our courier partner.\n\nPlease contact support promptly with your Order ID. Once an order is already shipped, our Happy Return and Exchange policies apply upon delivery.',
    authorEmail: 'mahmud.encode@gmail.com',
  },
  {
    id: 'pre-order-policy',
    title: 'Pre-Order',
    slug: 'pre-order-policy',
    kind: 'page',
    status: 'published',
    excerpt:
      'Estimated dispatch windows and reservation details for upcoming restocks and pre-order releases.',
    body: 'Pre-order items allow you to reserve limited-run or restocking products before they arrive in our warehouse.\n\nEstimated dispatch timelines are shared on confirmation. If a supplier delay affects your reservation, we will notify you with the option to wait or receive a full refund.',
    authorEmail: 'mahmud.encode@gmail.com',
  },
  {
    id: 'extra-discount',
    title: 'Extra Discount',
    slug: 'extra-discount',
    kind: 'page',
    status: 'published',
    excerpt:
      'Promo codes, seasonal offers, and bundle savings available at checkout.',
    body: 'Apply active promo codes directly inside your Shopping Bag before checkout to unlock percentage or fixed savings.\n\nFollow our store announcements and social links to catch limited-time offers, free shipping thresholds, and exclusive member discounts.',
    authorEmail: 'mahmud.encode@gmail.com',
  },
];

export const DEFAULT_COUPONS: Coupon[] = [
  {
    id: 'KURA10',
    code: 'KURA10',
    discountType: 'percent',
    amount: 10,
    minOrder: 0,
    active: true,
  },
];

export const PRODUCTS: Product[] = [
  {
    id: 'stoneware-pourover-set',
    name: 'Kyoto Stoneware Pour-Over Set',
    niche: 'home',
    nicheLabel: 'Home & Living',
    material: 'Matte Ceramic',
    price: 118,
    tag: 'Signature',
    stockCount: 14,
    featuredRank: 1,
    image: '/src/assets/images/product_stoneware_carafe_1797423903770.jpg',
    description:
      'Wheel-thrown high-fire stoneware dripper paired with an open-window server carafe. Internal vertical ribs regulate extraction flow for balanced clarity without metallic aftertaste.',
    variants: [
      {id: 'chalk', label: 'Chalk Matte', swatch: '#EAE7E1'},
      {id: 'basalt', label: 'Basalt Slate', swatch: '#3A3A38'},
      {id: 'sand', label: 'Raw Travertine', swatch: '#C9BFA9'},
    ],
    specs: {
      materials: 'High-fired Japanese stoneware, unglazed rim',
      dimensions: '135 × 135 × 215 mm · 600 ml capacity',
      origin: 'Mino, Gifu Prefecture',
      warranty: '2-year studio replacement guarantee',
    },
  },
  {
    id: 'monolith-wireless-speaker',
    name: 'Monolith A1 Wireless Speaker',
    niche: 'audio',
    nicheLabel: 'Audio & Tech',
    material: 'Anodized Aluminum',
    price: 340,
    tag: 'Flagship',
    stockCount: 7,
    featuredRank: 2,
    image: '/src/assets/images/product_anodized_speaker_1797423904394.jpg',
    description:
      'Machined from a single billet of bead-blasted aluminum with a custom 360-degree acoustic waveguide and knurled rotary volume dial. Tuned for transparent vocal presence at low listening levels.',
    variants: [
      {id: 'silver', label: 'Brushed Silver', swatch: '#C7C9CC'},
      {id: 'graphite', label: 'Dark Graphite', swatch: '#43464A'},
    ],
    specs: {
      materials: 'CNC 6061 aluminum, woven wool acoustic grille',
      dimensions: '112 × 112 × 148 mm · 1.24 kg',
      origin: 'Assembled in Copenhagen',
      warranty: '3-year hardware warranty',
    },
  },
  {
    id: 'botanical-barrier-serum',
    name: 'Cold-Pressed Botanical Serum',
    niche: 'skincare',
    nicheLabel: 'Skincare & Scent',
    material: 'Amber Apothecary Glass',
    price: 76,
    stockCount: 22,
    featuredRank: 3,
    image: '/src/assets/images/product_botanical_serum_1797423904133.jpg',
    description:
      'Concentrated barrier-repair oil serum blending sea buckthorn, squalane, and wild chamomile. Formulated without synthetic fragrance or silicones to restore suppleness after dry travel.',
    variants: [
      {id: '30ml', label: '30 ml Dropper', swatch: '#593315'},
      {id: '50ml', label: '50 ml Studio', swatch: '#2E190A'},
    ],
    specs: {
      materials: 'UV-filtering amber glass, medical-grade pipette',
      dimensions: '38 × 38 × 104 mm · 30 ml / 50 ml',
      origin: 'Small-batch pressed in Oregon',
      warranty: '18-month freshness guarantee',
    },
  },
  {
    id: 'waxed-canvas-weekender',
    name: 'No. 04 Waxed Canvas Weekender',
    niche: 'carry',
    nicheLabel: 'Apparel & Carry',
    material: '18oz Waxed Duck',
    price: 265,
    tag: 'Limited Run',
    stockCount: 5,
    featuredRank: 4,
    image: '/src/assets/images/product_canvas_weekender_1797423905595.jpg',
    description:
      'Built for overhead cabin compartments using weatherproof 18oz dry-waxed cotton duck and full-grain vegetable-tanned bridle straps. Solid brass hardware patinates gracefully across decades.',
    variants: [
      {id: 'slate-cognac', label: 'Slate & Cognac', swatch: '#454A4E'},
      {id: 'olive-bark', label: 'Field Olive', swatch: '#4B5340'},
      {id: 'coal-black', label: 'Obsidian', swatch: '#1F1F1E'},
    ],
    specs: {
      materials: '18oz Scottish waxed cotton, bridle leather, solid brass',
      dimensions: '490 × 240 × 310 mm · 36 L volume',
      origin: 'Cut & stitched in Porto',
      warranty: 'Lifetime stitch & rivet repair',
    },
  },
  {
    id: 'titanium-field-watch',
    name: 'Caliber 38 Titanium Field Watch',
    niche: 'objects',
    nicheLabel: 'Watches & Objects',
    material: 'Grade 5 Titanium',
    price: 495,
    tag: 'Numbered Edition',
    stockCount: 4,
    featuredRank: 5,
    image: '/src/assets/images/product_field_watch_1797423905667.jpg',
    description:
      'Featherweight 38mm brushed titanium case housing a regulated automatic movement behind flat sapphire crystal. High-legibility matte chalk dial paired with a single-pass ballistic weave strap.',
    variants: [
      {id: 'chalk-olive', label: 'Chalk / Olive Weave', swatch: '#48523B'},
      {id: 'chalk-slate', label: 'Chalk / Slate Weave', swatch: '#52575C'},
    ],
    specs: {
      materials: 'Grade 5 brushed titanium, AR sapphire, 100m WR',
      dimensions: '38 mm diameter · 9.6 mm thin · 20 mm lug',
      origin: 'Regulated in Biel, Switzerland',
      warranty: '5-year mechanical movement warranty',
    },
  },
  {
    id: 'koto-cantilever-lamp',
    name: 'Koto Cantilever Desk Lamp',
    niche: 'home',
    nicheLabel: 'Home & Living',
    material: 'Brushed Steel & Oak',
    price: 210,
    stockCount: 11,
    featuredRank: 6,
    illustrationId: 'desk-lamp',
    description:
      'Counterbalanced architectural task light featuring a solid turned oak base and friction-hinged aluminum shade. High-CRI 2700K–4000K stepless dimming eliminates flicker during evening reading.',
    variants: [
      {id: 'raw-alu', label: 'Natural Aluminum', swatch: '#D6D6D3'},
      {id: 'matte-ink', label: 'Anodized Ink', swatch: '#222220'},
    ],
    specs: {
      materials: 'Powder-coated aluminum, European white oak, linen cord',
      dimensions: '420 × 140 × 460 mm · CRI 97+ LED',
      origin: 'Designed & built in Aarhus',
      warranty: '3-year electrical warranty',
    },
  },
  {
    id: 'tactile-65-keyboard',
    name: 'Type 65 Tactile Studio Keyboard',
    niche: 'audio',
    nicheLabel: 'Audio & Tech',
    material: 'CNC Aluminum',
    price: 225,
    stockCount: 9,
    featuredRank: 7,
    illustrationId: 'studio-keyboard',
    description:
      'Gasket-mounted 65% wireless mechanical keyboard machined from solid aluminum with silicone acoustic dampening and dye-sublimated PBT keycaps. Pairs effortlessly across three workstations.',
    variants: [
      {id: 'stone-grey', label: 'Warm Stone', swatch: '#DFDDD7'},
      {id: 'charcoal', label: 'Studio Charcoal', swatch: '#2E2F30'},
    ],
    specs: {
      materials: 'CNC aluminum chassis, PBT keycaps, hot-swap PCB',
      dimensions: '316 × 112 × 28 mm · 1.48 kg',
      origin: 'Engineered in Taipei',
      warranty: '2-year electronics warranty',
    },
  },
  {
    id: 'cedar-bergamot-parfum',
    name: 'Hinoki & Bergamot Eau de Parfum',
    niche: 'skincare',
    nicheLabel: 'Skincare & Scent',
    material: 'Flint Glass Flacon',
    price: 145,
    stockCount: 16,
    featuredRank: 8,
    illustrationId: 'parfum-flacon',
    description:
      'A quiet woody-citrus composition opening with Calabrian bergamot and crushed cardamom before settling into dry Japanese hinoki cypress, vetiver root, and mineral ambroxan.',
    variants: [
      {id: '50ml', label: '50 ml Flacon', swatch: '#D8D6CF'},
      {id: '100ml', label: '100 ml Atelier', swatch: '#A3A199'},
    ],
    specs: {
      materials: 'Heavy French flint glass, milled magnetic cap',
      dimensions: '48 × 48 × 118 mm · 22% oil concentration',
      origin: 'Compounded in Grasse',
      warranty: 'Batch-coded for purity',
    },
  },
  {
    id: 'organic-loopback-overshirt',
    name: 'Heavyweight Loopback Overshirt',
    niche: 'carry',
    nicheLabel: 'Apparel & Carry',
    material: '420gsm Organic Cotton',
    price: 158,
    stockCount: 18,
    featuredRank: 9,
    illustrationId: 'cotton-overshirt',
    description:
      'Boxy three-season work jacket cut from 420gsm unbrushed organic loopback jersey. Finished with corozo nut buttons, deep gusseted chest pockets, and triple-needle flatlock seams.',
    variants: [
      {id: 'deep-pine', label: 'Deep Pine', swatch: '#2C4A3E'},
      {id: 'unbleached', label: 'Ecru Chalk', swatch: '#EAE6DC'},
      {id: 'ink-navy', label: 'Ink Slate', swatch: '#252B33'},
    ],
    specs: {
      materials: '100% GOTS-certified organic cotton, corozo buttons',
      dimensions: 'Relaxed boxy fit · Sizes S / M / L / XL',
      origin: 'Knit & sewn in Barcelos',
      warranty: 'Pre-shrunk, cold wash care',
    },
  },
  {
    id: 'milled-brass-fountain-pen',
    name: 'Hex Milled Brass Fountain Pen',
    niche: 'objects',
    nicheLabel: 'Watches & Objects',
    material: 'Solid C360 Brass',
    price: 88,
    stockCount: 25,
    featuredRank: 10,
    illustrationId: 'brass-pen',
    description:
      'Balanced hexagonal pocket pen turned from solid unlacquered C360 brass with a German-made fine steel nib. Engineered for effortless daily journaling without hand fatigue.',
    variants: [
      {id: 'raw-brass', label: 'Raw Unlacquered Brass', swatch: '#B89B5E'},
      {id: 'bead-steel', label: 'Bead-Blasted Steel', swatch: '#8E9296'},
    ],
    specs: {
      materials: 'Solid C360 brass / 316L steel, Schmidt K5 converter',
      dimensions: '132 mm capped · 10.5 mm barrel · 38 g',
      origin: 'Turned in Osaka',
      warranty: 'Lifetime mechanical thread guarantee',
    },
  },
];
