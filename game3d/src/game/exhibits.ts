// House numbers refer to the permanent footprints in houses.ts.
export const projectBuildings = [
  { id: 'chainlogic', house: 8, label: 'Document verification lab', kind: 'verification', accent: '#596f87', wall: '#adb8be', wood: '#887d6c', icon: 'digital-pavilion' },
  { id: 'malera-pos', house: 2, label: 'Checkout showroom', kind: 'terminal', accent: '#6f846e', wall: '#a9aa91', wood: '#ab8961', icon: 'service-hall' },
  { id: 'duo-bar', house: 10, label: 'Bar order counter', kind: 'counter', accent: '#966857', wall: '#977a6c', wood: '#956849', icon: 'service-hall' },
  { id: 'la-sicilia', house: 14, label: 'Restaurant service room', kind: 'table', accent: '#9d6c53', wall: '#b7a089', wood: '#9b7755', icon: 'service-hall' },
  { id: 'besiana-photography', house: 4, label: 'Photography studio', kind: 'lightbox', accent: '#6e8984', wall: '#b5b3a5', wood: '#a48a6a', icon: 'eye' },
  { id: 'leonita-bajrami', house: 5, label: 'Painting gallery', kind: 'easel', accent: '#a26759', wall: '#c6b6a3', wood: '#a3815f', icon: 'eye' },
  { id: 'alvento', house: 7, label: 'Façade material showroom', kind: 'facade', accent: '#718476', wall: '#a4a59a', wood: '#aa9b73', icon: 'design-house' },
  { id: 'gramoz-shala', house: 6, label: 'Engineering workshop', kind: 'workbench', accent: '#9d8752', wall: '#a5a797', wood: '#a9906c', icon: 'design-house' },
  { id: 'albion-selmanaj', house: 1, label: 'Finance office', kind: 'ledger', accent: '#617c6b', wall: '#a8ac99', wood: '#886b52', icon: 'design-house' },
  { id: 'barber-brothers', house: 9, label: 'Barbershop', kind: 'chair', accent: '#5f7b81', wall: '#9b9f96', wood: '#917359', icon: 'client-studios' },
  { id: 'hixhame-tina', house: 13, label: 'Appointment reception', kind: 'reception', accent: '#96788c', wall: '#c6aaa9', wood: '#ae8978', icon: 'client-studios' },
  { id: 'besastore', house: 3, label: 'Secondhand fashion shop', kind: 'rack', accent: '#896b61', wall: '#b6a088', wood: '#aa8565', icon: 'digital-pavilion' },
  { id: 'nisigma-onchain', house: 0, label: 'On-chain research lab', kind: 'chart', accent: '#5c758c', wall: '#9daab0', wood: '#85908a', icon: 'digital-pavilion' },
] as const
export type Exhibit = typeof projectBuildings[number]

export const buildingByHouse = new Map<number, Exhibit>(projectBuildings.map(building => [building.house, building]))
export const buildingByProject = new Map<string, Exhibit>(projectBuildings.map(building => [building.id, building]))
