const refresh = document.querySelector('#refresh')
const all = document.querySelector('#all')
const statusMessage = document.querySelector('[role=status]')
const copyIcon = all.querySelector('svg').cloneNode(true)

const overview = document.querySelector('main > dl')
const details = document.querySelector('details dl')

function field(label, icon, source, list = overview) {
  const row = document.createElement('div')
  row.innerHTML = `
    <dt><svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg>${label}</dt>
    <dd><span></span><button aria-label="Copy ${label}" title="Copy ${label}"></button></dd>`
  const value = row.querySelector('span')
  const button = row.querySelector('button')
  button.append(copyIcon.cloneNode(true))
  button.onclick = () => copy(button, value.textContent)
  list.append(row)
  return { label, value, button, source }
}

function screenAspectRatio() {
  const { width, height } = screen
  if (!width || !height) return 'Unavailable'

  let a = width
  let b = height
  while (b) [a, b] = [b, a % b]
  const x = width / a
  const y = height / a
  // Use the conventional display name for 8:5 and its portrait equivalent.
  if (x === 8 && y === 5) return '16:10'
  if (x === 5 && y === 8) return '10:16'
  if (Math.max(x, y) < 100) return `${x}:${y}`

  // Scaled screens can produce unwieldy fractions. Keep orientation visible.
  return width > height
    ? `≈ ${(width / height).toFixed(2)}:1`
    : `≈ 1:${(height / width).toFixed(2)}`
}

const fields = [
  field('Screen (CSS pixels)', '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4m-4 0h8"/>',
    () => `${screen.width} × ${screen.height}`),
  field('Screen aspect ratio', '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 12v3h3m6-6h3v3"/>',
    screenAspectRatio),
  field('Viewport size', '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 9h20M6 6.5h.1m3 0h.1"/>',
    () => `${innerWidth} × ${innerHeight}`),
  field('Pixel ratio', '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
    () => `${Number(devicePixelRatio.toFixed(3))}×`),
  field('Public IP address', '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M2.5 12h19"/>', 'ip'),
  field('IP location (approx.)', '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>', 'location'),
  field('Time zone', '<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
    () => Intl.DateTimeFormat().resolvedOptions().timeZone),
  field('Language', '<path d="M2 5h12M8 2v3m4 0c-1 6-5 10-10 12M5 9q2 4 6 6m1 6 5-12 5 12m-8-4h6"/>',
    () => navigator.language),
  field('Network', '<path d="M12 8v4M5 16v-4h14v4"/><rect x="9" y="2" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="16" y="16" width="6" height="6" rx="1"/>', 'network', details),
  field('Protocol', '<path d="M3 7h18l-4-4M21 17H3l4 4"/>', 'httpProtocol', details),
  field('TLS version', '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3"/>', 'tlsVersion', details),
  field('User agent', '<path d="m8 7-5 5 5 5m8-10 5 5-5 5M14 4l-4 16"/>', () => navigator.userAgent, details)
]

async function update() {
  refresh.disabled = all.disabled = true
  const updated = document.querySelector('#updated')
  updated.textContent = 'Refreshing…'
  const time = new Date().toLocaleTimeString()
  for (const { source, value, button } of fields) {
    if (typeof source === 'function') {
      value.textContent = source()
    } else {
      value.textContent = 'Checking…'
      button.disabled = true
    }
  }

  let data = {}
  try {
    const response = await fetch('/api/ip', { cache: 'no-store', signal: AbortSignal.timeout(5000) })
    if (response.ok) data = await response.json()
  } catch {
    // Local measurements remain usable offline.
  }
  for (const { source, value, button } of fields) {
    if (typeof source !== 'string') continue
    const result = data?.[source]
    value.textContent = result || 'Unavailable'
    button.disabled = !result
  }
  updated.textContent = 'Updated ' + time
  statusMessage.textContent = updated.textContent
  refresh.disabled = all.disabled = false
}

const timers = new WeakMap()
async function copy(button, text) {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    window.prompt('Select and copy the text', text)
    return
  }
  statusMessage.textContent = 'Copied to clipboard'
  clearTimeout(timers.get(button))
  button.classList.add('copied')
  button.querySelector('svg').innerHTML = '<path d="m4 12 5 5L20 6"/>'
  if (button === all) button.querySelector('span').textContent = 'Copied'
  timers.set(button, setTimeout(() => {
    button.classList.remove('copied')
    button.querySelector('svg').replaceWith(copyIcon.cloneNode(true))
    if (button === all) button.querySelector('span').textContent = 'Copy all'
  }, 1500))
}

all.onclick = () => copy(all, fields.map(({ label, value }) => label + ': ' + value.textContent).join('\n'))
refresh.onclick = update
update()
