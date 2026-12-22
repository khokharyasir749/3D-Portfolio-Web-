import type { Box } from './helixLayout';

const gh = (repo: string) => `https://github.com/khokharyasir749/${repo}`;
const shots = (name: string, n: number) => Array.from({ length: n }, (_, i) => `/work/${name}-${i + 1}.webp`);

/** The 960px copy of a project picture, for everywhere it is not shown full width. */
export const mid = (src: string) => src.replace('/work/', '/work/mid/');

export interface Work {
  id: string;
  name: string;
  kind: string;
  line: string;
  about: string;
  points: string[];
  stack: string[];
  image: string;
  /** width / height of `image` */
  ratio: number;
  shots: string[];
  repo?: string;
  /** address of the live site */
  site?: string;
  /** the project's own dark colour: helix background and case study header */
  room: string;
}

/** Opens a case study; `from` is the picture on screen that it grows out of. */
export type OpenWork = (w: Work, from?: Box) => void;

/** The seven projects on the scroll-driven helix. */
export const featured: Work[] = [
  {
    id: 'bitehub',
    room: '#4d1a14',
    name: 'BiteHub',
    kind: 'Food ordering',
    line: 'A neon fast-food store with a live cart and its own admin desk.',
    about:
      'A food ordering app set in a zero-gravity diner. Customers customise each item, watch the cart total change as they go, and pick up where they left off after a refresh. Staff run the menu and orders from a separate dashboard.',
    points: [
      'Modifiers, combos and spice levels on every item',
      'Cart that survives a refresh, with discount codes and tax',
      'Admin dashboard for menu changes and order tracking',
    ],
    stack: ['React', 'Vite', 'Tailwind CSS', 'Context API', 'LocalStorage'],
    image: '/work/bitehub.webp',
    ratio: 2752 / 1536,
    shots: shots('bitehub', 3),
    repo: gh('BiteHub-Fast-Fresh-Out-of-This-World'),
  },
  {
    id: 'netflix',
    room: '#430f18',
    name: 'Netflix clone',
    kind: 'Streaming interface',
    line: 'Profiles, rows, search and detail pages, rebuilt from scratch.',
    about:
      'A study of a streaming interface: profile picker, sign in, horizontally scrolling rows, search and title pages, working on every screen size.',
    points: [
      'Film and series rows grouped by category',
      'Search that filters as you type, plus browsing by genre',
      'Title detail overlay with related picks',
    ],
    stack: ['React', 'Vite', 'Tailwind CSS', 'REST APIs'],
    image: '/work/netflix.webp',
    ratio: 1536 / 1024,
    shots: shots('netflix', 4),
    repo: gh('Netflix-Clone-'),
  },
  {
    id: 'sillage',
    room: '#3f2517',
    name: 'Sillage',
    kind: 'Luxury brand site',
    line: 'A perfume house site that takes the bottle apart as you scroll.',
    about:
      'A site for a Paris perfume house. Scrolling moves from the bottle to the notes inside it and ends in a made-to-order flow.',
    points: [
      'Product story driven by the scroll',
      'Interactive breakdown of top, heart and base notes',
      'Ordering flow for bespoke bottles',
    ],
    stack: ['React', 'TypeScript', 'WebGL', 'Framer Motion', 'Tailwind CSS'],
    image: '/work/sillage.webp',
    ratio: 1536 / 1024,
    shots: [],
    repo: gh('MODERN-PERFUME-WEB-'),
  },
  {
    id: 'lonetex',
    room: '#2c4168',
    name: 'Lonetex',
    kind: 'Wholesale catalogue',
    line: 'Cleaning equipment, sold by the pallet over WhatsApp.',
    about:
      'A wholesale catalogue for commercial cleaning equipment. Buyers filter by category and brand, collect items in a cart, and send the whole list as a WhatsApp quotation request with the product codes already filled in.',
    points: [
      'Filtering by category and brand',
      'One-tap WhatsApp quotation with product codes included',
      'Cart drawer that remembers its contents',
    ],
    stack: ['React', 'Vite', 'Tailwind CSS', 'JavaScript'],
    image: '/work/lonetex.webp',
    ratio: 2752 / 1536,
    shots: shots('lonetex', 4),
    repo: gh('Lonetex'),
  },
  {
    id: 'inventory',
    room: '#54300f',
    name: 'Inventory and POS',
    kind: 'Business software',
    line: 'One till and stockroom for many kinds of shop.',
    about:
      'Stock control and point of sale for shops of different kinds. Each sale and delivery writes to a ledger, so the count on screen can be traced back to what happened on the floor.',
    points: [
      'Stock movements written to a ledger automatically',
      'Catalogue control across several shops',
      'Sales charts and restock warnings',
    ],
    stack: ['React', 'Node.js', 'Express', 'MongoDB', 'Tailwind CSS'],
    image: '/work/inventory.webp',
    ratio: 2752 / 1536,
    shots: shots('inventory', 3),
    repo: gh('Inventory-System'),
  },
  {
    id: 'pharmacy',
    room: '#0d3f36',
    name: 'PharmaCare',
    kind: 'Healthcare software',
    line: 'Dispensing that always reaches for the earliest expiry first.',
    about:
      'Pharmacy management with batch tracking at its centre. The system knows when each batch expires, dispenses the earliest one first, and keeps prescriptions, stock and the till in one place.',
    points: [
      'Expiry alerts and first-expired, first-out dispensing',
      'Point of sale with barcode scanning and invoices',
      'Prescription records with patient history',
    ],
    stack: ['React', 'TypeScript', 'Node.js', 'Express', 'PostgreSQL'],
    image: '/work/pharmacy.webp',
    ratio: 2752 / 1536,
    shots: [],
    repo: gh('Pharmacy-Management'),
  },
  {
    id: 'flightone',
    room: '#134a8a',
    name: 'FlightOne',
    kind: 'Travel, web and mobile',
    line: 'Custom tours from Pakistan, planned on a laptop or a phone.',
    about:
      'A travel platform on web and mobile. Travellers build their own tour package, see an estimated fare and keep the same itinerary on both devices.',
    points: [
      'Tour builder with itinerary planning and fare estimates',
      'The same booking on web and mobile',
      'Itineraries saved for offline reading',
    ],
    stack: ['React', 'React Native', 'Next.js', 'TypeScript', 'Node.js'],
    image: '/work/flightone.webp',
    ratio: 512 / 343,
    shots: shots('flightone', 4),
    site: 'https://www.flightone.co',
  },
];

/** Everything else, shown as an index. */
export const more: Work[] = [
  {
    id: 'rag',
    room: '#12352d',
    name: 'Nova RAG',
    kind: 'AI search',
    line: 'Ask questions of company documents, within your access rights.',
    about:
      'A multi-tenant document assistant. Files are split, embedded and stored in Qdrant, and every question is filtered by the role of the person asking before the language model sees anything.',
    points: [
      'Role-based access applied before retrieval',
      'Vector search over company documents',
      'Audit trail of queries and refused requests',
    ],
    stack: ['Python', 'FastAPI', 'LangChain', 'Qdrant', 'React'],
    image: '/work/rag.webp',
    ratio: 2752 / 1536,
    shots: [],
    repo: gh('Nova-Enterprise-Rag'),
  },
  {
    id: 'syncspace',
    room: '#2a2150',
    name: 'SyncSpace',
    kind: 'Team chat',
    line: 'Channels, direct messages, typing indicators and seen receipts.',
    about:
      'A real-time workspace for teams, with channels and private messages over WebSockets.',
    points: ['Channels and one-to-one messages', 'Typing indicators and seen receipts', 'Voice notes and attachments'],
    stack: ['React', 'Node.js', 'Socket.io', 'Express', 'MongoDB'],
    image: '/work/syncspace-1.webp',
    ratio: 1918 / 951,
    shots: ['/work/syncspace-2.webp'],
    repo: gh('SyncSpace'),
  },
  {
    id: 'stock',
    room: '#123a4a',
    name: 'Lonetex Inventory',
    kind: 'Warehouse system',
    line: 'Racks, zones and stock levels across several warehouses.',
    about:
      'The warehouse side of Lonetex: which product sits on which rack, what is running low, and who moved it.',
    points: ['Rack and zone allocation by warehouse', 'Low-stock triggers', 'Sortable product tables with export'],
    stack: ['React', 'TypeScript', 'Node.js', 'Tailwind CSS'],
    image: '/work/stock-1.webp',
    ratio: 1918 / 949,
    shots: ['/work/stock-2.webp', '/work/stock-3.webp'],
    repo: gh('Lonetex-inventory'),
  },
  {
    id: 'shopsphere',
    room: '#252a5c',
    name: 'ShopSphere',
    kind: 'Online store',
    line: 'A full MERN storefront with filters, wishlist and cart.',
    about: 'A general online store with search, filters by category, price and rating, and a checkout that validates as you type.',
    points: ['Filters by category, price and rating', 'Quick view with image gallery', 'Sliding cart with live subtotal'],
    stack: ['React', 'Node.js', 'Express', 'MongoDB'],
    image: '/work/shopsphere-1.webp',
    ratio: 1918 / 877,
    shots: ['/work/shopsphere-2.webp', '/work/shopsphere-3.webp'],
    repo: gh('Shopsphere'),
  },
  {
    id: 'smartlearn',
    room: '#1d3f8a',
    name: 'SmartLearn',
    kind: 'Learning platform',
    line: 'Course discovery and a dashboard that shows what is left.',
    about: 'The front end of a learning platform: browse courses, open one, and follow progress from a student dashboard.',
    points: ['Course search by category and level', 'Course detail pages', 'Student dashboard with progress'],
    stack: ['React', 'React Router', 'CSS'],
    image: '/work/smartlearn-1.webp',
    ratio: 1899 / 879,
    shots: ['/work/smartlearn-2.webp', '/work/smartlearn-3.webp'],
    repo: gh('smartlearn-lms'),
  },
  {
    id: 'weather',
    room: '#1f4596',
    name: 'Weather',
    kind: 'Utility',
    line: 'Current conditions and a three-day forecast for any city.',
    about: 'Search a city and get the temperature, humidity, wind, UV index and the next three days.',
    points: ['City search', 'Humidity, wind, UV and pressure', 'Three-day forecast'],
    stack: ['JavaScript', 'Weather API', 'CSS'],
    image: '/work/weather-1.webp',
    ratio: 1914 / 882,
    shots: ['/work/weather-3.webp'],
    repo: gh('weather-app'),
  },
  {
    id: 'calculator',
    room: '#0e4450',
    name: 'AI calculator',
    kind: 'Utility',
    line: 'A scientific calculator you can also just ask.',
    about: 'A scientific calculator with graphing and history, plus an assistant that takes questions in plain language and shows the steps.',
    points: ['Scientific functions and graph preview', 'Questions in plain language', 'Voice input and exportable history'],
    stack: ['React', 'JavaScript', 'CSS'],
    image: '/work/calculator-1.webp',
    ratio: 1890 / 874,
    shots: ['/work/calculator-2.webp'],
    repo: gh('ai-based-calculator'),
  },
];

export const statement =
  'I design the screens, write the server code and build the 3D. You talk to one person from the first sketch to launch.';

export const all = [...featured, ...more];

/** `example` is the id of the project that shows the service at work. */
export const services = [
  {
    id: 'design',
    name: 'Interface design',
    text: 'Worked out on screen before a line of code is written.',
    list: ['User research', 'Wireframes', 'Finished UI'],
    example: 'shopsphere',
  },
  {
    id: 'web',
    name: 'Web applications',
    text: 'Built in React and Node.js, from database to deploy.',
    list: ['Online stores', 'Dashboards', 'Business tools'],
    example: 'inventory',
  },
  {
    id: 'motion',
    name: '3D and motion',
    text: 'Scroll stories and WebGL scenes, like the project reel at the top of this page.',
    list: ['Product scenes', 'Scroll stories', 'Interface motion'],
    example: 'sillage',
  },
  {
    id: 'mobile',
    name: 'Mobile apps',
    text: 'Apps that share their logic and their data with the web version.',
    list: ['Mobile design', 'React Native', 'Native Android in Kotlin'],
    example: 'flightone',
  },
] as const;

/** Shown with the projects whose `stack` names them. */
export const tools = [
  'React', 'Tailwind CSS', 'TypeScript', 'Node.js', 'Express', 'MongoDB', 'PostgreSQL', 'Next.js', 'React Native',
  'Framer Motion', 'WebGL', 'Socket.io', 'REST APIs', 'Python', 'FastAPI', 'LangChain', 'Qdrant',
];
export const otherTools = ['Three.js', 'GSAP', 'Redis', 'Docker', 'Git'];

export const journey = [
  {
    year: '2024',
    shots: ['/work/small/lonetex-1.webp', '/work/small/bitehub-1.webp', '/work/small/lonetex-3.webp', '/work/small/bitehub-2.webp'],
    title: 'Stores and catalogues',
    text: 'The Lonetex wholesale catalogue, the BiteHub ordering app, and property investment portals with calculators.',
  },
  {
    year: '2025',
    shots: ['/work/small/syncspace-1.webp', '/work/small/smartlearn-1.webp', '/work/small/stock-1.webp', '/work/small/smartlearn-3.webp'],
    title: 'Real-time apps and dashboards',
    text: 'SyncSpace for team chat, SmartLearn for courses, and the warehouse system that runs alongside Lonetex.',
  },
  {
    year: 'Now',
    shots: ['/work/small/sillage.webp', '/work/small/rag.webp', '/work/small/flightone.webp', '/work/small/calculator-1.webp'],
    title: '3D sites, AI and mobile',
    text: 'Sillage, the Nova document assistant, FlightOne on web and phone, and the site you are looking at.',
  },
];

export const links = {
  email: 'khokharyasir749@gmail.com',
  resume: 'mailto:khokharyasir749@gmail.com?subject=Resume%20Request%20-%20Yasir%20Khokhar',
  whatsapp: 'https://wa.me/923280790704',
  github: 'https://github.com/khokharyasir749',
  linkedin: 'https://linkedin.com/in/yasirkhokhar',
};

export const facts = [
  ['Based in', 'Lahore, Pakistan'],
  ['Available for', 'Contract projects, worldwide'],
  ['Replies', 'Within 24 hours'],
];
