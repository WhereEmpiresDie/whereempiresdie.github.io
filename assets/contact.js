// The landing page contact form. It posts to the Worker in contact-worker/.
{
  const ENDPOINT = 'https://contact.whereempiresdie.com/'
  const SITEKEY = '0x4AAAAAAG7qXyGLnqllvjgW'
  const form = document.querySelector('#contact form')
  const status = form.querySelector('[role=status]'), button = form.querySelector('button')
  let widget = null, token = ''

  const say = (text, bad) => { status.textContent = text; status.classList.toggle('bad', !!bad) }

  // The spam check loads only when someone gets near the form.
  new IntersectionObserver((entries, seen) => {
    if (!entries.some(e => e.isIntersecting)) return
    seen.disconnect()
    const script = document.createElement('script')
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.onload = () => {
      widget = turnstile.render(form.querySelector('.check'), {
        sitekey: SITEKEY, theme: 'dark', size: 'flexible',
        callback: t => { token = t },
        'expired-callback': () => { token = '' },
        'error-callback': () => { token = '' },
      })
    }
    script.onerror = () => say('The spam check could not load. You can still email us at the address shown here.', true)
    document.head.append(script)
  }, { rootMargin: '600px' }).observe(form)

  form.addEventListener('submit', async event => {
    event.preventDefault()
    if (!token) return say('The spam check is still running. Try again in a moment.', true)
    button.disabled = true
    say('Sending…')
    try {
      const response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), token }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      form.reset()
      say('Sent. Thank you for writing in.')
    } catch (error) {
      say(error instanceof TypeError || error instanceof SyntaxError || !error.message
        ? 'The message could not be sent. Check your connection, or email us instead.' : error.message, true)
    }
    // Each check works once, so get a fresh one for the next try.
    token = ''
    if (widget !== null) turnstile.reset(widget)
    button.disabled = false
  })
}
