import { exhibitsIn } from './exhibits'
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
  icon: venue.id === 'gallery-court' ? 'eye' : venue.id,
  color: venue.color,
  summary: venue.id === 'atelier'
    ? 'Visit Enis’s atelier, sketch workbench and studio reception.'
    : exhibitsIn(venue.id).length + ' interactive project exhibits',
  position: venue.spawn,
  roof: localPoint(venue.x, venue.z, venue.yaw, 0, venue.id === 'gallery-court' ? 0 : -1.65),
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
  const station = stations.find(
    (s) =>
      s.venueId === id &&
      s.id === stop,
  )
  if (station) return atlasArrival(venue, station)
}
