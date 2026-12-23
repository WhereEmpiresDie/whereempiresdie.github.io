import assert from 'node:assert/strict'
import stages from '../roadmap/roadmap.json' with { type: 'json' }

const items = Object.values(stages).flat()
const ids = items.flatMap(item => [item.id, ...(item.options || []).map(o => o.id)])
assert.equal(new Set(ids).size, ids.length)
for (const id of ids) assert.match(id, /^[a-z0-9-]+$/)

const origin = 'http://127.0.0.1:8000'
function request(cookie, method = 'GET', id = '') {
  return fetch('http://127.0.0.1:8787/' + id, { method, headers: { origin, cookie } })
}
const first = await request('')
const cookie = first.headers.get('set-cookie').split(';')[0]
const before = await first.json()
const parent = items.find(item => item.options?.length)
const feature = parent.id
const [choice, sibling] = parent.options.map(option => option.id)
assert.equal((await request('', 'PUT', feature)).status, 401)
assert.equal((await request(cookie, 'PUT', 'unknown-id')).status, 404)
try {
  await request(cookie, 'PUT', choice)
  const both = await (await request(cookie, 'PUT', choice)).json()
  const other = await (await request('')).json()
  for (const id of [feature, choice]) {
    assert.deepEqual(both[id], { count: before[id].count + 1, voted: true })
    assert.deepEqual(other[id], { count: both[id].count, voted: false })
  }
  const multiple = await (await request(cookie, 'PUT', sibling)).json()
  assert.deepEqual(multiple[feature], both[feature])
  assert.equal(multiple[sibling].voted, true)
  const single = await (await request(cookie, 'DELETE', choice)).json()
  assert.deepEqual(single[choice], before[choice])
  assert.deepEqual(single[sibling], multiple[sibling])
  const none = await (await request(cookie, 'DELETE', sibling)).json()
  assert.deepEqual(none[feature], both[feature])
  await request(cookie, 'PUT', sibling)
  await request(cookie, 'PUT', choice)
  const removed = await (await request(cookie, 'DELETE', feature)).json()
  assert.deepEqual(removed, before)
  const direct = await (await request(cookie, 'PUT', feature)).json()
  assert.deepEqual(direct[feature], both[feature])
  assert.deepEqual(direct[choice], before[choice])
} finally {
  for (const id of [feature, choice, sibling]) await request(cookie, 'DELETE', id)
}
console.log('Roadmap voting passed')
