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
Add items to `now`, `next` or `later` in `roadmap/roadmap.json`. Each feature and each entry in its optional `options` list needs a unique, permanent URL-safe `id` and a `title`. Keep IDs when moving or renaming ideas so their votes carry over. Feature descriptions go in `text`.

Voting uses a separate Cloudflare Worker at votes.whereempiresdie.com. Its SQLite Durable Object stores one vote per idea per anonymous browser cookie. Selecting an option also votes for its parent feature. Removing a feature vote clears all its options for that voter. Removing an individual option leaves the feature selected. Clearing cookies or switching browsers gives a visitor a new identity.

For local voting, run `python3 -m http.server 8000` here and `npx wrangler dev --local` in `roadmap-worker/`. Open http://127.0.0.1:8000/roadmap/. Run `node roadmap-worker/test.mjs` to check the local API.

Deploy the Worker with `npx wrangler deploy` from `roadmap-worker/` before publishing the site to GitHub Pages. Repeat when adding or removing IDs because the Worker imports the roadmap at build time. The contact Worker is independent.

## Contact form
The form on the landing page posts to `contact-worker/worker.js`, a Cloudflare Worker named `contact-form` at contact.whereempiresdie.com. It checks the message, runs a Turnstile spam check and emails the support inbox. `support@whereempiresdie.com` is forwarded by Cloudflare Email Routing.

Pushing this repo does **not** update the Worker. Deploy changes to it separately in Cloudflare, keeping its bindings: `EMAIL`, `INBOX`, `TURNSTILE_SECRET` and `LIMITER` (3 messages a minute per visitor).

## Wiki
`wiki/data.js`, `wiki/rooms/` and `assets/img/classes/` are generated from the game, so don't edit them by hand. To refresh them after a balance or content change:

1. In the game repo: `godot --headless --path . --script tools/wiki/build.gd`
2. Here: `node tools/sync-wiki.mjs <game repo>/docs/Where-Empires-Die.html`

`wiki/index.html` is the wiki's page and code. It started as `tools/wiki/template.html` in the game repo and is now maintained here.

## Fonts
Jacquard 24, Alegreya and Alegreya Sans, all under the SIL Open Font License 1.1.
