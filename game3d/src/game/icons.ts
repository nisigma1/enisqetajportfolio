const forms: Record<string, string> = {
  origin:
    '<path d="M3 17.2 12 3l9 14.2-9-4.5z" fill="currentColor" stroke="none"/><path d="m3 20.8 9-4.6 9 4.6" stroke-width="2.3"/>',
  settings: '<path d="M4 6h16M4 12h16M4 18h16M8 4v4m7 2v4m-5 2v4"/>',
  next: '<path d="m10 6 6 6-6 6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  map: '<path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15"/>',
  help: '<circle cx="12" cy="12" r="8.8"/><path d="M9.5 9a2.55 2.55 0 1 1 4.4 1.8C12.7 11.7 12 12.1 12 14m0 2.2v.2"/>',
  muted: '<path d="m3 9 4 0 5-4v14l-5-4H3zM16 9l5 6m0-6-5 6"/>',
  sound:
    '<path d="M3 9h4l5-4v14l-5-4H3zM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  marker:
    '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  mouse:
    '<rect x="6" y="2.5" width="12" height="19" rx="6"/><path d="M12 3v6"/>',
  jump: '<path d="M4 20h16M12 16V4m-5 5 5-5 5 5"/>',
  hand: '<path d="M8 12V7a1.3 1.3 0 1 1 2.6 0v4-6a1.3 1.3 0 0 1 2.6 0v6-5a1.25 1.25 0 0 1 2.5 0v5-3a1.2 1.2 0 0 1 2.4 0v6c0 4-2 7-6 7-3 0-4.2-1-6-4l-2-4c-.6-1.6 1-2.6 2.1-1.5L8 14z"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  novrix:
    '<path d="M3 15h18M4.5 14a7.5 7.5 0 0 1 15 0M6 15v5h12v-5m-6-9V3m3 3 2-2"/>',
  'radio-fontana':
    '<path d="m8 21 4-13 4 13M9 17h6M7 5a7 7 0 0 0 0 9m10-9a7 7 0 0 1 0 9M4 2a11 11 0 0 0 0 15M20 2a11 11 0 0 1 0 15"/><circle cx="12" cy="8" r="1.6"/>',
  'bleje-pronen':
    '<path d="m2 11 7-7 7 7M4 10v11h10V10m0 2 3-3 5 5m-2-2v9h-5M8 21v-6h3v6"/>',
  'fast-food-friends':
    '<path d="M4 11a8 6 0 0 1 16 0Zm0 4 4 1 4-2 4 2 4-1M4 19h16M8 8h.1m4-1h.1m4 1h.1"/>',
  vrapo: '<circle cx="18" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><path d="M16 5H9a3.5 3.5 0 0 0 0 7h6a3.5 3.5 0 0 1 0 7H7"/>',
  atelier: '<path d="M4 20h16M7 18l5-14 5 14M6 10h12v5H6zm6 5v5"/>',
  book: '<path d="M3 5c3-1 6 0 9 2 3-2 6-3 9-2v14c-3-1-6 0-9 2-3-2-6-3-9-2zM12 7v14"/>',
  home: '<path d="M3 11 12 3l9 8M5 10v10h5v-6h4v6h5V10"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
}
export const icon = (name: string) =>
  '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
  (forms[name] ?? '') +
  '</svg>'
export function fillIcons(root: ParentNode = document) {
  for (const node of root.querySelectorAll<HTMLElement>('[data-icon]'))
    node.innerHTML = icon(node.dataset.icon!)
}
