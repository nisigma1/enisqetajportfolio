import {
  additionalWebsites, barberProject, besianaProject, hixhameProject, nisigmaOnChain,
} from '../../data/site'
import { duoBarProject } from '../../data/duo-bar'
import { projects, type Project } from './content'

export type CatalogProject = Pick<Project, 'id' | 'name' | 'category' | 'short' | 'description' | 'links'> &
  Partial<Pick<Project, 'image' | 'imageAlt' | 'caption' | 'imageCredit' | 'details' | 'role' |
    'released' | 'collaborators' | 'launch'>>

function websiteCase(
  project: typeof barberProject | typeof besianaProject | typeof hixhameProject,
  short: string, image: string, imageAlt: string,
): CatalogProject {
  return {
    id: project.slug, name: project.title, category: project.category,
    short, description: project.description, image, imageAlt,
    links: [
      { label: 'Read the full case study', url: '/work/' + project.slug },
      { label: 'Visit website', url: project.url },
    ],
  }
}

const portfolioProjects: CatalogProject[] = [
  {
    id: 'malera-pos', name: 'Malera POS', category: 'Hospitality software',
    short: 'Table orders and service workflows for bars and restaurants.',
    description: 'Malera POS brings the floor plan, menu and table orders into one interface. DUO Bar and La Sicilia have editions built for their venues.',
    image: '/projects/duo-bar/malera-pos-at-duo-720.webp',
    imageAlt: 'Malera POS running on the point-of-sale terminal at DUO Bar',
    links: [{ label: 'See hospitality projects', url: '/work/#hospitality' }],
  },
  {
    id: duoBarProject.slug, name: duoBarProject.title, category: duoBarProject.category,
    short: 'Floor plan and table ordering for bar service.',
    description: duoBarProject.description, role: duoBarProject.contribution,
    image: duoBarProject.photos.terminal.small, imageAlt: duoBarProject.photos.terminal.alt,
    links: [{ label: 'Read the full case study', url: '/work/' + duoBarProject.slug }],
  },
  {
    id: 'la-sicilia', name: 'La Sicilia', category: 'Restaurant automation / Malera POS',
    short: 'Restaurant orders from a digital table plan.',
    description: 'The La Sicilia edition of Malera POS lets staff select a table, add items from the menu and send orders from the floor plan.',
    image: '/projects/la-sicilia/pos-at-the-counter-640.webp',
    imageAlt: 'Malera POS open on a laptop at the La Sicilia counter',
    links: [{ label: 'See the portfolio showcase', url: '/work/#la-sicilia' }],
  },
  websiteCase(barberProject, 'Bilingual website and appointment booking.',
    '/projects/barber-brothers/barber-brothers-cover.webp', 'Barber Brothers website and booking screens'),
  websiteCase(hixhameProject, 'Multilingual wellness website with direct appointment inquiries.',
    '/projects/hixhame-tina/hixhame-tina-case-study.webp', 'Hixhame Tina on desktop and mobile'),
  websiteCase(besianaProject, 'Photography galleries and session inquiries.',
    '/projects/besiana-photography/besiana-interface-768.webp', 'The Besiana Photography website'),
  ...additionalWebsites.map((project) => ({
    id: project.slug, name: project.name, category: project.type,
    short: project.description, description: project.description,
    image: '/projects/portfolio-editions/' + ('cover' in project ? project.cover : project.slug) + '.webp',
    imageAlt: project.alt,
    links: [{ label: 'Visit website', url: project.url }],
  })),
  {
    id: 'nisigma-onchain', name: nisigmaOnChain.name, category: 'On-chain research dashboard',
    short: 'CryptoQuant dashboard for network activity, investor behavior and capital flows.',
    description: 'Enis built Nisigma OnChain to review blockchain activity, investor behavior and capital flows alongside market conditions.',
    links: [
      { label: 'Read the dashboard case study', url: nisigmaOnChain.path },
      { label: 'Open the CryptoQuant dashboard', url: nisigmaOnChain.dashboardUrl },
    ],
  },
]

export const projectCatalog: CatalogProject[] = [...projects, ...portfolioProjects]

export function findCatalogProject(route: string) {
  if (route.startsWith('work/')) return projectCatalog.find(({ id }) => id === route.slice(5))
}
