import {
  atelierChapters,
  atelierWorks,
  biography,
  milestones,
  profile,
} from './content'
import { projectCatalog, type CatalogProject } from './portfolio-projects'
import { buildingByProject, buildingName } from './game/exhibits'

export const escapeHtml = (value: unknown) =>
  String(value ?? '').replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return entities[character]
  })

export const externalLink = (label: string, url: string, primary = false) =>
  `<a target="_blank" rel="noopener noreferrer" class="${primary ? 'action' : 'linklike'}" href="${escapeHtml(url)}">${escapeHtml(label)}</a>`

type FolioPage = 'story' | 'bio' | 'work' | 'contact'
type Fact = keyof typeof biography

export function folioNavigation(current: FolioPage) {
  const pages: [FolioPage, string][] = [
    ['story', 'Story'],
    ['bio', 'Bio'],
    ['work', 'Projects'],
    ['contact', 'Contact'],
  ]
  const links = pages.map(([route, label]) =>
    `<a href="#/read/${route}"${route === current ? ' aria-current="page"' : ''}>${label}</a>`
  )
  return `<nav class="folio-navigation" aria-label="Portfolio pages">${links.join('')}</nav>`
}

const facts = (...keys: Fact[]) =>
  keys.map((key) => `<span data-fact="${key}">${escapeHtml(biography[key])}</span>`).join(' ')

const heading = (title: string) =>
  `<h2 id="panel-title" tabindex="-1">${escapeHtml(title)}</h2>`

function milestoneCopy(id: string, label: string) {
  const entry = milestones.find((milestone) => milestone.id === id)
  return escapeHtml(entry?.details.find((item) => item.label === label)?.text)
}

function workshopPrints() {
  const figures = atelierWorks.map((work) => `
    <figure>
      <img loading="lazy" decoding="async" src="${escapeHtml(work.image)}" alt="${escapeHtml(work.alt)}">
      <figcaption>${escapeHtml(work.title)}<small>${escapeHtml(work.credit)}</small></figcaption>
    </figure>`)
  return `<details class="fold print-fold">
    <summary>View the atelier studies</summary>
    <p>${milestoneCopy('art', 'Atelier studies')}</p>
    <div class="studio-prints">${figures.join('')}</div>
  </details>`
}

function technologyNotes() {
  const chapter = milestones.find((item) => item.id === 'technology')!
  const entries = chapter.details.map((item) =>
    `<div><dt>${escapeHtml(item.label)}</dt><dd>${escapeHtml(item.text)}</dd></div>`
  )
  return `<section class="folio-section" aria-labelledby="technology-heading">
    <h3 id="technology-heading" tabindex="-1">${escapeHtml(chapter.title)}</h3>
    <dl class="milestone-list">${entries.join('')}</dl>
  </section>`
}

function storyChapters() {
  const content = {
    audience: `<p>${facts('instagram', 'comedy')}</p><p>${milestoneCopy('audience', 'Marketing')}</p>`,
    art: `<p>${facts('art')} ${milestoneCopy('art', 'Practice')}</p>${workshopPrints()}`,
    products: `<p>${facts('studies')}</p><p>${facts('broad')}</p><p>${escapeHtml(profile.studioDescription)} ${milestoneCopy('products', 'Public portfolio')}</p>
      <a class="text-route" href="#/read/work">Browse all projects</a>`,
  }
  return atelierChapters.map(({ id, title }) =>
    `<section class="folio-section story-chapter" aria-labelledby="chapter-${id}">
      <h3 id="chapter-${id}" tabindex="-1">${escapeHtml(title)}</h3>${content[id]}
    </section>`
  ).join('') + technologyNotes()
}

export function personPage(page: 'story' | 'bio') {
  const bio = page === 'bio'
  const body = bio
    ? `<div class="short-bio" aria-label="Short biography">
        <p>${facts('instagram', 'comedy')}</p>
        <p>${facts('art', 'studies')}</p>
        <p>${facts('broad')}</p>
        <p>${escapeHtml(profile.studioDescription)}</p>
      </div>`
    : `<nav class="story-navigation" aria-label="Story chapters">${atelierChapters.map(({id,title}) =>
      `<button type="button" data-story-target="chapter-${id}">${escapeHtml(title)}</button>`).join('')}
      <button type="button" data-story-target="technology-heading">Technology</button></nav>` + storyChapters()
  return folioNavigation(page) +
    `<article class="folio-article" aria-labelledby="panel-title">
      <header class="folio-hero">
        ${heading(profile.name)}
        <p class="signature">${escapeHtml(profile.tagline)}</p>
      </header>
      <p class="person-intro">${escapeHtml(profile.bio)} ${facts('development')}</p>
      ${body}
    </article>`
}

const projectGroups = [
  { id: 'all', label: 'All projects' },
  { id: 'web', label: 'Websites' },
  { id: 'hospitality', label: 'Hospitality' },
  { id: 'tools', label: 'Tools & research' },
] as const

function projectGroup(project: CatalogProject) {
  if (['malera-pos', 'duo-bar', 'la-sicilia'].includes(project.id)) return 'hospitality'
  if (['chainlogic', 'nisigma-onchain'].includes(project.id)) return 'tools'
  return 'web'
}

export type ProjectDirectoryView = 'cases' | 'buildings'

export const projectFacadeImage = (id: string) => import.meta.env.BASE_URL + 'media/fronts/' + id + '.webp'

export function projectDirectoryCards(view: ProjectDirectoryView, canExplore: boolean) {
  const buildings = view === 'buildings'
  const projects = buildings ? projectCatalog.filter(project => buildingByProject.has(project.id)) : projectCatalog
  return projects.map((project, index) => {
    const id = escapeHtml(project.id)
    const caseUrl = '#/read/work/' + id
    const visit = buildings && canExplore
    const image = buildings ? projectFacadeImage(project.id) : project.image
    const exhibit = buildings ? buildingByProject.get(project.id) : undefined
    const title = exhibit ? buildingName(exhibit, project.name) : project.name
    return `
    <li data-project="${id}" data-project-group="${projectGroup(project)}"><a class="project-entry" href="${visit ? '#/district/' + id : caseUrl}">
      ${image ? `<img src="${escapeHtml(image)}" alt="" loading="${index < 3 ? 'eager' : 'lazy'}" decoding="async" width="320" height="180">` : '<i class="project-index-placeholder" aria-hidden="true"></i>'}
      <span class="project-index-copy"><small class="project-index-category">${escapeHtml(project.category)}</small>
        <strong>${escapeHtml(title)} <i aria-hidden="true">${visit ? '→' : '↗'}</i></strong>
        <small${visit ? ' class="project-building-action"' : ''}>${visit && exhibit ? escapeHtml(exhibit.label) + ' · Visit in 3D' : escapeHtml(project.short)}</small></span>
    </a>${visit ? `<a class="building-case-link" data-building-case href="${caseUrl}" aria-label="Read case study for ${escapeHtml(project.name)}">Read case study</a>` : ''}</li>`
  }).join('')
}

export function projectIndex() {
  return folioNavigation('work') +
    `<header class="folio-hero project-directory-hero">
      <div>${heading('Projects')}<p>${projectCatalog.length} projects across websites, hospitality software and research tools.</p>
      <a href="#/welcome" class="project-entry-return">← District entrance</a></div>
      <picture><source media="(max-width: 520px)" srcset="/media/visit-district-thumb.webp">
        <img src="/media/visit-district.webp" width="1840" height="1035" alt="" decoding="async">
      </picture>
    </header>
    <div class="project-directory-controls">
      <div class="project-view-switch" role="group" aria-label="Project view">
        <button type="button" data-project-view="cases" aria-pressed="true">Case studies</button>
        <button type="button" data-project-view="buildings" aria-pressed="false">3D buildings</button>
      </div>
      <div class="project-filters" role="group" aria-label="Filter by type">
      ${projectGroups.map(({id, label}) => `<button type="button" data-project-filter="${id}" aria-pressed="${id === 'all'}">${escapeHtml(label)}</button>`).join('')}
    </div>${projectSearch()}</div><ul class="project-index" data-directory-view="cases">${projectDirectoryCards('cases', false)}</ul>`
}

export function projectSearch() {
  return '<div class="project-search"><label for="project-search">Find a project <kbd aria-hidden="true">/</kbd></label>' +
    '<input id="project-search" type="search" aria-keyshortcuts="/" autocomplete="off" placeholder="Search by name or type">' +
    '<p id="project-search-status" role="status" hidden></p></div>'
}

export function projectPage(project: CatalogProject, canExplore: boolean) {
  const index = projectCatalog.indexOf(project)
  const canTry = buildingByProject.has(project.id)
  const neighbour = (offset: number, label: string) => {
    const next = projectCatalog[index + offset]
    return next ? `<a href="#/read/work/${escapeHtml(next.id)}"><small>${label}</small><strong>${escapeHtml(next.name)}</strong></a>` : ''
  }
  const caseNotes = [
    { label: 'The need', text: project.details?.find((item) => item.label === 'Idea')?.text },
    { label: 'What was built', text: project.details?.find((item) => item.label === 'Build')?.text },
    { label: 'My contribution', text: project.role },
  ].filter((item) => item.text).map((item) =>
    `<div><dt>${escapeHtml(item.label)}</dt><dd>${escapeHtml(item.text)}</dd></div>`
  )
  const material = (project.details ?? []).filter((item) =>
    !['Idea', 'Build'].includes(item.label)
  ).map((item) => `<dt>${escapeHtml(item.label)}</dt><dd>${escapeHtml(item.text)}</dd>`).join('')
  const collaborators = project.collaborators?.length
    ? `<dt>Collaborators</dt><dd>${escapeHtml(project.collaborators.join(', '))}</dd>`
    : ''
  const release = project.released
    ? `<dt>Release</dt><dd>${escapeHtml(project.released)}</dd>`
    : ''
  const links = project.links.map((link, index) =>
    externalLink(link.label, link.url, index === 0)
  ).join('')
  return folioNavigation('work') +
    `<article class="folio-article" aria-labelledby="panel-title">
      <div class="case-hero">
      <header class="folio-hero">
        <p class="case-category">${escapeHtml(project.category)}</p>
        ${heading(project.name)}
        <p>${escapeHtml(project.description)}</p>
        ${project.launch ? `<p class="case-category">${escapeHtml(project.launch)}</p>` : ''}
      </header>
      <div class="links project-links" aria-label="Project links">
        ${canTry ? `<button type="button" class="case-demo-trigger" data-project-demo="${escapeHtml(project.id)}" aria-expanded="false" aria-controls="project-demo">Try demo</button>` : ''}
        ${links}
      </div>
      ${project.image ? `<figure class="product-figure">
        <img src="${escapeHtml(project.image)}" decoding="async" alt="${escapeHtml(project.imageAlt)}">
        ${project.caption || project.imageCredit ? `<figcaption><span>${escapeHtml(project.caption)}</span><small>${escapeHtml(project.imageCredit)}</small></figcaption>` : ''}
      </figure>` : ''}
      </div>
      ${canTry ? '<section class="project-demo case-demo" id="project-demo" aria-label="Project demonstration" hidden></section>' : ''}
      ${caseNotes.length ? `<dl class="case-notes">${caseNotes.join('')}</dl>` : ''}
      ${canExplore ? `<a class="case-district-link" href="#/district/${escapeHtml(project.id)}">
        <img src="${escapeHtml(projectFacadeImage(project.id))}" alt="" width="320" height="180" loading="lazy" decoding="async">
        <span>Visit in 3D</span><span aria-hidden="true">→</span>
      </a>` : ''}
      ${material || collaborators || release ? `<details class="fold"><summary>Project notes</summary><dl>${material}${collaborators}${release}</dl></details>` : ''}
      <nav class="case-pagination" aria-label="Browse projects">${neighbour(-1, 'Previous project')}<a class="case-index-link" href="#/read/work">All projects</a>${neighbour(1, 'Next project')}</nav>
    </article>`
}
