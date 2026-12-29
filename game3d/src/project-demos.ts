import { escapeHtml as esc } from './folio'
import { buildingByProject, type Exhibit } from './game/exhibits'

type Card = { choice: string; title: string; lines: string[]; image?: string; tone?: string; material?: string }
type ExhibitDemo = { lead: string; cards: Card[] }
const images = '/projects/portfolio-editions/'
const demo = (lead: string, ...cards: Card[]): ExhibitDemo => ({ lead, cards })

const demos: Record<Exhibit['id'], ExhibitDemo> = {
  'malera-pos': demo('Build a sample order from the counter.'),
  'duo-bar': demo('Select an area on the illustrated floor plan.'),
  'la-sicilia': demo('Follow a sample food ticket through the restaurant.',
    { choice: 'Seat guests', title: 'Table 4', lines: ['Main dining room', '2 guests', 'Ready for the menu'], tone: '#a7654c' },
    { choice: 'Read ticket', title: 'Sample kitchen ticket', lines: ['1 × Margherita', '1 × Seasonal salad', 'Table 4'], tone: '#c7a36d' },
    { choice: 'Review table', title: 'Table summary', lines: ['2 items', 'Kitchen ticket reviewed', 'Ready for service'], tone: '#759687' }),
  'barber-brothers': demo('Choose a service and time to preview an appointment.'),
  'hixhame-tina': demo('Compare the labels visitors see when choosing a language.',
    { choice: 'Shqip', title: 'Faqja në shqip', lines: ['Ballina', 'Rreth nesh', 'Kontakt'], tone: '#966c74' },
    { choice: 'English', title: 'English navigation', lines: ['Home', 'About', 'Contact'], tone: '#788895' },
    { choice: 'Deutsch', title: 'Deutsche Navigation', lines: ['Startseite', 'Über uns', 'Kontakt'], tone: '#859376' }),
  'besiana-photography': demo('Swap between the public website and its gallery layout.',
    { choice: 'Website', title: 'Photography website', lines: ['Besiana Photography'], image: '/projects/besiana-photography/besiana-interface-768.webp' },
    { choice: 'Portrait', title: 'Portrait selection', lines: ['Besiana Photography'], image: '/projects/besiana-photography/besiana-authentic-portrait-480.webp' },
    { choice: 'Couple', title: 'Couple selection', lines: ['Besiana Photography'], image: '/projects/besiana-photography/besiana-authentic-couple-480.webp' }),
  'leonita-bajrami': demo('Compare the artist’s landing page and exhibition grid.',
    { choice: 'Opening', title: 'Artist landing page', lines: ['Artist introduction'], image: images + 'leonita-bajrami.webp' },
    { choice: 'Gallery', title: 'Exhibition on mobile', lines: ['Artwork catalogue'], image: images + 'leonita-bajrami-gallery-mobile.webp' }),
  'alvento': demo('Compare the project’s material samples in the showroom.',
    { choice: 'Mineral plaster', title: 'Mineral finish', lines: ['Silicate texture', 'Warm neutral', 'Exterior field'], material: 'plaster-diff-512.webp' },
    { choice: 'Metal', title: 'Folded cladding', lines: ['Vertical joints', 'Cool slate', 'Façade accents'], tone: '#7d8f9a' },
    { choice: 'Stone', title: 'Stone cladding', lines: ['Large panels', 'Light aggregate', 'Plinth and reveal'], material: 'quarry-diff-512.webp' }),
  'gramoz-shala': demo('Inspect the engineering portfolio at two screen sizes.',
    { choice: 'Desktop', title: 'Desktop project layout', lines: ['Engineering portfolio'], image: images + 'gramoz-shala-hero.webp' },
    { choice: 'Mobile', title: 'Mobile project layout', lines: ['Engineering portfolio'], image: images + 'gramoz-shala-hero-mobile.webp' }),
  'chainlogic': demo('Read the status of two fictional document records.',
    { choice: 'Original', title: 'Document CL-204', lines: ['Revision 01', 'Sample registration found', 'Record and revision agree'], tone: '#7ca295' },
    { choice: 'Copy', title: 'Document CL-204', lines: ['Revision 02', 'Sample registration on file is revision 01', 'Revision mismatch'], tone: '#bf9675' }),
  'albion-selmanaj': demo('Compare the published profile and its responsive layout.',
    { choice: 'Desktop', title: 'Desktop website', lines: ['Public profile and article navigation'], image: images + 'albion-selmanaj.webp' },
    { choice: 'Mobile', title: 'Mobile website', lines: ['Single-column reading layout'], image: images + 'albion-selmanaj-mobile.webp' }),
  'besastore': demo('Compare the storefront and its catalogue on a phone.',
    { choice: 'Storefront', title: 'BesaStore homepage', lines: ['Secondhand fashion'], image: images + 'besastore-home.webp' },
    { choice: 'Catalogue', title: 'Mobile catalogue', lines: ['Product cards and browsing'], image: images + 'besastore-mobile.webp' }),
  'nisigma-onchain': demo('Switch between definitions from the project’s research interface.',
    { choice: 'Activity', title: 'Network activity', lines: ['Transactions', 'Active addresses', 'Network usage'], tone: '#8497b5' },
    { choice: 'Behavior', title: 'Address behavior', lines: ['Address cohorts', 'Time ranges', 'Activity changes'], tone: '#937ca6' },
    { choice: 'Flows', title: 'Capital flows', lines: ['Aggregate movements', 'Inflow and outflow views', 'Historical comparison'], tone: '#759791' }),
}

const receiptItems = [
  { name: 'Espresso', price: 150 },
  { name: 'Croissant', price: 240 },
  { name: 'Orange juice', price: 320 },
] as const
const priceLabel = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' })
const euros = (cents: number) => priceLabel.format(cents / 100)

function renderReceipt(slot: HTMLElement) {
  slot.innerHTML = `
    <div class="demo-receipt">
      <fieldset class="demo-items"><legend>Add a sample item</legend>
        ${receiptItems.map(({ name, price }, i) => `
          <div class="receipt-row">
            <span>${esc(name)} <small>${euros(price)}</small></span>
            <button type="button" data-quantity="${i},-1" aria-label="Remove ${esc(name)}" disabled>−</button>
            <output data-item="${i}">0</output>
            <button type="button" data-quantity="${i},1" aria-label="Add ${esc(name)}">+</button>
          </div>`).join('')}
      </fieldset>
      <div class="sample-ticket" aria-live="polite" aria-atomic="true">
        <span>Sample receipt</span><output data-total>€0.00</output>
      </div>
    </div>`
  const counts = Array.from(receiptItems, () => 0)
  slot.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-quantity]')
    if (!button || !slot.contains(button)) return
    const [index, increment] = button.dataset.quantity!.split(',').map(Number)
    if (!(index in counts)) return
    counts[index] = Math.max(0, Math.min(9, counts[index] + increment))
    const less = slot.querySelector<HTMLButtonElement>('[data-quantity="' + index + ',-1"]')!
    const more = slot.querySelector<HTMLButtonElement>('[data-quantity="' + index + ',1"]')!
    less.disabled = counts[index] === 0
    more.disabled = counts[index] === 9
    if (button.disabled) (button === less ? more : less).focus()
    slot.querySelector<HTMLOutputElement>('[data-item="' + index + '"]')!.value = String(counts[index])
    slot.querySelector<HTMLOutputElement>('[data-total]')!.value =
      euros(receiptItems.reduce((sum, item, i) => sum + item.price * counts[i], 0))
  })
}

function renderSeatingPlan(slot: HTMLElement) {
  const areas = [
    { name: 'Entrance', detail: 'The entrance opens to a clear walkway leading to both seating areas.' },
    { name: 'Inside', detail: 'The indoor tables have space between them for a direct service path.' },
    { name: 'Terrace', detail: 'The terrace has its own zone, so tables stay easy to find.' },
  ]
  slot.innerHTML = `<div class="demo-floorplan" role="group" aria-label="Illustrated floor plan">
    ${areas.map(({name}, i) => `<button type="button" data-zone="${i}" aria-pressed="${i===0}"><span>${esc(name)}</span>
    <i aria-hidden="true"></i></button>`).join('')}</div><p class="demo-selection" aria-live="polite">${esc(areas[0].detail)}</p>`
  const buttons = Array.from(slot.querySelectorAll<HTMLButtonElement>('[data-zone]'))
  const detail = slot.querySelector<HTMLElement>('.demo-selection')!
  for (const [index, button] of buttons.entries()) button.addEventListener('click', () => {
    detail.textContent = areas[index].detail
    for (const item of buttons) item.setAttribute('aria-pressed', String(item === button))
  })
}

function renderBooking(slot: HTMLElement) {
  slot.innerHTML = `<div class="demo-booking">
    <fieldset><legend>Service</legend><div class="demo-choices">
      <label><input type="radio" name="demo-service" value="Haircut" checked><span>Haircut</span></label>
      <label><input type="radio" name="demo-service" value="Beard trim"><span>Beard trim</span></label>
      <label><input type="radio" name="demo-service" value="Haircut and beard trim"><span>Both</span></label>
    </div></fieldset>
    <fieldset><legend>Sample time</legend><div class="demo-choices">
      ${['14:40','15:20','16:00'].map((time, index) => `<label><input type="radio" name="demo-time" value="${time}"
        ${index===0?'checked':''}><span>${time}</span></label>`).join('')}
    </div></fieldset>
    <output class="demo-selection" aria-live="polite"></output></div>`
  const output = slot.querySelector('output')!
  const update = () => {
    const service = slot.querySelector<HTMLInputElement>('[name=demo-service]:checked')!
    const time = slot.querySelector<HTMLInputElement>('[name=demo-time]:checked')!
    output.value = `${service.value} · Thursday at ${time.value}`
  }
  slot.addEventListener('change', update)
  update()
}

function renderCards(slot: HTMLElement, cards: readonly Card[]) {
  const buttons = cards.map(({ choice }, index) =>
    `<button type="button" data-demo-page="${index}" aria-pressed="${index === 0}">${esc(choice)}</button>`).join('')
  slot.innerHTML = `<div class="demo-switch" role="group" aria-label="Exhibit views">${buttons}</div>
    <figure class="demo-card" aria-live="polite" aria-atomic="true"></figure>`
  const panel = slot.querySelector<HTMLElement>('.demo-card')!
  const change = (index: number) => {
    const card = cards[index]
    if (!card) return
    for (const button of slot.querySelectorAll<HTMLButtonElement>('[data-demo-page]'))
      button.setAttribute('aria-pressed', String(Number(button.dataset.demoPage) === index))
    panel.classList.toggle('with-image', !!(card.image || card.material))
    const picture = card.image ? `<img src="${esc(card.image)}" alt="${esc(card.title)}" decoding="async">` : ''
    const material = card.material ? `<img class="demo-material" src="${import.meta.env.BASE_URL}materials/${esc(card.material)}" alt="${esc(card.title)} texture" decoding="async">` : ''
    const swatch = card.tone ? `<span class="demo-surface" style="--demo-tone:${esc(card.tone)}" aria-hidden="true"></span>` : ''
    panel.innerHTML = picture + material + swatch + `<figcaption><strong>${esc(card.title)}</strong>
      <ul>${card.lines.map(line => '<li>' + esc(line) + '</li>').join('')}</ul></figcaption>`
  }
  change(0)
  slot.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-demo-page]')
    if (button && slot.contains(button)) change(Number(button.dataset.demoPage))
  })
}

export function mountProjectDemo(target: HTMLElement, projectId: string) {
  const building = buildingByProject.get(projectId)
  if (!building) return
  const item = demos[building.id]
  target.innerHTML = `<header><h3 tabindex="-1">${esc(building.artifact)}</h3><p>${esc(item.lead)}</p></header><div class="demo-content"></div>`
  const slot = target.querySelector<HTMLElement>('.demo-content')!
  if (projectId === 'malera-pos') renderReceipt(slot)
  else if (projectId === 'duo-bar') renderSeatingPlan(slot)
  else if (projectId === 'barber-brothers') renderBooking(slot)
  else renderCards(slot, item.cards)
  target.hidden = false
  target.dataset.demoMounted = 'true'
}
