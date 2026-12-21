import { buildingByProject } from './exhibits'
import { findCatalogProject } from '../portfolio-projects'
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
export const mapDestinations: AtlasPlace[] = venues.map((venue) => ({
  id: venue.id,
  venue,
  name: venue.place,
  icon: buildingByProject.get(venue.id)?.icon ?? 'atelier',
  color: venue.color,
  summary: venue.id === 'atelier'
    ? 'Visit Enis’s atelier, sketch workbench and studio reception.'
    : findCatalogProject('work/' + venue.id)!.short,
  position: venue.spawn,
  roof: venue.house === undefined ? localPoint(venue.x,venue.z,venue.yaw,0,-1.65) : venue,
}))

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
      (station ? '/' + station.id : ''),
  }
}

export function resolveArrival(route: string) {
  if (!route.startsWith('district/')) return
  const [, id, ...parts] = route.split('/')
  if ((id === 'enis-home' || id === 'freskim-home') && !parts.length) return {
    venue: undefined,
    station: undefined,
    label: freskimHouseName,
    position: houseEntrance(freskimHouse, 1.75),
    heading: districtHouses[freskimHouse][5],
    hash: '#/district/enis-home',
  }
  const formerVenues: Record<string,string> = {
    'service-hall': 'malera-pos', 'gallery-court': 'besiana-photography',
    'design-house': 'alvento', 'client-studios': 'barber-brothers', 'digital-pavilion': 'besastore',
  }
  const legacy = Object.hasOwn(formerVenues,id)
    ? (parts[0] === 'work' ? parts[1] : formerVenues[id])
    : undefined
  const venue = venues.find((place) => place.id === (legacy ?? id))
  if (!venue) return
  if (!parts.length) return atlasArrival(venue)
  const stop = parts.join('/')
  const station = stations.find(
    (s) =>
      s.venueId === id &&
      s.id === stop,
  )
  if (station) return atlasArrival(venue, station)
}
