export const exhibitRooms = {
  'service-hall': [
    ['malera-pos', 'Checkout terminal', 'terminal', '#b67d42'],
    ['duo-bar', 'Bar order counter', 'counter', '#996452'],
    ['la-sicilia', 'Restaurant table', 'table', '#9e6950'],
  ],
  'gallery-court': [
    ['besiana-photography', 'Photography lightbox', 'lightbox', '#6d807d'],
    ['leonita-bajrami', 'Painting easel', 'easel', '#945c4e'],
  ],
  'design-house': [
    ['alvento', 'Ventilated façade sample', 'facade', '#64786b'],
    ['gramoz-shala', 'Engineering workbench', 'workbench', '#977b46'],
    ['albion-selmanaj', 'Finance desk', 'ledger', '#556f60'],
  ],
  'client-studios': [
    ['barber-brothers', 'Barber chair and mirror', 'chair', '#596e76'],
    ['hixhame-tina', 'Appointment reception', 'reception', '#8b6b81'],
  ],
  'digital-pavilion': [
    ['besastore', 'Fashion display rail', 'rack', '#7e655b'],
    ['nisigma-onchain', 'On-chain research terminal', 'chart', '#455c72'],
  ],
} as const

export type Exhibit = typeof exhibitRooms[keyof typeof exhibitRooms][number]

export function exhibitsIn(room: string): readonly Exhibit[] {
  return exhibitRooms[room as keyof typeof exhibitRooms] ?? []
}
