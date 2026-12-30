# Dialogue with Dipeeka: podcast website

The finished website is in `docs/`. It is plain HTML, CSS and JavaScript, so any host can serve it.

## Preview

```
npm start
```

Then open http://localhost:4321. Needs Node 18 or newer; there is nothing to install.

## Put it online

- **GitHub Pages:** Settings > Pages > Deploy from a branch > `main`, folder `/docs`.
- **cPanel or other hosting:** upload everything inside `docs/` to the site folder.

Episode pages use the same addresses as the previous WordPress site, so existing links keep working once this replaces it at podcast.cmcpros.in.

## Add an episode

1. Save the 16:9 cover as `docs/assets/img/ep-16.webp` (1600 x 900) and `ep-16-s.webp` (640 x 360), and a transparent guest cut-out as `guest-16.webp`.
2. Copy a line in `src/episodes.json` and edit it. `yt` is the YouTube video ID, `sec` the length in seconds. In `hook`, wrap words in `*stars*` for bold and `!marks!` for the red keyword. Add `"featured": true` to show it under Most popular.
3. Run `npm run build` and commit.

The highest episode number becomes the latest episode automatically. Phone number, social links and the public address are at the top of `src/build.mjs`.

## Files

- `src/episodes.json`: all episode content
- `src/build.mjs`: page templates, writes the HTML in `docs/` (do not edit that HTML by hand)
- `docs/assets/css/style.css`, `docs/assets/js/main.js`: design and interactions

Uses GSAP, ScrollTrigger and Lenis, bundled locally. Font: Poppins (OFL).

## New episodes are added automatically

`.github/workflows/new-episodes.yml` checks the YouTube channel every Monday, Wednesday and Friday at 8:17 pm India time. A new upload of 20 minutes or more, that is not a trailer, becomes the next episode: `src/sync.mjs` writes it to `src/episodes.json`, saves its thumbnail, rebuilds the site and pushes.

- Check right away: GitHub → Actions → "Check YouTube for new episodes" → Run workflow. On a computer: `npm run sync`.
- Edit an added episode (guest, role, headline, category): change its line in `src/episodes.json`, then `npm run build`. The check never changes episodes that are already listed. In `hook`, `*words*` are highlighted and `!word!` is red.
- Keep a video off the site: add its YouTube ID to `IGNORE` in `src/sync.mjs`.
- Guest cover: a new episode uses its thumbnail. Add a cut-out as `docs/assets/img/guest-NN.webp` and rebuild to get the portrait style.
