// Mail to support@whereempiresdie.com is passed on as coming from that address, with the
// sender's name and address shown and Reply-To set to them. Bodies and attachments are untouched.
import { EmailMessage } from 'cloudflare:email'

const SUPPORT = 'support@whereempiresdie.com'
const KEEP = ['subject', 'date', 'message-id', 'in-reply-to', 'references', 'mime-version', 'content-type', 'content-transfer-encoding', 'content-language']
const ADDRESS = /[^\s<>()",;:@\[\]\\]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/

const bytes = text => Uint8Array.from(text, c => c.charCodeAt(0))
const addressIn = value => (value.match(/<([^<>]*)>/)?.[1] ?? value).match(ADDRESS)?.[0]

// The sender's name, safe to put in a header. It can arrive plain, quoted, as raw UTF-8 or as an encoded word.
function nameWords(from) {
  const name = from.includes('<') ? from.slice(0, from.indexOf('<')).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim() : ''
  if (/^(=\?[\w-]+\?[bq]\?[^?\s]*\?=\s*)+$/i.test(name)) return name.trim() + ' '
  const plain = name.replace(/["\\<>]/g, '').trim()
  if (!/[\u0080-\u00ff]/.test(plain)) return plain ? `"${plain.slice(0, 60)}" ` : ''
  const short = [...new TextDecoder().decode(bytes(plain))].slice(0, 11).join('')
  return `=?UTF-8?B?${btoa(String.fromCharCode(...new TextEncoder().encode(short)))}?= `
}

// Takes the raw message as one character per byte. Returns null when it should be forwarded as it is.
export function relabel(raw, inbox) {
  const end = raw.match(/\r?\n\r?\n/)
  if (!end) return null
  const fields = raw.slice(0, end.index).split(/\r?\n(?![ \t])/).map(line => {
    const colon = line.indexOf(':')
    return { name: line.slice(0, colon).trim().toLowerCase(), value: line.slice(colon + 1).trim(), line }
  })
  const first = name => fields.find(f => f.name === name)?.value ?? ''
  // Cloudflare adds its own check first. A likely forgery must not be dressed up as support mail.
  if (/^mx\.cloudflare\.net\b[\s\S]*\bdmarc=fail/i.test(first('authentication-results'))) return null
  const sender = addressIn(first('from'))
  if (!sender || !first('message-id')) return null
  const headers = [
    `From: ${nameWords(first('from'))}"(${sender})"\r\n <${SUPPORT}>`,
    `To: <${inbox}>`,
    `Reply-To: <${addressIn(first('reply-to')) || sender}>`,
    ...KEEP.map(name => fields.find(f => f.name === name)?.line.replace(/\r?\n/g, '\r\n')).filter(Boolean),
  ]
  return headers.join('\r\n') + '\r\n\r\n' + raw.slice(end.index + end[0].length)
}

export async function email(message, env) {
  try {
    const data = new Uint8Array(await new Response(message.raw).arrayBuffer())
    let raw = ''
    for (let i = 0; i < data.length; i += 8192) raw += String.fromCharCode(...data.subarray(i, i + 8192))
    const mail = relabel(raw, env.INBOX)
    if (mail) {
      await env.EMAIL.send(new EmailMessage(SUPPORT, env.INBOX, new Response(bytes(mail)).body))
      return
    }
  } catch (e) {
    console.error('relabel failed, forwarding instead', e.code, e.message)
  }
  await message.forward(env.INBOX)
}
