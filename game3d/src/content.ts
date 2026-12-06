/** The content owner can revise these settings independently of the scene. */
export type Status = 'Provided' | 'Verified' | 'Demo' | 'Missing'
export type Detail = { label: string; text: string; status: Status }
export type Link = { label: string; url: string }
export interface Project {
  id: string
  name: string
  rank: number
  category: string
  short: string
  description: string
  role: string | null
  roleStatus: Status
  status: Status
  links: Link[]
  image: string
  face: string
  faceAlt: string
  faceStatus: Status
  imageAlt: string
  caption: string
  imageCredit: string
  imageStatus: Status
  details: Detail[]
  sourceIds: string[]
  missing: string[]
  launch?: string
  released: string | null
  collaborators: string[]
}
export const biography = {
  instagram: 'When I was 15, my Instagram page had 100,000 followers.',
  comedy: 'I published comedy videos there, and many of them received more than one million views each.',
  art: 'I graduated from an art high school in Pejë.',
  studies: 'I’m a third-year Computer Science student at UBT in Kosovo.',
  broad: 'I work as a content writer for Reddit at BROAD, an American company that also operates in Kosovo.',
  vrapo: 'Vrapo also brings my product work into everyday outdoor activity, with an experience designed in Albanian.',
  development: 'I build apps and web products, and I’ve worked on ideas involving on-chain data and blockchain.',
}
export const profile = {
  name: 'Enis Qetaj',
  role: 'Creative Developer & Product Builder',
  discipline: 'Creative developer',
  tagline: 'From drawing to working products.',
  bio: 'I’m a developer with a background in art.',
  age: 21,
  location: 'Kosovo',
  status: 'Provided' as Status,
  studio: 'Malera Studio',
  studioRole: 'Founder',
  studioDescription:
    'I founded Malera Studio at 21. This district brings together projects from my product work.',
  studioResponsibility: 'I worked on this project through Malera Studio.',
}
// Short inscriptions shared by the physical atelier and its reading view.
export const atelierChapters = [
  {
    id: 'audience',
    title: 'Audience',
    caption: 'Instagram at 15',
    detail: 'Comedy videos',
    inscription: '100,000 followers at 15. Many comedy videos passed one million views each.',
  },
  {
    id: 'art',
    title: 'Art',
    caption: 'Art high school',
    detail: 'Pejë, Kosovo',
    inscription: 'Drawing and composition in Pejë.',
  },
  {
    id: 'products',
    title: 'Products',
    caption: 'Apps and web products',
    detail: 'Malera Studio',
    inscription: 'Computer Science at UBT. Reddit content writer at BROAD.',
  },
] as const
export const contact = {
  label: 'Visit Malera Studio',
  url: 'https://malera.studio/',
  description:
    'For a project or collaboration, you can reach me through Malera Studio.',
  email: null as string | null,
  cv: null as string | null,
  socialProfiles: [] as Link[],
  status: 'Verified' as Status,
}
const vrapoLinks = [
  { label: 'Visit Vrapo', url: 'https://vrapo.app/' },
  { label: 'Get beta updates', url: 'https://vrapo.app/#beta' },
  { label: 'Instagram', url: 'https://www.instagram.com/vrapo.app/' },
]
const vrapoImage = '/media/vrapo-saved-walk.webp'
const records: Project[] = [
  {
    id: 'novrix',
    name: 'Novrix',
    rank: 1,
    category: 'On-chain intelligence',
    short: 'Bitcoin network data and macro liquidity.',
    description:
      'A research terminal for reading Bitcoin cycles alongside central bank liquidity. Explore holder behaviour, historical valuations and market sentiment in a shared chart workspace.',
    role: profile.studioResponsibility,
    roleStatus: 'Provided',
    status: 'Verified',
    image: '/media/novrix.webp',
    face: '/media/novrix-face.webp',
    imageAlt:
      'Novrix’s published terminal showing the Fear & Greed chart above a second on-chain indicator.',
    faceAlt:
      'A framed crop of the historical Fear & Greed chart from Novrix’s published terminal.',
    faceStatus: 'Verified',
    caption: 'Published terminal · captured November 2026',
    imageCredit: 'Novrix, sentiment workspace',
    imageStatus: 'Verified',
    links: [
      { label: 'Visit Novrix', url: 'https://novrix.io/' },
      { label: 'Documentation', url: 'https://novrix.io/documentation/' },
      { label: 'Open terminal', url: 'https://novrix.io/sentiment/' },
    ],
    details: [
      {
        label: 'Idea',
        text: 'A Bitcoin cycle looks different through holder behaviour, market mood and macro liquidity. Novrix puts those readings within reach of one another.',
        status: 'Verified',
      },
      {
        label: 'People',
        text: 'For investors and researchers following historical market cycles.',
        status: 'Verified',
      },
      {
        label: 'Build',
        text: 'Readers can switch chart timeframes, overlay Bitcoin’s price and export a chart. The documentation identifies the sources behind each group of indicators.',
        status: 'Verified',
      },
      {
        label: 'Outcome',
        text: 'The terminal and its documentation are publicly accessible. The image is a dated capture of the product.',
        status: 'Verified',
      },
    ],
    sourceIds: ['novrix', 'novrix-docs', 'malera'],
    released: null,
    collaborators: [],
    missing: [
      'Individual contribution',
      'Collaborators',
      'Release date',
      'Design decision evidence',
    ],
  },
  {
    id: 'radio-fontana',
    name: 'Radio Fontana',
    rank: 2,
    category: 'Radio & mobile',
    short: 'Live radio and local news from Istog.',
    description:
      'A website and companion apps for Radio Fontana, the 98.8 FM station in Istog, Kosovo. Listeners can tune in to the broadcast or catch up on regional reporting.',
    role: profile.studioResponsibility,
    roleStatus: 'Provided',
    status: 'Verified',
    image: '/media/radio-fontana.webp',
    face: '/media/radio-fontana-face.webp',
    imageAlt:
      'Radio Fontana’s live player next to an official mobile app screenshot.',
    faceAlt:
      'A cream waveform study on an orange plate bearing the station’s 98.8 FM frequency.',
    faceStatus: 'Demo',
    caption: 'Published web player and Android app',
    imageCredit: 'Radio Fontana website and RTV Fontana Google Play listing',
    imageStatus: 'Verified',
    links: [
      { label: 'Visit Radio Fontana', url: 'https://radiofontana.org/' },
      {
        label: 'App Store',
        url: 'https://apps.apple.com/xk/app/rtv-fontana/id6791562849',
      },
      {
        label: 'Google Play',
        url: 'https://play.google.com/store/apps/details?id=com.rtvfontana.android',
      },
    ],
    details: [
      {
        label: 'Idea',
        text: 'Bring the local station’s live broadcast and reporting into one place online.',
        status: 'Verified',
      },
      {
        label: 'People',
        text: 'Listeners in Istog and people following the region from elsewhere.',
        status: 'Verified',
      },
      {
        label: 'Build',
        text: 'The web player opens directly from the site. The Android app supports background listening and controls on the lock screen.',
        status: 'Verified',
      },
      {
        label: 'Outcome',
        text: 'The broadcast is available on the website and the companion apps are listed for iOS and Android.',
        status: 'Verified',
      },
    ],
    sourceIds: ['radio', 'apple', 'play', 'malera'],
    released: null,
    collaborators: [],
    missing: ['Individual contribution', 'Collaborators', 'Release timeline'],
  },
  {
    id: 'bleje-pronen',
    name: 'Bleje Pronën',
    rank: 3,
    category: 'Property platform',
    short: 'Property search, listings and maps.',
    description:
      'A property platform for exploring homes and land by city, offer type and location. Search results and an interactive map give buyers and renters different ways into the listings.',
    role: profile.studioResponsibility,
    roleStatus: 'Provided',
    status: 'Verified',
    image: '/media/bleje-pronen.webp',
    face: '/media/bleje-pronen-face.webp',
    imageAlt:
      'Bleje Pronën’s published property search page with sale, rental and city filters.',
    faceAlt:
      'An axonometric model of five imagined buildings on a sage-green planning grid.',
    faceStatus: 'Demo',
    caption: 'Published property search · November 2026',
    imageCredit: 'Bleje Pronën, homepage',
    imageStatus: 'Verified',
    links: [{ label: 'Visit Bleje Pronën', url: 'https://blejepronen.com/' }],
    details: [
      {
        label: 'Idea',
        text: 'A place search starts with different constraints for a buyer, tenant or short-stay visitor. The platform offers separate paths for each.',
        status: 'Verified',
      },
      {
        label: 'People',
        text: 'Property seekers and owners listing homes, apartments or land.',
        status: 'Verified',
      },
      {
        label: 'Build',
        text: 'Visitors can search by city, filter by sale or rental, and open a property map.',
        status: 'Verified',
      },
      {
        label: 'Architecture Lane',
        text: 'The architectural relief is a conceptual massing study created for the district. It represents no specific property.',
        status: 'Demo',
      },
    ],
    sourceIds: ['property'],
    released: null,
    collaborators: [],
    missing: [
      'Individual contribution',
      'Collaborators',
      'Release date',
      'Approved property imagery',
    ],
  },
  {
    id: 'fast-food-friends',
    name: 'Fast Food Friends',
    rank: 4,
    category: 'Food & ordering',
    short: 'Online food ordering in Pejë.',
    description:
      'A digital menu and ordering website for Fast Food Friends in Pejë. Guests can browse food and drinks, choose items and review their basket.',
    role: profile.studioResponsibility,
    roleStatus: 'Provided',
    status: 'Verified',
    image: '/media/fast-food-friends.webp',
    face: '/media/fast-food-friends-face.webp',
    imageAlt:
      'The Fast Food Friends ordering page showing its menu, food photographs and basket.',
    faceAlt:
      'The restaurant’s published Friends Burger menu photograph on a portfolio concept plate.',
    faceStatus: 'Demo',
    caption: 'Published ordering website · November 2026',
    imageCredit: 'Fast Food Friends, homepage and menu photography',
    imageStatus: 'Verified',
    links: [
      {
        label: 'Visit Fast Food Friends',
        url: 'https://www.fastfoodfriends.online/',
      },
    ],
    details: [
      {
        label: 'Idea',
        text: 'Make the restaurant’s menu available to people planning an order in Pejë.',
        status: 'Verified',
      },
      {
        label: 'People',
        text: 'Guests choosing food and drinks from the menu.',
        status: 'Verified',
      },
      {
        label: 'Build',
        text: 'Food and drink categories sit alongside a basket. The restaurant displays its opening status before guests start an order.',
        status: 'Verified',
      },
      {
        label: 'Outcome',
        text: 'The online menu and ordering interface are published at the restaurant’s own address.',
        status: 'Verified',
      },
    ],
    sourceIds: ['friends'],
    released: null,
    collaborators: [],
    missing: [
      'Individual contribution',
      'Collaborators',
      'Release date',
      'Order-flow design notes',
    ],
  },
  {
    id: 'vrapo',
    name: 'Vrapo',
    rank: 5,
    category: 'Outdoor activity app',
    short: 'Running, walking and hiking in Albanian.',
    description: 'Vrapo is being developed to help Albanian speakers record their runs, walks and hikes in an app designed for them in Albanian.',
    role: null,
    roleStatus: 'Missing',
    status: 'Verified',
    links: vrapoLinks,
    image: vrapoImage,
    face: vrapoImage,
    faceAlt: 'Vrapo’s saved walk screen',
    faceStatus: 'Verified',
    imageAlt: 'Vrapo’s Albanian-language summary of a sample 3 km walk, with a map and pace chart.',
    caption: 'Web version in development. Synthetic activity example.',
    imageCredit: 'Vrapo official website',
    imageStatus: 'Verified',
    launch: 'Mobile app coming soon for iPhone and Android. Beta in preparation.',
    details: [
      { label: 'Idea', text: 'An Albanian-language app for people who run, walk and explore the outdoors.', status: 'Verified' },
      { label: 'Build', text: 'Record a route, time and pace on runs, walks and hikes. Review an activity summary, use the app as a guest and save activities locally.', status: 'Verified' },
      { label: 'Activity history', text: 'Reopen locally saved activities offline. The base map may still require an internet connection.', status: 'Verified' },
    ],
    sourceIds: ['vrapo', 'vrapo-beta', 'vrapo-instagram'],
    missing: ['Individual contribution', 'Collaborators', 'Release date'],
    released: null,
    collaborators: [],
  },
]
export const projects = [...records].sort((a, b) => a.rank - b.rank)
export const atelierWorks = [
  {
    title: 'Orbital assembly',
    image: '/media/atelier-assembly.webp',
    alt: 'A drafting study of an imagined orbital instrument.',
    status: 'Demo',
    credit: 'Atelier concept study',
  },
  {
    title: 'Evening by the canal',
    image: '/media/atelier-canal.webp',
    alt: 'A geometric print of houses along an imagined canal.',
    status: 'Demo',
    credit: 'Atelier concept study',
  },
] satisfies {
  title: string
  image: string
  alt: string
  status: Status
  credit: string
}[]
export interface Milestone {
  id: string
  title: string
  summary: string
  details: Detail[]
  date: string | null
  status: Status
  material: Link | null
}
export const milestones: Milestone[] = [
  {
    id: 'audience',
    title: 'Audience',
    summary: 'Comedy and content',
    date: null,
    status: 'Provided',
    material: null,
    details: [
      {
        label: 'Crypto Albanian',
        text: 'I created content and managed social media for Crypto Albanian.',
        status: 'Provided',
      },
    ],
  },
  {
    id: 'art',
    title: 'Art',
    summary: 'Drawing and composition',
    date: null,
    status: 'Provided',
    material: null,
    details: [
      {
        label: 'Practice',
        text: 'My practice began with drawing and composition.',
        status: 'Provided',
      },
      {
        label: 'Atelier studies',
        text: 'The drafting study and colour print were created for the atelier.',
        status: 'Demo',
      },
    ],
  },
  {
    id: 'technology',
    title: 'Technology & milestones',
    summary: 'Blockchain, community and competitions',
    date: null,
    status: 'Provided',
    material: null,
    details: [
      {
        label: 'BCA',
        text: 'I completed the BCA programme at Crypto Albanian.',
        status: 'Provided',
      },
      {
        label: 'Qubic',
        text: 'I served as a Qubic ambassador for the Balkans and held the top ranking in the content category of its global ambassador programme for an extended period. The exact dates are still to be confirmed.',
        status: 'Provided',
      },
      {
        label: 'Hackathon',
        text: 'I placed in the top ten at a hackathon known to me as “Coolab”. The official event name, edition, category and team credits are still to be confirmed.',
        status: 'Provided',
      },
    ],
  },
  {
    id: 'products',
    title: 'Products',
    summary: 'Building through Malera Studio',
    date: null,
    status: 'Provided',
    material: null,
    details: [
      {
        label: 'Malera Studio',
        text: profile.studioDescription,
        status: 'Provided',
      },
      {
        label: 'Public portfolio',
        text: 'Novrix and Radio Fontana also appear in the studio’s public portfolio.',
        status: 'Verified',
      },
    ],
  },
]
export const sources: {
  id: string
  title: string
  url: string | null
  status: Status
}[] = [
  {
    id: 'profile',
    title: 'Portfolio editorial brief supplied by the user. Historical Instagram figures, Pejë art high school, UBT studies, BROAD employment and product practice are user-provided.',
    url: null,
    status: 'Provided',
  },
  {
    id: 'novrix',
    title: 'Novrix terminal',
    url: 'https://novrix.io/sentiment/',
    status: 'Verified',
  },
  {
    id: 'novrix-docs',
    title: 'Novrix documentation',
    url: 'https://novrix.io/documentation/',
    status: 'Verified',
  },
  {
    id: 'radio',
    title: 'Radio Fontana live player',
    url: 'https://radiofontana.org/live/',
    status: 'Verified',
  },
  {
    id: 'apple',
    title: 'RTV Fontana on the App Store',
    url: 'https://apps.apple.com/xk/app/rtv-fontana/id6791562849',
    status: 'Verified',
  },
  {
    id: 'play',
    title: 'RTV Fontana on Google Play',
    url: 'https://play.google.com/store/apps/details?id=com.rtvfontana.android',
    status: 'Verified',
  },
  {
    id: 'property',
    title: 'Bleje Pronën',
    url: 'https://blejepronen.com/',
    status: 'Verified',
  },
  {
    id: 'friends',
    title: 'Fast Food Friends',
    url: 'https://www.fastfoodfriends.online/',
    status: 'Verified',
  },
  { id: 'vrapo', title: 'Vrapo official website', url: vrapoLinks[0].url, status: 'Verified' },
  { id: 'vrapo-beta', title: 'Vrapo beta notifications', url: vrapoLinks[1].url, status: 'Verified' },
  { id: 'vrapo-instagram', title: 'Vrapo Instagram', url: vrapoLinks[2].url, status: 'Verified' },
  {
    id: 'bca',
    title: 'Crypto Albanian BCA programme',
    url: 'https://cryptolbanian.net/bca',
    status: 'Provided',
  },
  {
    id: 'malera',
    title: 'Malera Studio',
    url: contact.url,
    status: 'Verified',
  },
]
export const missingMaterials = [
  'An original signed drawing or scan, its title, date, medium and permission to display it.',
  'A portrait or short film if desired, approved audience analytics and dated comedy video links.',
  'The BCA certificate, Qubic appointment and ranking evidence, including the measurement period.',
  'The official hackathon name, edition, date, category, team members, individual contribution and results record.',
  'Official art high school name, attendance dates, Instagram username, dated evidence and count of individual videos over one million views.',
  'For each project: dates, collaborators, individual contribution, design decisions and attributable outcomes.',
  'Approved final product captures, release notes, a personal email, a CV and personal profile URLs.',
]
export const archive = {
  atelierWorks,
  atelierChapters,
  biography,
  profile,
  projects,
  milestones,
  contact,
  sources,
  missingMaterials,
}
