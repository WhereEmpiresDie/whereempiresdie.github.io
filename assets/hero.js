// Four empires burning on one horizon, drawn at low resolution and scaled up as pixel art.
{
  const canvas = document.querySelector('.hero canvas'), c = canvas.getContext('2d')
  const still = matchMedia('(prefers-reduced-motion:reduce)')
  const heroes = ['plague_doctor', 'longbowman', 'samurai', 'capsarius', 'fusilier', 'templar', 'mamluk',
    'falconer', 'drummer', 'grenadier', 'arbalist', 'shinobi', 'raider', 'janissary', 'cossack', 'teppo_gunner'].map(id => {
    const img = new Image()
    img.onload = () => paint()
    img.src = `assets/img/classes/${id}.png`
    return img
  })
  const back = document.createElement('canvas'), b = back.getContext('2d')
  let W, H, embers = []
  let seed = 7
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const box = (x, y, w, h, col) => { b.fillStyle = col; b.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h)) }
  const lights = (x, y, w, h, n) => { for (let i = 0; i < n; i++) box(x + 1 + rand() * (w - 2), y + 2 + rand() * (h - 4), 1, 2, '#ffb04f') }

  function castle(x, y, col) {
    ;[[0, 20], [9, 34], [18, 24], [27, 48], [37, 26], [46, 36], [55, 18]].forEach(([dx, h]) => {
      box(x + dx, y - h, 9, h, col)
      for (let i = 0; i < 9; i += 4) box(x + dx + i, y - h - 2, 2, 2, col)
      lights(x + dx, y - h, 9, h, 2)
    })
    box(x + 31, y - 64, 1, 16, col); box(x + 32, y - 64, 11, 5, '#c23a2b')
  }
  function hall(x, y, col) {
    for (let i = 0; i < 30; i++) box(x + 30 - i * 1.15, y - 44 + i, i * 2.3, 1, col)
    box(x + 5, y - 16, 50, 16, col)
    for (let i = 0; i < 9; i++) { box(x + 30 - i, y - 44 - i, 2, 1, col); box(x + 29 + i, y - 44 - i, 2, 1, col) }
    box(x + 26, y - 11, 8, 11, '#ffb04f'); lights(x + 6, y - 15, 48, 14, 5)
    box(x + 74, y - 40, 2, 40, col); for (let i = 0; i < 15; i++) box(x + 64, y - 36 + i, 22 - Math.abs(i - 7) / 2, 1, i % 6 < 3 ? '#a83a34' : '#d8a27a')
    for (let i = 0; i < 44; i++) { const lift = Math.pow(Math.abs(i - 22) / 22, 4) * 14; box(x + 53 + i, y - 5 - lift, 1, 5 + lift / 3, col) }
  }
  function domes(x, y, col) {
    box(x, y - 20, 70, 20, col)
    ;[[35, 17], [10, 8], [60, 8]].forEach(([cx, r]) => {
      for (let i = 0; i <= r; i++) { const w = Math.sqrt(r * r - i * i); box(x + cx - w, y - 20 - i, w * 2, 1, col) }
      box(x + cx, y - 26 - r, 1, 8, col)
    })
    ;[-7, 73].forEach(dx => {
      box(x + dx, y - 54, 5, 54, col); box(x + dx - 1, y - 46, 7, 2, col)
      for (let i = 0; i < 6; i++) box(x + dx + 2 - i / 2, y - 60 + i, 1 + i, 1, col)
      lights(x + dx, y - 40, 5, 30, 2)
    })
    lights(x, y - 18, 70, 16, 8)
  }
  function pagoda(x, y, col) {
    box(x + 24, y - 82, 1, 14, col)
    for (let i = 0; i < 5; i++) {
      const top = y - 68 + i * 14, w = 24 + i * 7, left = x + 24 - w / 2
      box(left, top, w, 3, col); box(left - 3, top - 2, 4, 2, col); box(left + w - 1, top - 2, 4, 2, col)
      box(left + 5, top + 3, w - 10, 11, col); lights(left + 6, top + 3, w - 12, 10, 2)
    }
  }
  function ridge(y, rough, col) {
    let z = 0
    for (let x = 0; x < W; x++) {
      z = z * .9 + (rand() - .5) * rough
      box(x, y + z + Math.sin(x * .03 + y) * rough, 1, H, col)
    }
  }
  function smoke(x, y) {
    for (let i = 0; i < 26; i++) {
      const w = 6 + i * 1.5
      b.globalAlpha = .56 - i * .021
      box(x + i * 1.8 - w / 2 + rand() * 5, y - i * 4, w, 3 + rand() * 3, '#141315')
    }
    b.globalAlpha = 1
  }

  function build() {
    const r = canvas.getBoundingClientRect(), scale = r.width < 700 ? 2.5 : r.width < 1100 ? 3 : 4
    W = canvas.width = back.width = Math.ceil(r.width / scale)
    H = canvas.height = back.height = Math.ceil(r.height / scale)
    seed = 7
    const sky = ['#101114', '#19191b', '#222022', '#302322', '#49241e', '#74291a', '#aa371b', '#db5c20', '#f09946']
    const horizon = H * .82
    for (let y = 0; y < H; y += 2) {
      const at = Math.min(y / horizon * (sky.length - 1), sky.length - 1.01), i = Math.floor(at)
      box(0, y, W, 2, sky[i])
      for (let x = (y / 2) % 2 * 2; at - i > .5 && x < W; x += 4) box(x, y, 2, 2, sky[i + 1])
    }
    const sun = W / 2, sy = H * .67, sr = Math.min(35, W * .16, H * .16)
    for (let y = -sr; y < sr; y++) { const w = Math.sqrt(sr * sr - y * y); box(sun - w, sy + y, w * 2, 1, '#e35526') }
    ridge(H * .74, 5, '#63271c')
    const base = H * .8, far = '#251919'
    // On narrow screens only the pair that fits stands on the horizon.
    const all = [castle, domes, hall, pagoda], n = W < 220 ? 2 : W < 340 ? 3 : 4
    const show = n === 2 ? [castle, pagoda] : n === 3 ? [castle, domes, pagoda] : all
    show.forEach((f, i) => { const x = W * (i + .5) / n - 34; smoke(x + 34, base - 46); f(x, base + 4, far) })
    ridge(H * .81, 4, far)
    // Fires along the battlements, behind the foreground ridge.
    for (let x = 0; x < W; x += 12 + Math.floor(rand() * 56)) {
      const width = 5 + Math.floor(rand() * 18), y = base + rand() * 10
      for (let i = 0; i < width; i++) {
        const h = Math.ceil(2 + rand() * Math.min(i, width - i, 6) * 2)
        box(x + i, y - h, 1, h + 12, '#a63015')
        box(x + i, y - h / 2, 1, h / 2 + 5, '#ed6722')
        if (h > 6) box(x + i, y - 2, 1, 4, '#ffb44b')
      }
    }
    ridge(H * .87, 3, '#141315')
    ridge(H * .935, 1.5, '#101011')
    embers = Array.from({ length: Math.round(W / 6) }, () => ({ x: Math.random() * W, y: Math.random() * H, v: 5 + Math.random() * 14, d: Math.random() * 6 }))
    paint()
  }
  function paint(t = 0) {
    if (!W) return
    c.imageSmoothingEnabled = false
    c.drawImage(back, 0, 0)
    const n = Math.min(heroes.length, Math.floor(W / 29)), gap = Math.min(40, W / n)
    for (let i = 0; i < n; i++) {
      const img = heroes[i]
      const x = Math.round(W / 2 + (i - (n - 1) / 2) * gap - 16), y = Math.round(H * .945 - 29)
      if (img.naturalWidth) c.drawImage(img, x, y, 32, 32)
    }
    c.fillStyle = '#fb873c'
    for (const e of embers) {
      const y = ((e.y - t * e.v) % H + H) % H
      c.fillRect(Math.round(e.x + Math.sin(t + e.d) * 4), Math.round(y), 1, y > H / 2 ? 2 : 1)
    }
  }

  let last = 0, seen = true
  function frame(now) {
    if (still.matches || !seen) return
    if (now - last > 60) { last = now; paint(now / 1000) }
    requestAnimationFrame(frame)
  }
  const start = () => requestAnimationFrame(frame)
  new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) start() }).observe(canvas)
  still.onchange = start
  new ResizeObserver(build).observe(canvas)
  start()
}
