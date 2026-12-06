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
    title: 'Portfolio editorial brief supplied by the user. Historical Instagram figures, Pejë art high school, UBT studies, BROAD employment and product practice are user-provided.',
    url: null,
    status: 'Provided',
  },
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
  milestones,
  contact,
  sources,
  missingMaterials,
}
