const places = {
  district: { title: 'Canal Quarter', note: 'Start at Lantern Square', alt: 'The canal promenade and its row of project buildings' },
  checkout: { title: 'Malera POS', note: 'Try a sample order at the checkout terminal', alt: 'The explorer outside the Malera POS showroom', venue: 'malera-pos' },
  gallery: { title: 'Leonita Bajrami', note: 'Browse the artwork on the gallery easel', alt: 'The explorer at the door of Leonita Bajrami’s gallery', venue: 'leonita-bajrami' },
  lab: { title: 'ChainLogic', note: 'Compare two sample records at the document desk', alt: 'The explorer outside the blue entrance to the ChainLogic lab', venue: 'chainlogic' },
} as const

export function initEntry(section: HTMLElement) {
  const photo = section.querySelector('picture')!
  const image = photo.querySelector('img')!
  const mobile = photo.querySelector('source')!
  const title = section.querySelector('[data-preview-title]')!
  const note = section.querySelector('[data-preview-note]')!
  const entry = section.querySelector<HTMLAnchorElement>('[data-open-world]')!
  const label = entry.firstChild!
  const buttons = Array.from(section.querySelectorAll<HTMLButtonElement>('[data-entry-stop]'))
  const media = import.meta.env.BASE_URL + 'media/'
  let selected: keyof typeof places = 'district'
  let revision = 0

  for (const button of buttons) button.addEventListener('click', () => {
    const name = button.dataset.entryStop as keyof typeof places
    if (name === selected) return
    selected = name
    const token = ++revision
    const place = places[name]
    const imagePath = media + 'visit-' + name + '.webp'
    const portrait = name === 'district' ? media + 'visit-district-portrait.webp' : imagePath
    const next = new Image()
    for (const item of buttons) item.setAttribute('aria-pressed', String(item === button))
    title.textContent = place.title
    note.textContent = place.note
    entry.hash = 'venue' in place ? '/district/' + place.venue : '/district'
    label.textContent = name === 'district' ? 'Explore in 3D ' : 'Visit in 3D '
    next.src = matchMedia(mobile.media).matches ? portrait : imagePath
    void next.decode().then(() => {
      if (token !== revision) return
      image.src = imagePath
      mobile.srcset = portrait
      image.alt = place.alt
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
        image.animate([{ opacity: .62 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' })
    }).catch(() => {})
  })
}
