// Generates the finished site in /docs from episodes.json. No dependencies.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';

const SITE = 'https://podcast.cmcpros.in'; // public address, used for share previews and the sitemap
const PHONE = { href: 'tel:+919678398869', label: '+91 96783 98869' };
const LINKS = {
  youtube: 'https://www.youtube.com/channel/UCuOsXCY3xVcMX5qCCul9QQg',
  spotify: 'https://spotify.link/y3aoUey1IXb',
  instagram: 'https://www.instagram.com/podcast_dwd',
};
const CATS = {
  'business-current-affairs': 'Business & Current Affairs',
  'wealth-finance': 'Wealth & Finance',
  fitness: 'Fitness',
  entertainment: 'Entertainment',
  travel: 'Travel',
  'food-and-drinks': 'Food & Drinks',
};

const out = new URL('../docs/', import.meta.url);
const episodes = JSON.parse(readFileSync(new URL('./episodes.json', import.meta.url), 'utf8')).sort((a, b) => b.n - a.n);
const latest = episodes[0];
const who = (e) => e.guest || 'Dialogue with Dipeeka';
const hasCutout = (e) => existsSync(new URL(`assets/img/guest-${pad(e.n)}.webp`, out));
// Version tag from the file's content, so browsers fetch a new copy after every change.
const ver = (f) => `${f}?v=${createHash('md5').update(readFileSync(new URL(f, out))).digest('hex').slice(0, 8)}`;

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pad = (n) => String(n).padStart(2, '0');
const runtime = (s) => { const m = Math.round(s / 60); return m >= 60 ? `${Math.floor(m / 60)} hr ${m % 60} min` : `${m} min`; };
const hook = (h) => esc(h).replace(/\*(.+?)\*/g, '<b>$1</b>').replace(/!(.+?)!/g, '<em>$1</em>');
const plain = (h) => h.replace(/[*!]/g, '');
const cats = (e) => e.cats.map((c) => esc(CATS[c])).join(', ');
const icon = (id) => `<svg class="i" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

// Mega menu under "Episodes": every episode, newest first.
const mega = (root) => `<div class="mega" id="mega" role="region" aria-label="All episodes">
    <div class="mega-in">
      <div class="mega-show">
        <button class="mega-img" data-play="${latest.n}" aria-label="Play episode ${latest.n}"><span class="dot">${icon('play')}</span></button>
        <div class="mega-text">
          <p class="mega-meta">Episode ${latest.n}, ${runtime(latest.sec)}</p>
          <p class="mega-hook">${hook(latest.hook)}</p>
          <p class="mega-who">${esc(who(latest))}</p>
          <p class="mega-act"><button class="btn" data-play="${latest.n}">${icon('play')}Play</button><a class="btn" href="${root}${latest.slug}/">Episode page</a></p>
        </div>
      </div>
      <div class="mega-main">
        <button class="mega-back">${icon('arrow')}Menu</button>
        <div class="mega-tabs" role="group" aria-label="Filter episodes by category"><button data-mcat="all" aria-pressed="true">All ${episodes.length}</button>${Object.entries(CATS).filter(([k]) => episodes.some((e) => e.cats.includes(k))).map(([k, v]) => `<button data-mcat="${k}" aria-pressed="false">${esc(v)}</button>`).join('')}</div>
        <div class="mega-scroll" data-lenis-prevent>
          <ul class="mega-list"><li class="mega-glide" aria-hidden="true"></li>${episodes.map((e) => `
            <li class="mi" data-n="${e.n}" data-cats="${e.cats.join(' ')}" data-meta="Episode ${e.n}, ${runtime(e.sec)}" data-hook="${esc(hook(e.hook))}"><button class="mi-play" data-play="${e.n}" aria-label="Play episode ${e.n}"><img data-src="${root}assets/img/ep-${pad(e.n)}-s.webp" width="640" height="360" alt=""><span class="mi-n">${pad(e.n)}</span><span class="mi-dot">${icon('play')}</span></button><a href="${root}${e.slug}/"><strong>${esc(who(e))}</strong><span>${esc(plain(e.hook))}</span></a></li>`).join('')}
          </ul>
        </div>
      </div>
    </div>
  </div>`;

const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
<symbol id="i-play" viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></symbol>
<symbol id="i-arrow" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol>
<symbol id="i-save" viewBox="0 0 24 24"><path d="M6 4h12v16l-6-4.5L6 20z" fill="var(--fill,none)" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></symbol>
<symbol id="i-share" viewBox="0 0 24 24"><path d="M12 15V4M8 7.5 12 3.5l4 4M5 13v7h14v-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>
<symbol id="i-close" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></symbol>
<symbol id="i-mini" viewBox="0 0 24 24"><path d="M3 5h18v14H3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 12h6v4h-6z" fill="currentColor"/></symbol>
<symbol id="i-search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>
<symbol id="i-phone" viewBox="0 0 24 24"><path d="M6.5 3.5 9.500 4l1 4.500-2 1.800a12 12 0 0 0 5.200 5.200l1.800-2 4.500 1 .5 3a2 2 0 0 1-2 2.500C10.500 20 4 13.500 4 5.500a2 2 0 0 1 2.500-2z" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round"/></symbol>
<symbol id="i-youtube" viewBox="0 0 24 24"><path fill="currentColor" d="M23 7.500a3 3 0 0 0-2.100-2.100C19 4.900 12 4.900 12 4.900s-7 0-8.900.5A3 3 0 0 0 1 7.500 31 31 0 0 0 .5 12 31 31 0 0 0 1 16.500a3 3 0 0 0 2.100 2.100c1.900.5 8.900.5 8.900.5s7 0 8.900-.5a3 3 0 0 0 2.100-2.100 31 31 0 0 0 .5-4.500 31 31 0 0 0-.5-4.500zM9.700 15.300V8.700l5.800 3.300z"/></symbol>
<symbol id="i-spotify" viewBox="0 0 24 24"><path fill="currentColor" d="M12 .5a11.500 11.500 0 1 0 0 23 11.500 11.500 0 0 0 0-23zm5.300 16.600a.7.7 0 0 1-1 .2c-2.700-1.600-6-2-10-1.100a.7.7 0 1 1-.3-1.400c4.300-1 8-.6 11 1.300.4.200.5.600.3 1zm1.400-3.100a.9.9 0 0 1-1.200.3c-3-1.900-7.700-2.400-11.300-1.300a.9.9 0 1 1-.5-1.700c4.100-1.300 9.200-.7 12.700 1.500.4.200.6.800.3 1.200zm.1-3.300C15.200 8.500 9.200 8.300 5.800 9.400a1.100 1.100 0 1 1-.6-2.100c4-1.200 10.600-1 14.700 1.500a1.100 1.100 0 0 1-1.100 1.900z"/></symbol>
<symbol id="i-instagram" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.200" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.300" cy="6.700" r="1.300" fill="currentColor"/></symbol>
</svg>`;

const layout = ({ root, title, description, path, image, ld, body, cls = '' }) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE}/${path}">
<meta name="theme-color" content="#000000">
<meta property="og:site_name" content="Dialogue with Dipeeka">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${SITE}/${path}">
<meta property="og:image" content="${image}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="${root}assets/img/icon.png">
<link rel="preload" href="${root}assets/fonts/poppins-800.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${root}${ver('assets/css/style.css')}">
<script>document.documentElement.classList.add('js')</script>
<script type="application/ld+json">${json(ld)}</script>
</head>
<body class="${cls}" data-root="${root}">
${sprite}
<a class="skip" href="#main">Skip to content</a>
<div id="page">
<header class="nav" id="nav">
  <a class="nav-logo" href="${root || './'}" aria-label="Dialogue with Dipeeka, home"><img src="${root}assets/img/logo.webp" width="56" height="56" alt=""></a>
  <nav class="nav-links" id="menu" aria-label="Main">
    <span class="has-mega"><a href="${root}#episodes">Episodes</a><button class="mega-btn" aria-label="Show all episodes" aria-expanded="false" aria-controls="mega"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="m2 4 4 4 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></span>
    <a href="${root}#guests">Guests</a>
    <a href="${root}#about">About</a>
    <a href="${root}#listen">Listen</a>
    <a href="${root}#contact">Be a guest</a>
  </nav>
  ${mega(root)}
  <button class="btn btn-gold nav-cta" data-play="${latest.n}">${icon('play')}Latest episode</button>
  <button class="burger" aria-label="Menu" aria-expanded="false" aria-controls="menu"><span></span><span></span></button>
</header>
<div class="rail" aria-hidden="true"><i></i></div>
<main id="main">
${body}
</main>
<footer class="foot">
  <div class="wrap foot-top">
    <p class="foot-tag">Conversations. Inspiration. <strong>Stories that matter.</strong></p>
    <nav aria-label="Categories"><h2>Categories</h2>${Object.entries(CATS).map(([k, v]) => `<a href="${root}#episodes" data-cat-link="${k}">${esc(v)}</a>`).join('')}</nav>
    <nav aria-label="Follow"><h2>Follow</h2><a href="${LINKS.youtube}" target="_blank" rel="noopener">YouTube</a><a href="${LINKS.spotify}" target="_blank" rel="noopener">Spotify</a><a href="${LINKS.instagram}" target="_blank" rel="noopener">Instagram @podcast_dwd</a><a href="${PHONE.href}">${PHONE.label}</a></nav>
  </div>
  <div class="foot-word" aria-hidden="true"><span>DIALOGUE</span> <i>WITH</i> <b>DIPEEKA</b></div>
  <div class="wrap foot-end"><span>Copyright © 2026 Dialogue with Dipeeka</span><span>Created by <a href="https://www.cmcpros.in" target="_blank" rel="noopener">CMCPROS.IN</a></span></div>
</footer>
</div>
<div class="theater" id="theater" data-state="closed" role="dialog" aria-modal="true" aria-labelledby="t-title" hidden>
  <div class="t-back" data-t="close"></div>
  <div class="t-box">
    <div class="t-video" id="t-video"></div>
    <div class="t-bar">
      <div class="t-text"><p id="t-meta"></p><h2 id="t-title"></h2></div>
      <div class="t-ctl">
        <button data-t="prev" aria-label="Previous episode" class="flip">${icon('arrow')}</button>
        <button data-t="next" aria-label="Next episode">${icon('arrow')}</button>
        <button data-t="mini" aria-label="Minimise player">${icon('mini')}</button>
        <button data-t="close" aria-label="Close player">${icon('close')}</button>
      </div>
    </div>
  </div>
</div>
<div class="toast" id="toast" role="status"></div>
<script id="ep-data" type="application/json">${json(episodes.map((e) => ({ n: e.n, yt: e.yt, slug: e.slug, title: e.title, guest: who(e), hook: plain(e.hook), time: runtime(e.sec) })))}</script>
<script src="${root}assets/js/gsap.min.js" defer></script>
<script src="${root}assets/js/ScrollTrigger.min.js" defer></script>
<script src="${root}assets/js/lenis.min.js" defer></script>
<script src="${root}${ver('assets/js/main.js')}" defer></script>
</body>
</html>
`;

const row = (e, root) => `<li class="row" data-n="${e.n}" data-cats="${e.cats.join(' ')}" data-views="${e.views}" data-search="${esc(`${e.title} ${e.guest} ${e.role} ${cats(e)} episode ${e.n}`.toLowerCase())}">
  <span class="row-n">${pad(e.n)}</span>
  <button class="row-img" data-play="${e.n}" aria-label="Play episode ${e.n}"><img src="${root}assets/img/ep-${pad(e.n)}-s.webp" width="640" height="360" alt="" loading="lazy"><span class="dot">${icon('play')}</span></button>
  <div class="row-main"><h3><a href="${root}${e.slug}/">${esc(e.title)}</a></h3><p>${esc(who(e))}</p></div>
  <p class="row-cat">${cats(e)}</p>
  <p class="row-time">${runtime(e.sec)}</p>
  <button class="save" data-save="${e.n}" aria-pressed="false" aria-label="Watch later: episode ${e.n}">${icon('save')}</button>
</li>`;

/* ---------- Home ---------- */
const R = 268;
const ticks = episodes.map((e, i) => {
  const a = (i / episodes.length) * Math.PI * 2 - Math.PI / 2;
  const p = (r) => `${(300 + Math.cos(a) * r).toFixed(1)}`;
  const q = (r) => `${(300 + Math.sin(a) * r).toFixed(1)}`;
  return `<g data-tick="${i}"><line x1="${p(R - 6)}" y1="${q(R - 6)}" x2="${p(R + 6)}" y2="${q(R + 6)}"/><text x="${p(R + 24)}" y="${q(R + 24)}">${pad(e.n)}</text></g>`;
}).join('');

const featured = episodes.filter((e) => e.featured);
const guestNames = episodes.filter((e) => e.guest).flatMap((e) => e.guest.split(/, (?!IRS)| & /));
const totalHours = Math.floor(episodes.reduce((s, e) => s + e.sec, 0) / 3600);
const manifesto = 'Welcome to DWD — a podcast that uncovers *untold stories,* *powerful voices,* and the *heartbeats* behind movements and ideas that shape our world. Our mission is to create *real conversations* with *real people* — authentic, vulnerable, and *deeply human.*';
let bold = false;
const words = manifesto.split(' ').map((w) => {
  if (w.startsWith('*')) bold = true;
  const html = `<span class="w${bold ? ' b' : ''}">${esc(w.replace(/\*/g, ''))}</span>`;
  if (w.endsWith('*')) bold = false;
  return html;
}).join(' ');

const home = `
<section class="hero" id="top">
  <div class="hero-in">
    <div class="hero-text">
      <h1 aria-label="Dialogue with Dipeeka"><span class="ln" aria-hidden="true"><span>DIALOGUE</span></span><span class="ln" aria-hidden="true"><span><i>WITH</i> <b>DIPEEKA</b></span></span></h1>
      <p class="hero-tag">Conversations. Inspiration. <strong>Stories that matter.</strong></p>
      <div class="deck">
        <button class="deck-play" id="deck-play" data-play="${latest.n}" aria-label="Play episode ${latest.n}">${icon('play')}</button>
        <div class="deck-text" aria-live="polite"><p id="deck-meta">Episode ${latest.n}, ${runtime(latest.sec)}</p><p id="deck-hook">${esc(plain(latest.hook))}</p><p id="deck-guest">${esc(who(latest))}</p></div>
      </div>
    </div>
    <div class="orbit" id="orbit">
      <canvas id="wave" aria-hidden="true"></canvas>
      <div class="disc" id="disc"></div>
      <div class="host"><img src="assets/img/host-cut.webp" width="598" height="794" alt="Dipeeka, host of the podcast, in a patterned jacket" fetchpriority="high"></div>
      <svg class="dial" viewBox="0 0 600 600" aria-hidden="true"><circle class="ring" cx="300" cy="300" r="${R}" pathLength="1"/>${ticks}</svg>
      <div class="knob" id="knob" role="slider" tabindex="0" aria-label="Choose an episode" aria-valuemin="1" aria-valuemax="${episodes.length}" aria-valuenow="${latest.n}" aria-valuetext="Episode ${latest.n}: ${esc(who(latest))}"></div>
      <p class="dial-hint">Drag the red dot to change episode</p>
    </div>
  </div>
</section>

<section class="manifesto" id="about">
  <div class="wrap"><p class="mani">${words}</p></div>
  <div class="marq" aria-hidden="true"><div class="marq-in">${[0, 1].map(() => `<div>${guestNames.map((g, i) => `<span class="${i % 2 ? 'thin' : ''}">${esc(g)}</span>`).join('')}</div>`).join('')}</div></div>
</section>

<section class="latest" aria-labelledby="latest-h">
  <div class="wrap latest-head"><h2 id="latest-h" class="h2" data-split>The <b>latest</b> <em>episode</em></h2></div>
  <button class="stage" data-play="${latest.n}" data-cursor aria-label="Play episode ${latest.n}: ${esc(latest.title)}"><img src="assets/img/ep-${pad(latest.n)}.webp" width="1600" height="900" alt="${esc(who(latest))} and Dipeeka on the episode ${latest.n} cover" loading="lazy"><span class="dot big">${icon('play')}</span></button>
  <div class="wrap latest-foot">
    <h3><a href="${latest.slug}/">${esc(latest.title)}</a></h3>
    <div><p><strong>${esc(who(latest))}</strong><br>${esc(latest.role)}</p><p>${runtime(latest.sec)}</p></div>
  </div>
</section>

<section class="featured" aria-labelledby="feat-h">
  <div class="wrap feat-head"><h2 id="feat-h" class="h2" data-split>Most <b>popular</b> and <em>trending</em></h2><a class="link" href="#episodes">Explore more podcasts ${icon('arrow')}</a></div>
  <div class="wrap stack">
  ${featured.map((e, i) => `<article class="card ${i % 2 ? 'dark' : 'gold'}" style="--k:${i}">
    <div class="card-in">
      <div class="card-text"><p class="card-n">Episode ${e.n}</p><h3 class="hook">${hook(e.hook)}</h3><p class="card-title"><a href="${e.slug}/">${esc(e.title)}</a></p><p class="card-by">${esc(who(e))}<br><span>${cats(e)}, ${runtime(e.sec)}</span></p></div>
      <button class="card-img" data-play="${e.n}" data-cursor aria-label="Play episode ${e.n}"><img src="assets/img/ep-${pad(e.n)}.webp" width="1600" height="900" alt="" loading="lazy"><span class="dot">${icon('play')}</span></button>
    </div>
  </article>`).join('')}
  </div>
</section>

<section class="guests" id="guests" aria-labelledby="guests-h">
  <div class="guests-pin">
    <div class="wrap guests-head"><h2 id="guests-h" class="h2" data-split>Every <b>guest</b> has a <em>story</em></h2></div>
    <div class="reel" id="reel" tabindex="0" role="region" aria-label="Guests, scroll sideways">
    ${episodes.map((e, i) => `<button class="cover ${i % 2 ? 'gold' : 'dark'}${e.n === 6 || !hasCutout(e) ? ' wide' : ''}" data-play="${e.n}" aria-label="Play episode ${e.n} with ${esc(who(e))}">
      <span class="hook">${hook(e.hook)}</span>
      ${hasCutout(e) ? `<img class="face f${pad(e.n)}" src="assets/img/guest-${pad(e.n)}.webp" alt="" loading="lazy">` : `<img class="face still" src="assets/img/ep-${pad(e.n)}.webp" alt="" loading="lazy">`}
      <span class="cover-by"><strong>${esc(who(e))}</strong><span>Episode ${e.n}</span></span>
      <span class="dot">${icon('play')}</span>
    </button>`).join('')}
    </div>
  </div>
</section>

<section class="archive" id="episodes" aria-labelledby="ep-h">
  <div class="wrap">
    <h2 id="ep-h" class="h2" data-split>All <b>${episodes.length}</b> <em>episodes</em></h2>
    <div class="tools">
      <div class="chips" role="group" aria-label="Filter by category"><button class="chip" data-cat="all" aria-pressed="true">All</button>${Object.entries(CATS).map(([k, v]) => `<button class="chip" data-cat="${k}" aria-pressed="false">${esc(v)}</button>`).join('')}<button class="chip" data-cat="saved" aria-pressed="false">Watch later <span id="saved-n">0</span></button></div>
      <div class="tools-r"><label class="search">${icon('search')}<span class="sr">Search episodes</span><input id="q" type="search" placeholder="Search guest or topic" autocomplete="off"></label>
      <div class="sort" role="group" aria-label="Sort"><button data-sort="new" aria-pressed="true">Newest</button><button data-sort="views" aria-pressed="false">Most viewed</button></div></div>
    </div>
    <ol class="rows" id="rows">${episodes.map((e) => row(e, '')).join('')}</ol>
    <p class="empty" id="empty" role="status" hidden></p>
  </div>
  <div class="peek" id="peek" aria-hidden="true"><img alt="" width="640" height="360"></div>
</section>

<section class="hostsec" aria-labelledby="host-h">
  <div class="wrap host-grid">
    <figure class="host-fig"><div><img src="assets/img/host.webp" width="520" height="950" alt="Dipeeka seated in the DWD studio" loading="lazy"></div></figure>
    <div class="host-copy">
      <h2 id="host-h" class="h2" data-split>Slowing down, <b>listening</b> <em>closely</em></h2>
      <p class="lead">From entrepreneurs and artists to community leaders and changemakers, DWD brings diverse voices to the forefront. We believe in slowing down, listening closely, and amplifying stories that matter in a noisy world.</p>
      <dl class="stats"><div><dt>Episodes</dt><dd data-count="${episodes.length}">${episodes.length}</dd></div><div><dt>Guests</dt><dd data-count="${guestNames.length}">${guestNames.length}</dd></div><div><dt>Hours of dialogue</dt><dd data-count="${totalHours}">${totalHours}</dd></div></dl>
      <p class="want">Want to feature on DWD?</p>
      <a class="btn btn-gold" href="#contact">Get in touch ${icon('arrow')}</a>
    </div>
  </div>
</section>

<section class="listen" id="listen" aria-labelledby="listen-h">
  <div class="wrap"><h2 id="listen-h" class="h2" data-split>Where to <b>watch</b> and <em>listen</em></h2></div>
  <div class="plats">
    ${[['youtube', 'Watch on', 'YouTube'], ['spotify', 'Listen on', 'Spotify'], ['instagram', 'Shorts &', 'Reels']].map(([k, a, b]) => `<a class="plat" href="${LINKS[k]}" target="_blank" rel="noopener"><span class="plat-in wrap"><span class="plat-t">${esc(a)} <b>${b}</b></span>${icon(k)}</span></a>`).join('')}
  </div>
</section>

<section class="book" aria-labelledby="book-h">
  <div class="wrap book-grid">
    <div class="book-copy">
      <h2 id="book-h" class="h2" data-split>Daily <b>Communication</b> Exercise Guide</h2>
      <p class="lead">Download our free Daily Communication Exercise Guide to improve your communication skills every day!</p>
      <p class="book-by">As shared by <button data-play="7">Hari Kotian on episode 7</button></p>
      <a class="btn btn-black" href="assets/daily-communication-exercise-guide.pdf" download>Download e-book ${icon('arrow')}</a>
    </div>
    <div class="book-stage" id="book"><div class="book-3d"><img class="pg p3" src="assets/img/ebook-2.webp" width="700" height="990" alt="" loading="lazy"><img class="pg p2" src="assets/img/ebook-1.webp" width="700" height="990" alt="" loading="lazy"><img class="pg p1" src="assets/img/ebook-0.webp" width="700" height="990" alt="Cover of the Daily Communication Exercise Guide" loading="lazy"></div></div>
  </div>
</section>

<section class="contact" id="contact" aria-labelledby="contact-h">
  <img class="contact-bg" src="assets/img/mic.webp" width="1600" height="1067" alt="" loading="lazy">
  <div class="wrap contact-in">
    <h2 id="contact-h" class="h2 xl" data-split>Got questions? <b>We’ve got</b> <em>answers.</em></h2>
    <div class="qa">
      <details name="qa" open><summary>How to be a guest on DWD?<i></i></summary><p>Call us and tell us your story. We’ll take it from there.</p></details>
      <details name="qa"><summary>How to sponsor an episode?<i></i></summary><p>Call us and tell us about your brand. We’ll take it from there.</p></details>
    </div>
    <div class="call"><a class="btn btn-gold btn-lg" href="${PHONE.href}">${icon('phone')}Call us</a><button class="num" data-copy="${PHONE.label}">${PHONE.label}<span>Copy</span></button></div>
  </div>
</section>`;

writeFileSync(new URL('index.html', out), layout({
  root: '', path: '', cls: 'home',
  title: 'Dialogue with Dipeeka | Conversations. Inspiration. Stories that matter.',
  description: 'DWD is a podcast that uncovers untold stories, powerful voices, and the heartbeats behind movements and ideas that shape our world.',
  image: `${SITE}/assets/img/og.jpg`, body: home,
  ld: { '@context': 'https://schema.org', '@type': 'PodcastSeries', name: 'Dialogue with Dipeeka', url: `${SITE}/`, image: `${SITE}/assets/img/og.jpg`, sameAs: Object.values(LINKS) },
}));

/* ---------- Episode pages (same addresses as the old site) ---------- */
episodes.forEach((e, i) => {
  const root = '../';
  const newer = episodes[i - 1];
  const older = episodes[i + 1];
  const more = [...episodes.filter((x) => x !== e && x.cats.some((c) => e.cats.includes(c))), ...episodes.filter((x) => x !== e)];
  const related = [...new Set(more)].slice(0, 4);
  const near = (x, label, cls) => (x ? `<a class="near ${cls}" href="${root}${x.slug}/"><span>${label}</span><strong>${esc(plain(x.hook))}</strong><span>${esc(who(x))}</span></a>` : '<span></span>');
  const body = `<article class="ep">
  <div class="wrap ep-head"><p class="ep-n">Episode ${e.n}</p><h1>${esc(e.title)}</h1></div>
  <div class="wrap"><button class="stage flat" data-play="${e.n}" data-cursor aria-label="Play episode ${e.n}"><img src="${root}assets/img/ep-${pad(e.n)}.webp" width="1600" height="900" alt="Episode ${e.n} cover with ${esc(who(e))}" fetchpriority="high"><span class="dot big">${icon('play')}</span></button></div>
  <div class="wrap ep-meta">
    <div><h2>${e.guest.includes(' & ') ? 'Guests' : 'Guest'}</h2><p><strong>${esc(who(e))}</strong>${e.role ? `<br>${esc(e.role)}` : ''}</p></div>
    <div><h2>Topics</h2><p>${e.cats.map((c) => `<a href="${root}#episodes" data-cat-link="${c}">${esc(CATS[c])}</a>`).join('<br>')}</p></div>
    <div><h2>Length</h2><p>${runtime(e.sec)}</p></div>
    <div class="ep-act"><button class="btn btn-gold" data-play="${e.n}">${icon('play')}Play episode</button><button class="btn btn-line" data-save="${e.n}" aria-pressed="false">${icon('save')}Watch later</button><button class="btn btn-line" data-share>${icon('share')}Share</button></div>
  </div>
  <nav class="wrap nears" aria-label="More episodes">${near(older, 'Previous episode', '')}${near(newer, 'Next episode', 'r')}</nav>
  <section class="wrap ep-more"><h2 class="h2">Keep <b>listening</b></h2><ol class="rows">${related.map((x) => row(x, root)).join('')}</ol></section>
</article>`;
  mkdirSync(new URL(`${e.slug}/`, out), { recursive: true });
  writeFileSync(new URL(`${e.slug}/index.html`, out), layout({
    root, path: `${e.slug}/`, cls: 'inner', title: `${e.title} | Dialogue with Dipeeka`,
    description: `Episode ${e.n} of Dialogue with Dipeeka, featuring ${who(e)}${e.role ? `, ${e.role}` : ''}. ${runtime(e.sec)}.`,
    image: `https://i.ytimg.com/vi/${e.yt}/maxresdefault.jpg`, body,
    ld: { '@context': 'https://schema.org', '@type': 'PodcastEpisode', episodeNumber: e.n, name: e.title, url: `${SITE}/${e.slug}/`, datePublished: e.date, timeRequired: `PT${Math.round(e.sec / 60)}M`, associatedMedia: { '@type': 'MediaObject', contentUrl: `https://www.youtube.com/watch?v=${e.yt}` }, partOfSeries: { '@type': 'PodcastSeries', name: 'Dialogue with Dipeeka', url: `${SITE}/` } },
  }));
});

writeFileSync(new URL('404.html', out), layout({
  root: '/', path: '404.html', cls: 'inner', title: 'Page not found | Dialogue with Dipeeka', description: 'This page does not exist.', image: `${SITE}/assets/img/og.jpg`,
  ld: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Page not found' },
  body: '<div class="wrap ep-head nf"><h1>This page went <em>quiet</em></h1><p class="lead">The link may be old or mistyped. All episodes are still here.</p><a class="btn btn-gold" href="/">Go to the homepage</a></div>',
}));
writeFileSync(new URL('sitemap.xml', out), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', ...episodes.map((e) => `${e.slug}/`)].map((p) => `<url><loc>${SITE}/${p}</loc></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(new URL('robots.txt', out), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
writeFileSync(new URL('.nojekyll', out), '');
console.log(`Built home + ${episodes.length} episode pages into docs/`);
