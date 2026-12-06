export type VenueMotion = (
  time: number,
  dt: number,
  player: { x: number; z: number },
  reduced: boolean,
  active: number,
  sincePress: number,
  sketchProgress?: number,
) => void
