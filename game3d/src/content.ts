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
  instagram: 'I studied Marketing at the University of Prishtina.',
  comedy: 'My work connects market research, brand strategy and digital products.',
  art: 'I focus on clear digital experiences for businesses.',
  studies: 'I completed a bachelor’s degree in Marketing and am pursuing a master’s degree in Banking and Finance at the University of Prishtina.',
  broad: 'I build websites, business applications and AI automations through Malera Studio.',
  development: 'I build apps and web products, and I’ve worked on ideas involving on-chain data and blockchain.',
}
export const profile = {
  name: 'Enis Qetaj',
  role: 'Creative Developer & Product Builder',
  discipline: 'Creative developer',
  tagline: 'Software for businesses. On-chain research for markets.',
  bio: 'I’m Enis Qetaj, founder of Malera Studio and an independent crypto market researcher.',
  location: 'Kosovo',
  status: 'Provided' as Status,
  studio: 'Malera Studio',
  studioRole: 'Founder',
  studioDescription:
    'I founded Malera Studio in Kosovo. This district brings together projects from my product work.',
  studioResponsibility: 'I worked on this project through Malera Studio.',
}
// Short inscriptions shared by the physical atelier and its reading view.
export const atelierChapters = [
  {
    id: 'audience',
    title: 'Marketing',
    caption: 'Marketing & research',
    detail: 'Brand strategy',
    inscription: 'Market research, brand strategy and digital content.',
  },
  {
    id: 'art',
    title: 'Design',
    caption: 'Product design',
    detail: 'Digital experiences',
    inscription: 'Designing useful, clear experiences for businesses.',
  },
  {
    id: 'products',
    title: 'Products',
    caption: 'Apps and web products',
    detail: 'Malera Studio',
    inscription: 'Websites, business software and AI automation.',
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
    title: 'Marketing',
    summary: 'Marketing and content',
    date: null,
    status: 'Provided',
    material: null,
    details: [
      {
        label: 'Marketing',
        text: 'I studied market research, brand strategy, SEO and content creation.',
        status: 'Provided',
      },
    ],
  },
  {
    id: 'art',
    title: 'Design',
    summary: 'Digital product design',
    date: null,
    status: 'Provided',
    material: null,
    details: [
      {
        label: 'Practice',
        text: 'My practice connects business needs with usable interfaces.',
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
    summary: 'Crypto markets, on-chain research and AI training',
    date: null,
    status: 'Provided',
    material: null,
    details: [
      {
        label: 'Crypto School',
        text: 'I completed Crypto School training in technical, fundamental and on-chain analysis.',
        status: 'Provided',
      },
      {
        label: 'Nisigma OnChain',
        text: 'I created Nisigma OnChain on CryptoQuant to study blockchain activity and capital flows.',
        status: 'Provided',
      },
      {
        label: 'AI SMM',
        text: 'I completed Hallakate’s AI Social Media Marketing training.',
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
        text: 'The district displays client projects and products including Malera POS.',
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
    title: 'Enis Qetaj’s public portfolio and background page.',
    url: null,
    status: 'Provided',
  },
  {
    id: 'bca',
    title: 'Crypto School training and applied experience',
    url: 'https://enisqetaj.com/background',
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
  'Approved project evidence and current professional profile.',
  'Education and training evidence suitable for publication.',
  'Project dates, individual contributions and results records.',
  'Current education status and approved supporting sources.',
  'For each project: dates, collaborators, individual contribution, design decisions and attributable outcomes.',
  'Approved final product captures, release notes, a personal email, a CV and personal profile URLs.',
]
export const archive = {
  atelierWorks,
  atelierChapters,
  biography,
  profile,
  milestones,
  contact,
  sources,
  missingMaterials,
}
