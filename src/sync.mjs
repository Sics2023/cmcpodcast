// Looks at the YouTube channel and adds any new full episode to episodes.json.
// Runs on GitHub three times a week (.github/workflows/new-episodes.yml). By hand: npm run sync
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const CHANNEL = 'UCuOsXCY3xVcMX5qCCul9QQg';
const MIN_MINUTES = 20; // shorter uploads are trailers and clips
const IGNORE = []; // YouTube IDs that must never be added, e.g. ['abc123XYZ_0']

const DATA = new URL('./episodes.json', import.meta.url);
const IMG = new URL('../docs/assets/img/', import.meta.url);
const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9',
  Cookie: 'SOCS=CAI', // declines optional cookies, so the consent page is not shown
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, tries = 4) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(20000) });
      if (r.ok) return r;
      if (r.status === 404 || i === tries) throw Object.assign(new Error(`${r.status} for ${url}`), { status: r.status, final: true });
    } catch (e) {
      if (e.final || i === tries) throw e;
    }
    await wait(2500 * i);
  }
}

const seconds = (t) => t.split(':').reduce((s, x) => s * 60 + Number(x), 0);

/** Videos on the channel's Videos tab, newest first. */
export function parseChannel(html) {
  const m = html.match(/var ytInitialData = (\{.*?\});<\/script>/s);
  if (!m) throw new Error('YouTube page layout not recognised');
  const found = [];
  const walk = (x) => {
    if (!x || typeof x !== 'object') return;
    const v = x.lockupViewModel || x.videoRenderer;
    if (v) {
      const id = v.contentId || v.videoId;
      const title = v.metadata?.lockupMetadataViewModel?.title?.content || v.title?.runs?.map((r) => r.text).join('');
      const time = JSON.stringify(v).match(/"(?:text|simpleText)":"(\d+(?::\d\d)+)"/)?.[1];
      if (/^[\w-]{11}$/.test(id || '') && title && !found.some((f) => f.id === id)) found.push({ id, title, sec: time ? seconds(time) : 0 });
      return;
    }
    Object.values(x).forEach(walk);
  };
  walk(JSON.parse(m[1]));
  if (!found.length) throw new Error('No videos found on the channel page');
  return found;
}

/** Full episodes uploaded after the newest one the site already has, oldest first. */
export function pickNew(videos, episodes) {
  const known = new Set(episodes.map((e) => e.yt));
  const stop = videos.findIndex((v) => known.has(v.id));
  if (stop === -1) throw new Error('None of the site episodes are on the channel page, so nothing was added');
  return videos.slice(0, stop)
    .filter((v) => v.sec >= MIN_MINUTES * 60 && !IGNORE.includes(v.id) && !/\b(trailer|teaser|promo)\b/i.test(v.title))
    .reverse();
}

const TOPICS = [
  ['fitness', /health|fitness|wellness|nutrition|diet|doctor|mental|anxiety|yoga|disease|hospital|supplement|protein|sleep/i],
  ['travel', /travel|tourism|tourist|destination/i],
  ['food-and-drinks', /\bfood|restaurant|chef|beverage|cuisine|cooking/i],
  ['entertainment', /film|movie|music|actor|singer|radio|comedy|cinema|artist/i],
  ['wealth-finance', /wealth|invest|money|finance|profit|\btax|stock|mutual fund/i],
  ['business-current-affairs', /business|startup|founder|entrepreneur|brand|leader|market|india|city|law|legal/i],
];

/** Turns a YouTube title into the fields the site needs. */
export function describe(raw) {
  const clean = raw.replace(/#\S+/g, '').replace(/[*!]/g, '').replace(/\s+/g, ' ').trim();
  const parts = clean.split(/\s*\|\s*/).filter((p) => p && !/^(dwd|dialogue with dipeeka|dwd podcast|full episode|podcast)$/i.test(p));
  let guest = '';
  let at = parts.findIndex((p) => /^(ft|feat|featuring)\b/i.test(p));
  if (at > 0) guest = parts[at].replace(/^(ft|feat|featuring)\b[.:\s]*/i, '');
  else if (parts.length > 1 && /^(?:(?:Dr|Mr|Ms|Mrs|Shri|Smt)\.? )?(?:[A-Z][\w.’'-]*\s?){2,4}$/.test(parts.at(-1))) { at = parts.length - 1; guest = parts[at]; }
  if (guest) parts.splice(at, 1);
  else {
    const m = parts[0].match(/^(.+?)[\s-]+(?:ft|feat|featuring)\b[.:\s]+(.+)$/i);
    if (m) { parts[0] = m[1]; guest = m[2]; }
  }
  if (/\b(founder|ceo|coach|doctor|director|expert|owner|host|trailer)\b/i.test(guest)) guest = '';
  guest = guest.replace(/\s+on dwd$/i, '').trim();
  const title = parts.join(': ');
  // Card headline: the part before a colon when it can stand alone, with the last word in red.
  let head = parts[0];
  const lead = head.split(':')[0];
  if (lead !== head && lead.split(' ').length >= 3) head = lead;
  let w = head.split(' ');
  if (w.length > 11) {
    w = w.slice(0, 11);
    const cut = w.findLastIndex((x, i) => i > 4 && /^(and|&|from|for|with|in|to|or|that|when|even)$/i.test(x));
    if (cut > 0) w = w.slice(0, cut);
  }
  while (w.length > 3 && /^(and|&|to|the|a|an|of|for|in|on|with|your|from|or|is|are)$/i.test(w.at(-1))) w.pop();
  const last = w.pop().replace(/[,;:]$/, '');
  const hook = `${w.join(' ')} !${last}!`.trim();
  const cats = TOPICS.filter(([, re]) => re.test(title)).map(([c]) => c).slice(0, 2);
  return { title, guest, hook, cats: cats.length ? cats : ['business-current-affairs'] };
}

export const slugify = (s) => s.toLowerCase().normalize('NFKD').replace(/[’'"]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').slice(0, 80).replace(/^-+|-+$/g, '');

/** Guest name and upload date from the video's own page. Optional: the episode is added without them if YouTube refuses. */
async function details(id) {
  try {
    const html = await (await get(`https://www.youtube.com/watch?v=${id}&hl=en`, 2)).text();
    const raw = html.match(/"shortDescription":"((?:[^"\\]|\\.)*)"/)?.[1];
    const text = raw ? JSON.parse(`"${raw}"`) : '';
    return {
      guest: text.match(/(?:sit down with|joined by|in conversation with|speak with|talk to)\s+((?:(?:Dr|Mr|Ms|Mrs|Shri|Smt)\.? )?[A-Z][\w.’'-]*(?: [A-Z][\w.’'-]*){1,3})/)?.[1] || '',
      date: html.match(/"publishDate":"(\d{4}-\d\d-\d\d)/)?.[1],
    };
  } catch { return { guest: '' }; }
}

async function cover(id) {
  for (const size of ['maxresdefault', 'hq720', 'sddefault']) {
    try {
      const b = Buffer.from(await (await get(`https://i.ytimg.com/vi_webp/${id}/${size}.webp`)).arrayBuffer());
      if (b.length > 5000 && b.toString('latin1', 8, 12) === 'WEBP') return b;
    } catch (e) { if (e.status !== 404) throw e; }
  }
  throw new Error(`No cover image for ${id}`);
}

async function main() {
  const episodes = JSON.parse(readFileSync(DATA, 'utf8'));
  const html = await (await get(`https://www.youtube.com/channel/${CHANNEL}/videos?hl=en`)).text();
  const videos = parseChannel(html);
  const fresh = pickNew(videos, episodes);
  console.log(`Checked ${videos.length} videos, ${fresh.length} new full episode(s).`);
  for (const v of fresh) {
    const n = Math.max(...episodes.map((e) => e.n)) + 1;
    const d = describe(v.title);
    const more = await details(v.id);
    d.guest ||= more.guest;
    let slug = slugify(d.guest ? `${d.title} ft ${d.guest}` : d.title) || `episode-${n}`;
    if (episodes.some((e) => e.slug === slug)) slug += `-${n}`;
    const img = await cover(v.id);
    writeFileSync(new URL(`ep-${n}.webp`, IMG), img);
    writeFileSync(new URL(`ep-${n}-s.webp`, IMG), img);
    episodes.unshift({ n, yt: v.id, slug, title: d.title, guest: d.guest, role: '', hook: d.hook, cats: d.cats, date: more.date || new Date().toISOString().slice(0, 10), sec: v.sec, views: 0 });
    console.log(`Added episode ${n}: ${d.title}${d.guest ? ` (${d.guest})` : ''}`);
  }
  if (fresh.length) writeFileSync(DATA, `[\n${episodes.map((e) => JSON.stringify(e)).join(',\n')}\n]\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
