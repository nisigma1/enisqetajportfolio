// House numbers refer to the permanent footprints in houses.ts.
export const projectBuildings = [
  { id: 'chainlogic', house: 8, label: 'Document verification lab', kind: 'verification', artifact: 'Document desk', accent: '#596f87', wall: '#adb8be', wood: '#887d6c', icon: 'digital-pavilion' },
  { id: 'malera-pos', house: 10, place: 'Hospitality Lab', label: 'Point-of-sale demonstration lab', kind: 'terminal', artifact: 'Checkout terminal', accent: '#6f846e', wall: '#a9aa91', wood: '#ab8961', icon: 'service-hall' },
  { id: 'duo-bar', house: 2, label: 'Coffee bar', kind: 'counter', artifact: 'Floor plan', accent: '#966857', wall: '#977a6c', wood: '#956849', icon: 'service-hall' },
  { id: 'la-sicilia', house: 14, label: 'Pizzeria', kind: 'table', artifact: 'Table service', accent: '#9d6c53', wall: '#b7a089', wood: '#9b7755', icon: 'service-hall' },
  { id: 'besiana-photography', house: 4, label: 'Photography studio', kind: 'lightbox', artifact: 'Lightbox', accent: '#6e8984', wall: '#b5b3a5', wood: '#a48a6a', icon: 'eye' },
  { id: 'leonita-bajrami', house: 5, label: 'Painting gallery', kind: 'easel', artifact: 'Gallery easel', accent: '#a26759', wall: '#c6b6a3', wood: '#a3815f', icon: 'eye' },
  { id: 'alvento', house: 7, label: 'Façade material showroom', kind: 'facade', artifact: 'Façade samples', accent: '#718476', wall: '#a4a59a', wood: '#aa9b73', icon: 'design-house' },
  { id: 'gramoz-shala', house: 6, label: 'Engineering workshop', kind: 'workbench', artifact: 'Engineering workbench', accent: '#9d8752', wall: '#a5a797', wood: '#a9906c', icon: 'design-house' },
  { id: 'albion-selmanaj', house: 1, label: 'Finance office', kind: 'ledger', artifact: 'Publication desk', accent: '#617c6b', wall: '#a8ac99', wood: '#886b52', icon: 'design-house' },
  { id: 'barber-brothers', house: 9, label: 'Barbershop', kind: 'chair', artifact: 'Booking tablet', accent: '#5f7b81', wall: '#9b9f96', wood: '#917359', icon: 'client-studios' },
  { id: 'hixhame-tina', house: 13, label: 'Appointment reception', kind: 'reception', artifact: 'Language desk', accent: '#96788c', wall: '#c6aaa9', wood: '#ae8978', icon: 'client-studios' },
  { id: 'besastore', house: 3, label: 'Secondhand fashion shop', kind: 'rack', artifact: 'Catalogue rack', accent: '#896b61', wall: '#b6a088', wood: '#aa8565', icon: 'digital-pavilion' },
  { id: 'nisigma-onchain', house: 0, label: 'On-chain research lab', kind: 'chart', artifact: 'Research display', accent: '#5c758c', wall: '#9daab0', wood: '#85908a', icon: 'digital-pavilion' },
] as const
export type Exhibit = typeof projectBuildings[number]

export function buildingName(building: Exhibit, projectName: string) {
  return 'place' in building ? building.place : projectName
}

export const buildingByHouse = new Map<number, Exhibit>(projectBuildings.map(building => [building.house, building]))
export const buildingByProject = new Map<string, Exhibit>(projectBuildings.map(building => [building.id, building]))
