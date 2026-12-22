// Site settings. This is the only file to edit when the Steam page goes live.
const SITE = {
  // Paste the full store link, e.g. 'https://store.steampowered.com/app/123456/Where_Empires_Die/'
  steam: '',
}

{
  const live = /^https:\/\/store\.steampowered\.com\//.test(SITE.steam)
  for (const el of document.querySelectorAll('[data-steam]')) {
    if (live) {
      el.href = SITE.steam
      el.textContent = el.dataset.steam
    } else {
      el.removeAttribute('href')
      el.textContent = 'Coming to Steam'
    }
  }
}
