// Receives the contact form on whereempiresdie.com and emails it to the support inbox.
// Runs as the Cloudflare Worker "contact-form" at contact.whereempiresdie.com.
// The inbox address and the Turnstile secret are Worker bindings, so neither is in this public repo.
import { email } from './support.js'

const ORIGINS = ['https://whereempiresdie.com']
const TOPICS = { bug: 'Bug report', feature: 'Feature idea', feedback: 'Feedback', account: 'Account help', press: 'Press or business', other: 'Other' }
const MAX_BODY = 20000

const oneLine = s => s.replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').trim()

export default {
  email,
  async fetch(request, env) {
    const origin = request.headers.get('Origin')
    const allowed = ORIGINS.includes(origin)
    const headers = allowed ? {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'POST',
      'Access-Control-Allow-Headers': 'Content-Type',
      Vary: 'Origin',
    } : {}
    const reply = (status, error) => Response.json(error ? { error } : { ok: true }, { status, headers })

    if (!allowed) return reply(403, 'This form only works on whereempiresdie.com.')
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    if (request.method !== 'POST') return reply(405, 'Use the form on whereempiresdie.com.')

    const ip = request.headers.get('CF-Connecting-IP') || 'unknown'
    if (!(await env.LIMITER.limit({ key: ip })).success) return reply(429, 'Too many messages. Wait a minute and try again.')

    let data
    try {
      const raw = await request.text()
      if (raw.length > MAX_BODY) return reply(413, 'That message is too long.')
      data = JSON.parse(raw)
    } catch {
      return reply(400, 'The message could not be read.')
    }
    const text = key => typeof data?.[key] === 'string' ? data[key].trim() : ''
    const topic = Object.hasOwn(TOPICS, text('topic')) ? TOPICS[text('topic')] : null
    const subject = oneLine(text('subject')), message = text('message'), email = text('email')
    if (!topic) return reply(400, 'Choose what your message is about.')
    if (!subject || subject.length > 120) return reply(400, 'Add a short summary of up to 120 characters.')
    if (message.length < 10 || message.length > 5000) return reply(400, 'Write a message of 10 to 5,000 characters.')
    if (email && (email.length > 200 || !/^[^\s@<>,;:"]+@[^\s@<>,;:"]+\.[^\s@<>,;:"]+$/.test(email))) return reply(400, 'Check your email address.')

    const check = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: text('token'), remoteip: ip }),
    }).then(r => r.json()).catch(() => ({ success: false }))
    if (!check.success) return reply(403, 'The spam check did not pass. Reload the page and try again.')

    try {
      await env.EMAIL.send({
        to: env.INBOX,
        from: { email: 'form@whereempiresdie.com', name: 'Where Empires Die' },
        ...(email && { replyTo: email }),
        subject: `[${topic}] ${subject}`,
        text: `${message}\n\n--\nTopic: ${topic}\nReply to: ${email || 'not given'}\nSent from the form on whereempiresdie.com`,
      })
    } catch (e) {
      console.error('send failed', e.code, e.message)
      return reply(502, 'The message could not be sent. Email support@whereempiresdie.com instead.')
    }
    return reply(200)
  },
}
