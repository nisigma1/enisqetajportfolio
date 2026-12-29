import { biography, contact, milestones, profile, type Link } from '../content'
import { findCatalogProject } from '../portfolio-projects'
import { buildingByProject } from './exhibits'
import { localPoint, venues, type XZ } from './level'

export type Point = [number, number, number]
export type Station = {
  id: string
  venueId: string
  title: string
  label: string
  copy: string[]
  spawn: XZ
  look: Point
  eye: Point
  width: number
  height: number
  radius: number
  links?: Link[]
  launch?: string
  demoNote?: string
  artifact?: string
}

export type StationMount = {
  centre: Point
  w: number
  h: number
  yaw: number
  tilt: number
}

export type Installation = { station: Station; mount: StationMount }

/** Print, housing and camera share the front, up and right axes of the actual object. */
export function onMount(m: StationMount, right = 0, up = 0, front = 0): Point {
  const c = Math.cos(m.yaw), s = Math.sin(m.yaw)
  const depth = up * Math.sin(m.tilt) + front * Math.cos(m.tilt)
  return [
    m.centre[0] + right * c + depth * s,
    m.centre[1] + up * Math.cos(m.tilt) - front * Math.sin(m.tilt),
    m.centre[2] - right * s + depth * c,
  ]
}

function detail(chapter: string, subject: string) {
  return milestones.find((item) => item.id === chapter)!.details.find((entry) => entry.label === subject)!.text
}

type Writing = Pick<Station, 'id' | 'title' | 'label' | 'copy' | 'links' | 'launch' | 'demoNote' | 'artifact'>
type Placement = {
  centre: Point
  size: [number, number]
  spawn: [number, number]
  distance: number
  yaw?: number
  tilt?: number
  radius?: number
  eyeUp?: number
  eyeRight?: number
}
function installation(venueId: string, writing: Writing, place: Placement): Installation {
  const venue = venues.find((entry) => entry.id === venueId)!
  const [w, h] = place.size
  const mount = { centre: place.centre, w, h, yaw: place.yaw ?? 0, tilt: place.tilt ?? 0 }
  const toWorld = (p: Point): Point => {
    const ground = localPoint(venue.x, venue.z, venue.yaw, p[0], p[2])
    return [ground.x, venue.y + p[1], ground.z]
  }
  return {
    mount,
    station: {
      ...writing, venueId,
      look: toWorld(onMount(mount)),
      eye: toWorld(onMount(mount, place.eyeRight ?? 0, place.eyeUp ?? 0, place.distance)),
      spawn: localPoint(venue.x, venue.z, venue.yaw, ...place.spawn),
      width: w * 1.12, height: h * 1.14, radius: place.radius ?? 1.05,
    },
  }
}

const atelier = (writing: Writing, place: Placement) => installation('atelier', writing, place)
const storyPanels: Writing[] = [
  { id: 'bio', title: profile.name, label: 'About', copy: [profile.bio, biography.development] },
  { id: 'story/audience', title: 'Marketing', label: 'Marketing', copy: [biography.instagram, biography.comedy] },
  { id: 'story/art', title: 'Design', label: 'Design', copy: [biography.art, detail('art', 'Practice')] },
  { id: 'story/education', title: 'Education', label: 'Education', copy: [biography.studies] },
  { id: 'story/work', title: 'Current work', label: 'Work', copy: [biography.broad] },
  { id: 'story/studio', title: profile.studio, label: 'Studio', copy: [profile.studioDescription, 'Explore the products and client work displayed across the district.'] },
  { id: 'story/technology', title: 'Crypto School', label: 'Technology', copy: [detail('audience', 'Marketing'), detail('technology', 'Crypto School')] },
  { id: 'story/nisigma-onchain', title: 'Nisigma OnChain', label: 'Technology', copy: [detail('technology', 'Nisigma OnChain')] },
  { id: 'story/ai-smm', title: 'AI SMM', label: 'Technology', copy: [detail('technology', 'AI SMM')] },
  { id: 'contact', title: 'Contact', label: 'Contact', copy: [contact.description], links: [{ label: contact.label, url: contact.url }] },
]
export const atelierInstallations: Installation[] = storyPanels.map((writing,index) => {
  const back = index < 4
  const side = index < 7 ? -1 : 1
  const x = back ? -2.4 + index * 1.6 : side * 3.16
  const z = back ? -4.79 : -1.04 - ((index-4)%3)*1.45
  const yaw = back ? 0 : -side * Math.PI/2
  return atelier(writing, {
    centre: [x,1.53,z], size: [1.20,1.08], yaw,
    spawn: back ? [x,-3.66] : [side*2.03,z], distance: 1.62, radius: .82,
  })
})

export const sketchStationId = 'atelier/sketch'
const sketch = atelier({
  id: sketchStationId,
  title: 'From sketch to product',
  label: 'Atelier workbench',
  copy: ['A demonstration sketch folds into a phone showing the Barber Brothers booking website.'],
}, { centre: [0.025, 1.205, -2.39], size: [0.58, 0.53], tilt: -0.23,
  spawn: [0.025, -1.38], distance: 0.88, eyeUp: 0.10, radius: 0.61 })

export const projectInstallations: Installation[] = venues.flatMap(venue => {
  const building = buildingByProject.get(venue.id)
  if (!building) return []
  const project = findCatalogProject('work/' + building.id)!
  const z = venue.footprint[1] + .66
  return [installation(venue.id, {
    id: 'work/' + project.id, title: project.name, label: building.label,
    copy: [project.short], links: project.links, artifact: building.artifact,
  }, {
    centre: [0, 1.38, z], size: [1.70, 2.10],
    spawn: [0, z + 1.57], distance: 2.47, eyeUp: .21,
    eyeRight: building.house % 2 ? -.25 : .25, radius: .85,
  })]
})
export const stations: Station[] = [...atelierInstallations, sketch, ...projectInstallations].map(({ station }) => station)
