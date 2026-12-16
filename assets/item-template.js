// Shared by the build script (Node) and 404.html (browser). No dependencies.
export const PHONE = '(727) 421-5410';
export const BRANDS = ['Rolex','Omega','Tudor','Breitling','Cartier','Patek Philippe','Audemars Piguet','IWC','Tag Heuer','Panerai','Grand Seiko','Seiko','Longines','Hublot','Zenith','Jaeger-LeCoultre','Vacheron Constantin'];
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const slugOf = id => String(id || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const priceNum = v => Number(String(v ?? '').replace(/[^0-9.]/g, '')) || 0;
export const money = v => { const n = priceNum(v); return n ? '$' + n.toLocaleString('en-US') : 'Price on request'; };
export const bp = v => /^y/i.test(v || '') ? 'Box & papers' : /^n/i.test(v || '') ? 'Watch only' : (v || '');
export const metaOf = w => [w.reference, w.condition, bp(w.boxPapers)].filter(Boolean).join(' · ');
export const brandOf = w => BRANDS.find(b => new RegExp('\\b' + b.replace(/[-\s]/g, '[-\\s]?') + '\\b', 'i').test(w.title || '')) || '';
export const summaryOf = w => {
  const d = String(w.description || '').replace(/\s+/g, ' ').trim();
  const base = d || [w.title, metaOf(w)].filter(Boolean).join(', ');
  return base.length > 155 ? base.slice(0, 152).replace(/\s+\S*$/, '') + '…' : base;
};
export const smsHref = w => 'sms:+17274215410?&body=' + encodeURIComponent("Hi KnB, I'm interested in the " + w.title + ' (' + w.id + ').');

export function jsonLd(w, url) {
  const brand = brandOf(w);
  const p = priceNum(w.price);
  const d = {
    '@context': 'https://schema.org', '@type': 'Product',
    name: w.title, sku: w.id, url,
    image: (w.photos || []).slice(0, 6),
    description: String(w.description || '').trim() || undefined,
    mpn: w.reference || undefined,
    brand: brand ? { '@type': 'Brand', name: brand } : undefined,
    itemCondition: /^new$/i.test(w.condition || '') ? 'https://schema.org/NewCondition' : 'https://schema.org/UsedCondition'
  };
  if (p) d.offers = { '@type': 'Offer', price: p, priceCurrency: 'USD', availability: 'https://schema.org/InStock', url, itemCondition: d.itemCondition, seller: { '@type': 'Organization', name: 'KnB Timepieces' } };
  return JSON.stringify(d).replace(/</g, '\\u003c');
}

// The visible page body for one watch. `home` is the path back to the homepage.
export function itemMain(w, home) {
  const photos = w.photos || [];
  return `<main class="band item"><div class="wrap">
<p class="crumbs"><a href="${home}">Home</a> <span aria-hidden="true">›</span> <a href="${home}#collection">Available now</a> <span aria-hidden="true">›</span> <span>${esc(w.title)}</span></p>
<div class="dg">
  <div><div class="track" id="dtr">${photos.map((u, k) => `<img src="${esc(u)}" alt="${esc(w.title)} photo ${k + 1}"${k ? ' loading="lazy"' : ''}>`).join('')}</div>
  ${photos.length > 1 ? `<div class="nav"><button class="btn ghost" id="dp" aria-label="Previous photo">‹</button><span id="dn">1 / ${photos.length}</span><button class="btn ghost" id="dnx" aria-label="Next photo">›</button></div>` : ''}</div>
  <div class="info">
    <h1>${esc(w.title)}</h1>
    <p class="meta">${esc(metaOf(w))}</p>
    <p class="price">${esc(money(w.price))}</p>
    <a class="btn" href="${esc(smsHref(w))}" data-sms>Text us about this watch</a>
    <button class="btn ghost" type="button" id="share">Share this watch</button>
    <p class="small" id="shared" aria-live="polite">or call <a href="tel:+17274215410">${PHONE}</a> · Item ${esc(w.id)}</p>
    <div class="desc">${esc(w.description || '')}</div>
    <p class="small">Fully insured nationwide shipping. Based in Tampa Bay, Florida.</p>
  </div>
</div>
</div></main>`;
}
