// Builds the static watch pages from the live inventory feed.
// Run by .github/workflows/build.yml. Locally: node scripts/build.mjs [feed.json]
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc, slugOf, summaryOf, jsonLd, itemMain, metaOf, money } from '../assets/item-template.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cfg = JSON.parse(readFileSync(join(root, 'site.config.json'), 'utf8'));
const site = cfg.siteUrl.replace(/\/$/, '');
const robotsMeta = cfg.preview ? '<meta name="robots" content="noindex, nofollow">\n' : '';

async function getFeed() {
  const file = process.argv[2];
  if (file) return JSON.parse(readFileSync(file, 'utf8'));
  const r = await fetch(cfg.feedUrl + (cfg.feedUrl.includes('?') ? '&' : '?') + 'fresh=1', { redirect: 'follow' });
  if (!r.ok) throw new Error('Feed returned HTTP ' + r.status);
  return r.json();
}

const head = (title, desc, url, img, extra = '') => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
${robotsMeta}<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:site_name" content="KnB Timepieces">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
${img ? `<meta property="og:image" content="${esc(img)}">\n<meta name="twitter:card" content="summary_large_image">\n` : ''}<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600&family=Cormorant+Garamond:ital,wght@0,500;1,500&family=Montserrat:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../../site.css">
${extra}</head>
<body>`;

const nav = home => `<nav><div class="wrap">
<a class="brand" href="${home}"><img src="${home}mark.jpg" alt="KnB monogram"><span>KnB<small>TIMEPIECES</small></span></a>
<ul><li><a href="${home}#collection">Pieces</a></li><li><a href="${home}sell/">Sell</a></li><li><a href="${home}#about">About</a></li><li><a href="${home}#reviews">Reviews</a></li><li><a href="${home}#contact">Contact</a></li></ul>
<a class="btn" href="${home}#contact">Enquire</a>
</div></nav>`;

const footer = home => `<footer><div class="wrap">
<a class="brand" href="${home}"><img src="${home}mark.jpg" alt=""><span>KnB<small>TIMEPIECES</small></span></a>
<span><a href="https://www.instagram.com/knb.timepieces/" rel="noopener">Instagram</a> · <a href="tel:+17274215410">(727) 421-5410</a> · © ${new Date().getFullYear()} KnB Timepieces${cfg.preview ? '. Preview, not yet live.' : ''}</span>
</div></footer>`;

function itemPage(w) {
  const slug = slugOf(w.id), url = `${site}/item/${slug}/`, home = '../../';
  const title = `${w.title} | KnB Timepieces`;
  return head(title, summaryOf(w), url, (w.photos || [])[0], `<script type="application/ld+json">${jsonLd(w, url)}</script>\n`)
    + nav(home) + itemMain(w, home) + footer(home)
    + `\n<script src="${home}assets/item.js"></script>\n<script src="${home}assets/sms.js"></script>\n</body>\n</html>\n`;
}

const notFound = () => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>KnB Timepieces</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600&family=Cormorant+Garamond:ital,wght@0,500;1,500&family=Montserrat:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${cfg.basePath}site.css">
</head>
<body>
${nav(cfg.basePath)}
<div id="page"><main class="band nf"><div class="wrap"><h1>Loading…</h1></div></main></div>
${footer(cfg.basePath)}
<script type="module">
// GitHub Pages serves this for any address that has no page yet. If it is a watch
// that was added since the last build, draw its page from the live feed.
import { itemMain, slugOf, esc } from '${cfg.basePath}assets/item-template.js';
const base = '${cfg.basePath}', FEED = '${cfg.feedUrl}';
const page = document.getElementById('page');
const m = location.pathname.slice(base.length - 1).match(/^\\/item\\/([^/]+)\\/?$/);
const msg = (h, p) => { page.innerHTML = '<main class="band nf"><div class="wrap"><h1>' + h + '</h1><p class="lede">' + p + '</p><div class="cta"><a class="btn" href="' + base + '#collection">See available watches</a><a class="btn ghost" href="' + base + '#contact">Contact us</a></div></div></main>'; };
const load = s => { const sc = document.createElement('script'); sc.src = base + 'assets/' + s; document.body.appendChild(sc); };
if (!m) msg('Page not found', 'That page does not exist. It may have moved.');
else {
  const want = decodeURIComponent(m[1]).toLowerCase();
  fetch(FEED).then(r => r.json()).then(d => {
    const w = (d.items || []).find(x => slugOf(x.id) === want);
    if (!w) return msg('This watch is no longer available', 'It may have sold. Take a look at what we have now, or tell us what you are looking for and we will help you find it.');
    document.title = w.title + ' | KnB Timepieces';
    page.innerHTML = itemMain(w, base);
    load('item.js'); load('sms.js');
  }).catch(() => msg('Something went wrong', 'We could not load this watch. Please try again, or text us at (727) 421-5410.'));
}
</script>
</body>
</html>
`;

const feed = await getFeed();
if (!feed || !Array.isArray(feed.items)) throw new Error('Feed has no items list; leaving the site unchanged.');
const items = feed.items.filter(w => w && w.id && w.title && slugOf(w.id));

// Item pages: write current ones, remove ones that are no longer listed (sold).
const itemDir = join(root, 'item');
mkdirSync(itemDir, { recursive: true });
const keep = new Set(items.map(w => slugOf(w.id)));
for (const d of readdirSync(itemDir)) if (!keep.has(d)) rmSync(join(itemDir, d), { recursive: true, force: true });
for (const w of items) {
  mkdirSync(join(itemDir, slugOf(w.id)), { recursive: true });
  writeFileSync(join(itemDir, slugOf(w.id), 'index.html'), itemPage(w));
}

// Saved copy of the inventory: the homepage shows this instantly, then refreshes from the live feed.
writeFileSync(join(root, 'inventory.json'), JSON.stringify({ items }, null, 1) + '\n');

writeFileSync(join(root, '404.html'), notFound());

const urls = [`${site}/`, `${site}/sell/`, ...items.map(w => `${site}/item/${slugOf(w.id)}/`)];
writeFileSync(join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${esc(u)}</loc></url>`).join('\n')}
</urlset>
`);

writeFileSync(join(root, 'robots.txt'), cfg.preview
  ? `# Preview: keep search engines out until the owners approve going live.\nUser-agent: *\nDisallow: /\n`
  : `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`);

writeFileSync(join(root, 'llms.txt'), `# KnB Timepieces

> Veteran-owned luxury watch dealer based in Tampa Bay, Florida. We buy, sell, trade and source luxury watches from brands including Rolex, Omega, Tudor, Breitling and Cartier, and ship nationwide with full insurance. We do not do repairs.

- Phone and text: (727) 421-5410
- Email: knbtimepieces@gmail.com
- Instagram: https://www.instagram.com/knb.timepieces/
- Website: ${site}/

## Available now

${items.length ? items.map(w => `- [${w.title}](${site}/item/${slugOf(w.id)}/): ${[metaOf(w), money(w.price)].filter(Boolean).join(' · ')}`).join('\n') : '- Nothing listed right now. Contact us about what you are looking for.'}

## Services

- Buy a watch: browse what is available or ask us to find a specific model.
- Sell or trade: get an offer on your watch, or trade toward another. Send details and photos at ${site}/sell/
- Sourcing: tell us the watch you want and we will look for it.
`);

console.log(`Built ${items.length} watch page(s).`);
