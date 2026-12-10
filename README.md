# The Artful Dodger — Portfolio Site

Static GitHub Pages site for The Artful Dodger — anonymous electronic music.
Dark drum & bass, techno, experimental IDM. No face. No name. Just the work.

Live: https://theartfuldodgerofficial.github.io/theartfuldodger-site/

## Files

| File | What |
|---|---|
| `index.html` | The whole site: hero, Listen, Dead Reckoning, manifesto, Watch, timeline, About, Press, signup, links |
| `styles.css` | Dark/neon design system — one cyan accent, 1px borders, grain, responsive |
| `script.js` | Canvas spectrum visualizer, sticky player + interactive tracklist, glitch bursts, scroll reveals, custom cursor, Konami mode, easter eggs |
| `transmission.html` | Hidden easter-egg page (not in nav — found via console / typing "silence") |
| `assets/` | Cover art + masked avatar (JPG) |
| `audio/` | The 5 tracks that play on the page (MP3, ~23 MB total) |
| `.nojekyll` | Tells GitHub Pages to serve files as-is |

No build step. Pure HTML/CSS/JS + Google Fonts CDN. Free only.

## The player

Five Dead Reckoning tracks play right on the page through a native
`<audio>` player wired to the hero canvas visualizer — tap a tracklist row
or the hero's "Play Silence" button. No autoplay anywhere; audio only
starts on a visitor tap. The other five tracks link out to Bandcamp.

Playable on-page: Four-Oh-Four, Misdirection, Kill Switch, Hear My Call,
Silence. Files live in `audio/` — do not re-download; the released mixes
are the source of truth.

## Deploy

This repo is the working copy. The site is deployed from GitHub via the
Contents API (one commit per file) — see the deploy helper in the move
folder. Do not push directly from here without checking the deploy notes.

After an API deploy, reset this clone (`git fetch && git reset --hard
origin/main`) — the API commits replace local history.

## Updating for new releases

- New tracks: add the MP3 to `audio/`, add a `playable` row to the
  tracklist in `index.html` (`data-audio`, `data-title`, `data-num`),
  and update the JSON-LD `MusicAlbum` track list in `<head>`.
- New releases: add a card to the releases grid, update the hero drop
  line, the timeline, and the "Latest" spotlight. Remove the old release
  from the top when a newer one lands — a stale site does more harm than
  no site.
- The Bandcamp embed in the Listen section is the Metastability album
  (album=1443651471). If Dead Reckoning becomes a Bandcamp album, swap
  the embed ID and the section copy.
- Mailing list: a one-click signup form is the one missing piece — it
  needs a free Buttondown account before the `#signup` section can use a
  real form action. Until then it uses a prefilled email join.
