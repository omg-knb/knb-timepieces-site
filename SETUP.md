# KnB Timepieces website: setup record

Kept up to date so any future chat can pick up the work.

## Where things live
- Code and hosting: GitHub repo `omg-knb/knb-timepieces-site` (public), served by GitHub Pages from the `main` branch root.
- Preview URL: https://knbtimepieces.com/ (noindex; robots.txt blocks crawlers until launch).
- Domain: none yet. Owners will buy one themselves.
- Contact on site: phone (727) 421-5410 (text-first), email knbtimepieces@gmail.com, Instagram @knb.timepieces.
- Area: Tampa Bay, Florida; ships nationwide (US), fully insured.
- Offers: buying, selling, trading and sourcing watches. No repairs.
- Content source: owners' Google Business Profile (description, brands, 6 real Google reviews quoted with first name + last initial). Profile link: https://share.google/ul2gcMxCdC8PhQzLm
- Logo: `logo.jpg` (full) and `mark.jpg` (monogram crop), from the owners' original logo file.
- Photos: 8 owner photos copied from the Google Business Profile into images/watch-1..8.jpg (1000px). Excluded: the AI-generated "Wear Your Wealth" graphic, the logo tile, and all customer review photos.

## Status
- Phase 1 (hosting, domain, sheet, photos): in progress.
- Inventory Google Sheet, Drive photo folder and Apps Script feed: not set up yet.
- Watch listings on the preview are placeholders, not real stock.

## Rules from the owners
- Preview first, live only after approval.
- No AI-generated product images; real items use the owners' photos.
- No fake reviews, testimonials or claims.

## Inventory feed (Google Sheet + Apps Script)
- Sheet: "KNB_Timepieces_Tracker" in the owners' Google account (tabs: Overview, Sold, Inventory). The sheet ID is deliberately not stored in this public repo.
- Script source: `apps-script/Code.gs`, pasted into the sheet via Extensions > Apps Script.
- One-time: run `setupWebsite()` – adds Inventory columns ID, Show on site, Asking price, Condition, Box & papers, Description; creates "Website Requests" and "Website Spam" tabs; creates Drive folder "KnB Website Photos"; installs the Spam-status trigger.
- Deployed web app URL (public by design): https://script.google.com/macros/s/AKfycbzhXsfFxoTEun2oWHuyGtdbZDd2TbtWoewTmkXJbyctODUqZEd5oCJNUZ4FJMOOGnxj/exec – set as FEED_URL in index.html. After editing the script, use Deploy > Manage deployments > edit > New version so this URL stays the same.
- Only columns listed in PUBLIC_FIELDS are sent. Purchase cost and Notes are never sent.
- A watch appears on the site when "Show on site" = Yes and it has an ID and Watch name.
- Photos: Drive "KnB Website Photos/<ID>/", shown in file-name order; name the main photo "1 ...".
- Forms POST to the same URL: saved to "Website Requests" + email to knbtimepieces@gmail.com; links/sales pitches go to "Website Spam" without email; setting Status = Spam moves a row there.

## Watch pages (built automatically)
- `scripts/build.mjs` reads the feed (URL in `site.config.json`) and writes `item/<id>/index.html` for each listed watch, plus `inventory.json` (saved copy the homepage shows instantly), `sitemap.xml`, `llms.txt`, `robots.txt` and `404.html`. A watch that is no longer listed has its page removed.
- `.github/workflows/build.yml` runs it every 30 minutes, after each push, and on demand (GitHub > Actions > Build watch pages > Run workflow). It commits only when something changed. GitHub pauses scheduled runs after 60 days without repo activity; re-enable in the Actions tab if that happens.
- `assets/item-template.js` is the one template for a watch page, used by the build and by `404.html`. When someone opens a watch added since the last build, 404.html draws it from the live feed; a sold watch shows "no longer available".
- `assets/sms.js`: on phones "Text us" opens Messages; on computers it shows a QR code (generated in the browser by `assets/qrcode.js`, MIT).
- Styles are shared in `site.css`.
- Going live: set `preview` to false and `siteUrl`/`basePath` to the new domain in `site.config.json`, and remove the noindex meta in `index.html`.

## Domain
- knbtimepieces.com, bought by the owners on Cloudflare. DNS (Cloudflare, all "DNS only"/grey cloud): four A records for @ pointing to 185.199.108.153, .109.153, .110.153, .111.153 and CNAME www -> omg-knb.github.io.
- GitHub Pages custom domain is set (CNAME file in the repo) with Enforce HTTPS on. The old github.io address and www both redirect to https://knbtimepieces.com/.
- Live since 2026-12-17 (owners approved). Search engines allowed; sitemap at /sitemap.xml. To hide again, set "preview": true in site.config.json and re-add the noindex meta to index.html.

## Google Search Console
- Domain property knbtimepieces.com, verified by the owners with a TXT record in Cloudflare DNS (do not delete that TXT record). Sitemap https://knbtimepieces.com/sitemap.xml submitted 2026-12-17.
- GA4: not set up yet. When the owners send the Measurement ID (G-...), add the gtag snippet to index.html and the build's page head.

## Sell or trade page (/sell/)
- `sell/index.html` + `assets/sell.js`. Photos are shrunk in the browser (max 6, 1600px JPEG) and posted with the form to the Apps Script web app as photo0..photo5.
- Apps Script saves them (private, not shared) to Drive folder "KnB Sell Requests/<date> <name>", puts the folder link in the new "Photos" column of Website Requests, and attaches them to the notification email. Spam photos are never saved.
- Currently a hidden preview (noindex, not linked from the homepage) until the owners approve. To publish: remove the robots meta in sell/index.html, add a "Sell" link to the homepage nav and services card, and add /sell/ to the sitemap in scripts/build.mjs.
