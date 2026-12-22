const api = ['localhost', '127.0.0.1'].includes(location.hostname)
  ? 'http://' + location.hostname + ':8787/'
  : 'https://votes.whereempiresdie.com/'
const status = document.querySelector('#status')
const buttons = new Map()

function voteButton(item, option = false) {
  const button = document.createElement('button')
  const count = document.createElement('span')
  button.hidden = true
  button.append(option ? item.title : 'Vote', count)
  button.setAttribute('aria-label', 'Vote for ' + item.title)
  buttons.set(item.id, { button, count, item, option })
  button.onclick = () => update(button.getAttribute('aria-pressed') === 'true' ? 'DELETE' : 'PUT', item.id)
  return button
}

function feature(item) {
  const li = document.createElement('li')
  const description = document.createElement('div')
  const title = document.createElement('h3')
  title.textContent = item.title
  description.append(title)
  if (item.text) {
    const text = document.createElement('p')
    text.textContent = item.text
    description.append(text)
  }
  li.append(description, voteButton(item))
  if (item.options?.length) {
    const options = document.createElement('div')
    options.className = 'options'
    options.setAttribute('role', 'group')
    options.setAttribute('aria-label', item.title)
    options.append(...item.options.map(choice => voteButton(choice, true)))
    li.append(options)
  }
  return li
}

async function update(method = 'GET', id = '') {
  for (const { button } of buttons.values()) button.disabled = true
  status.textContent = ''
  let message = 'Voting is temporarily unavailable.'
  try {
    const response = await fetch(api + id, { method, credentials: 'include', signal: AbortSignal.timeout(10000) })
    if (response.status === 401) message = 'Allow cookies to vote.'
    if (response.status === 429) message = 'Please wait a minute before voting again.'
    if (!response.ok) throw new Error()
    const results = await response.json()
    for (const [key, { button, count, item, option }] of buttons) {
      const result = results[key]
      if (!result) continue
      button.hidden = false
      button.disabled = false
      button.setAttribute('aria-pressed', result.voted)
      button.firstChild.data = (result.voted ? '✓ ' : '') + (option ? item.title : result.voted ? 'Voted' : 'Vote')
      count.textContent = result.count
      button.setAttribute('aria-label', 'Vote for ' + item.title + ', ' + result.count + (result.count === 1 ? ' vote' : ' votes'))
    }
    document.querySelector('#instructions').hidden = false
  } catch {
    if (!document.querySelector('.roadmap-stages button:not([hidden])')) return
    const retry = document.createElement('button')
    retry.textContent = 'Reload votes'
    retry.onclick = () => update()
    status.append(message + ' ', retry)
    if (id) buttons.get(id).button.closest('li').append(status)
  }
}

async function load() {
  const response = await fetch('roadmap.json?v=2', { cache: 'no-cache' })
  const stages = await response.json()
  for (const section of document.querySelectorAll('.roadmap-stages details')) {
    const items = stages[section.id]
    const list = section.querySelector('ul')
    section.open = items.length > 0 || location.hash === '#' + section.id
    if (items.length) list.append(...items.map(feature))
    else list.innerHTML = '<li class="none">Nothing posted yet.</li>'
  }
  status.textContent = ''
  if (buttons.size) await update()
}

load().catch(() => { status.textContent = 'Couldn’t load the roadmap. Please refresh the page.' })
