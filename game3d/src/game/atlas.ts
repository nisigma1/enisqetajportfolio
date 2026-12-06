import { projects } from '../content'
import { localPoint, venues, type Venue, type XZ } from './level'
import { stations, type Station } from './stations'
import { districtHouses, freskimHouse, freskimHouseName, houseEntrance } from './houses'

export const storyStops = stations.filter((station) =>
  station.id.startsWith('story/'),
)
export type AtlasPlace = {
  id: string
  venue: Venue
  name: string
  icon: string
  color: string
  summary: string
  position: XZ
  roof: XZ
}
export const mapDestinations: AtlasPlace[] = venues.map((venue) => {
  const project = projects.find((item) => item.id === venue.id)
  return {
    id: project ? 'work/' + project.id : 'atelier',
    venue,
    name: project ? project.name : venue.place,
    icon: venue.id,
    color: venue.color,
    summary: project
      ? project.short
      : 'Visit Enis’s house on Lantern Square and discover the story, sketch and studio reception next door.',
    position: venue.spawn,
    roof: localPoint(
      venue.x,
      venue.z,
      venue.yaw,
      0,
      venue.id === 'vrapo' ? 0 : venue.id === 'fast-food-friends' ? -0.8 : -2.15,
    ),
  }
})

export function atlasArrival(venue: Venue, station?: Station) {
  return {
    venue,
    station,
    label: station?.title ?? venue.place,
    position: station?.spawn ?? venue.spawn,
    heading: station
      ? Math.atan2(
          station.spawn.x - station.look[0],
          station.spawn.z - station.look[2],
        )
      : venue.yaw,
    hash:
      '#/district/' +
      venue.id +
      (station ? '/' + (venue.id === 'atelier' ? station.id : 'exhibit') : ''),
  }
}

export function resolveArrival(route: string) {
  if (!route.startsWith('district/')) return
  const [, id, ...parts] = route.split('/')
  if (id === 'freskim-home' && !parts.length) return {
    venue: undefined,
    station: undefined,
    label: freskimHouseName,
    position: houseEntrance(freskimHouse, 1.75),
    heading: districtHouses[freskimHouse][5],
    hash: '#/district/freskim-home',
  }
  const venue = venues.find((place) => place.id === id)
  if (!venue) return
  if (!parts.length) return atlasArrival(venue)
  const stop = parts.join('/')
  if (id !== 'atelier' && stop !== 'exhibit') return
  const station = stations.find(
    (s) =>
      s.venueId === id &&
      (id === 'atelier' ? s.id === stop : s.id === 'work/' + id),
  )
  if (station) return atlasArrival(venue, station)
}
