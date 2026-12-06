import { biography, contact, milestones, profile, projects, type Link } from '../content'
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

type Writing = Pick<Station, 'id' | 'title' | 'label' | 'copy' | 'links' | 'launch' | 'demoNote'>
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
export const atelierInstallations: Installation[] = [
  atelier({ id: 'bio', title: profile.name, label: 'Atelier nameplate', copy: [profile.bio, biography.development] },
    { centre: [-1.50, 1.41, 0.382], size: [0.77, 1.02], spawn: [-1.34, 2.32], distance: 1.53, radius: 1.60 }),
  atelier({ id: 'story/audience', title: 'Audience', label: 'Desk phone', copy: [biography.instagram, biography.comedy] },
    { centre: [-0.74, 1.111, -2.13], size: [0.091, 0.182], tilt: -0.22,
      spawn: [-0.66, -1.57], distance: 0.248, radius: 0.83 }),
  atelier({ id: 'story/art', title: 'Art', label: 'Sketchbook', copy: [biography.art, detail('art', 'Practice')] },
    { centre: [-0.335, 1.096, -2.54], size: [0.26, 0.335], tilt: -1.08,
      spawn: [-1.29, -2.58], distance: 0.45, radius: 1.00 }),
  atelier({ id: 'story/education', title: 'Education', label: 'Study notebook', copy: [biography.studies] },
    { centre: [2.91, 1.226, -3.57], size: [0.406, 0.57], yaw: -Math.PI / 2, tilt: -0.15,
      spawn: [1.98, -3.65], distance: 0.79, radius: 1.04 }),
  atelier({ id: 'story/work', title: 'Current work', label: 'Editorial copy desk', copy: [biography.broad] },
    { centre: [-2.13, 1.146, -4.49], size: [0.54, 0.57], tilt: -0.19,
      spawn: [-1.91, -3.61], distance: 0.80, radius: 1.01 }),
  atelier({ id: 'story/studio', title: profile.studio, label: 'Product workbench', copy: [profile.studioDescription, biography.vrapo] },
    { centre: [0.655, 1.164, -2.16], size: [0.416, 0.322], tilt: -0.20,
      spawn: [0.75, -1.34], distance: 0.59, radius: 0.92 }),
  ...[
    { id: 'story/technology', title: 'Crypto Albanian',
      copy: [detail('audience', 'Crypto Albanian'), detail('technology', 'BCA')] },
    { id: 'story/qubic', title: 'Qubic', copy: [detail('technology', 'Qubic')] },
    { id: 'story/hackathon', title: '“Coolab”', copy: [detail('technology', 'Hackathon')] },
  ].map((entry, index) => {
    const x = (index - 1) * 0.81
    return atelier({ ...entry, label: 'Field notes' },
      { centre: [x, 1.17, -4.48], size: [0.49, 0.64], tilt: -0.22,
        spawn: [x, -3.25], distance: 0.89, radius: 1.02 })
  }),
  atelier({ id: 'contact', title: 'Contact', label: 'Studio reception', copy: [contact.description],
    links: [{ label: contact.label, url: contact.url }] },
    { centre: [1.67, 1.31, -1.07], size: [0.735, 0.60], yaw: -0.64, tilt: -0.23,
      // Stand beside the desk, beyond the aperture and clear of the jamb.
      spawn: [0.52, -0.82], distance: 0.79, radius: 0.82 }),
]

export const sketchStationId = 'atelier/sketch'
const sketch = atelier({
  id: sketchStationId,
  title: 'From sketch to product',
  label: 'Atelier workbench',
  copy: ['A demonstration sketch folds into a phone showing Vrapo’s official product preview.'],
}, { centre: [0.025, 1.205, -2.39], size: [0.58, 0.53], tilt: -0.23,
  spawn: [0.025, -1.38], distance: 0.88, eyeUp: 0.10, radius: 0.61 })

const productPlacements: Record<string, Placement> = {
  vrapo: { centre: [0, 1.53, 0.16], size: [3.4, 1.87],
    spawn: [0, 2.2], distance: 3.05, eyeUp: .22, radius: 1.9 },
  novrix: { centre: [-0.89, 1.35, -3.40], size: [0.94, 0.76], tilt: -0.09,
    spawn: [-0.22, -1.31], distance: 1.71, eyeUp: 0.10, eyeRight: -0.13, radius: 1.9 },
  'radio-fontana': { centre: [-0.96, 1.30, -3.20], size: [0.87, 0.71], tilt: -0.13,
    spawn: [0, -1.31], distance: 1.66, eyeUp: 0.09, eyeRight: -0.09, radius: 1.9 },
  'bleje-pronen': { centre: [-1.21, 1.29, -3.31], size: [0.93, 0.73], tilt: -0.17,
    spawn: [0, -1.31], distance: 1.73, eyeUp: 0.12, eyeRight: -0.07, radius: 1.9 },
  'fast-food-friends': { centre: [0.59, 1.43, 0.41], size: [0.74, 0.61], tilt: -0.10,
    spawn: [0.24, 1.37], distance: 1.66, eyeUp: 0.11, eyeRight: 0.05, radius: 1.62 },
}
export const projectInstallations: Installation[] = projects.map((project) => (
  installation(project.id, {
    id: 'work/' + project.id, title: project.name, label: project.category,
    copy: [project.short, ...(project.role ? [project.role] : [])], links: project.links,
    launch: project.launch, demoNote: project.id === 'vrapo' ? project.caption : undefined,
  }, productPlacements[project.id])
))
export const stations: Station[] = [...atelierInstallations, sketch, ...projectInstallations].map((entry) => entry.station)
