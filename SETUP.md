# KnB Timepieces website: setup record

Kept up to date so any future chat can pick up the work.

## Where things live
- Code and hosting: GitHub repo `omg-knb/knb-timepieces-site` (public), served by GitHub Pages from the `main` branch root.
- Preview URL: https://omg-knb.github.io/knb-timepieces-site/ (noindex; robots.txt blocks crawlers until launch).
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
