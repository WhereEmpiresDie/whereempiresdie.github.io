import { DurableObject } from 'cloudflare:workers'
import stages from '../roadmap/roadmap.json'

const ids = new Set(Object.values(stages).flat().flatMap(item =>
  [item.id, ...(item.options || []).map(option => option.id)]))

export class Poll extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.sql = ctx.storage.sql
    this.sql.exec('CREATE TABLE IF NOT EXISTS votes (item TEXT, voter TEXT, PRIMARY KEY(item, voter))')
  }

  tally(voter, method, id) {
    if (method === 'PUT') this.sql.exec('INSERT OR IGNORE INTO votes VALUES (?, ?)', id, voter)
    if (method === 'DELETE') this.sql.exec('DELETE FROM votes WHERE item = ? AND voter = ?', id, voter)
    const results = Object.fromEntries([...ids].map(key => [key, { count: 0, voted: false }]))
    for (const row of this.sql.exec('SELECT item, COUNT(*) AS total, MAX(voter = ?) AS mine FROM votes GROUP BY item', voter)) {
      if (ids.has(row.item)) results[row.item] = { count: row.total, voted: !!row.mine }
    }
    return results
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const local = ['localhost', '127.0.0.1'].includes(url.hostname)
    const origin = request.headers.get('Origin')
    const allowed = local ? ['http://127.0.0.1:8000', 'http://localhost:8000'] : ['https://whereempiresdie.com']
    if (!allowed.includes(origin)) return new Response(null, { status: 403 })
    const headers = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Allow-Methods': 'GET, PUT, DELETE',
      'Cache-Control': 'private, no-store',
    }
    const empty = status => new Response(null, { status, headers })
    const method = request.method
    if (method === 'OPTIONS') return empty(204)
    const id = url.pathname.slice(1)
    if (method === 'GET' ? id !== '' : !['PUT', 'DELETE'].includes(method) || !ids.has(id)) return empty(404)
    const key = request.headers.get('CF-Connecting-IP') || 'local'
    if (!(await env.LIMITER.limit({ key })).success) return empty(429)

    let voter = request.headers.get('Cookie')?.match(/(?:^|; )roadmap_voter=([a-f0-9-]{36})(?:;|$)/)?.[1]
    if (!voter) {
      if (method !== 'GET') return empty(401)
      voter = crypto.randomUUID()
      headers['Set-Cookie'] = 'roadmap_voter=' + voter + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000' + (local ? '' : '; Secure')
    }
    const poll = env.POLL.getByName('roadmap')
    return Response.json(await poll.tally(voter, method, id), { headers })
  }
}
