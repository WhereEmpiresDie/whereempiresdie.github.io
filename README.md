# Where Empires Die website

The public site at https://whereempiresdie.com: home page, devlog, roadmap and wiki. Plain HTML, CSS and JavaScript with no build step, made for GitHub Pages.

Preview it with `python3 -m http.server 8000` and open http://localhost:8000.

## Steam link
Paste the store link into `steam` in `site.js`. Every "Coming to Steam" label becomes a working button.

## Devlog
Add posts to `devlog/posts.json`. `image` and `imageAlt` are optional, and each string in `body` is a paragraph.

```json
[
  {
    "id": "first-post",
    "date": "2027-01-15",
    "title": "First post",
    "image": "../assets/img/play.webp",
    "imageAlt": "What the picture shows",
    "body": ["First paragraph.", "Second paragraph."]
  }
]
```

## Roadmap
Add items to `now`, `next` or `later` in `roadmap/roadmap.json`. `text` is optional.

```json
{ "now": [{ "title": "Feature name", "text": "One sentence about it." }], "next": [], "later": [] }
```

## Contact form
The form on the landing page posts to `contact-worker/worker.js`, a Cloudflare Worker named `contact-form` at contact.whereempiresdie.com. It checks the message, runs a Turnstile spam check and emails the support inbox. Mail to `support@whereempiresdie.com` goes through the same Worker (`support.js`), which passes it on as coming from that address, with the sender's name shown and Reply-To set to them. If that fails, it forwards the original.

Pushing this repo does **not** update the Worker. Deploy changes to it separately in Cloudflare, keeping its bindings: `EMAIL`, `INBOX`, `TURNSTILE_SECRET` and `LIMITER` (3 messages a minute per visitor).

## Wiki
`wiki/data.js`, `wiki/rooms/` and `assets/img/classes/` are generated from the game, so don't edit them by hand. To refresh them after a balance or content change:

1. In the game repo: `godot --headless --path . --script tools/wiki/build.gd`
2. Here: `node tools/sync-wiki.mjs <game repo>/docs/Where-Empires-Die.html`

`wiki/index.html` is the wiki's page and code. It started as `tools/wiki/template.html` in the game repo and is now maintained here.

## Fonts
Jacquard 24, Alegreya and Alegreya Sans, all under the SIL Open Font License 1.1.
