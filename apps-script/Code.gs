/**
 * KnB Timepieces website feed and form handler.
 * Lives inside the KNB_Timepieces_Tracker Google Sheet (Extensions > Apps Script).
 *
 * GET  -> JSON list of watches marked "Yes" in the "Show on site" column of the Inventory tab.
 *         Only the PUBLIC_FIELDS below are ever sent. Purchase cost, notes and any other
 *         column are never read into the response.
 * POST -> saves a website form request to "Website Requests" and emails the owners.
 *         Photos sent with the sell/trade form are saved (private) in Drive under
 *         "KnB Sell Requests", and the folder link goes in the Photos column.
 *         Obvious spam goes to "Website Spam" with no email.
 */

const CONFIG = {
  inventoryTab: 'Inventory',
  requestsTab: 'Website Requests',
  spamTab: 'Website Spam',
  photoFolderName: 'KnB Website Photos',
  sellPhotoFolderName: 'KnB Sell Requests', // private: photos people send with the sell/trade form
  notifyEmail: 'knbtimepieces@gmail.com',
  cacheSeconds: 300
};

// Column header in the sheet -> key sent to the website. Nothing else is sent.
const PUBLIC_FIELDS = {
  'ID': 'id',
  'Watch': 'title',
  'Reference': 'reference',
  'Asking price': 'price',
  'Condition': 'condition',
  'Box & papers': 'boxPapers',
  'Description': 'description'
};
const SHOW_COLUMN = 'Show on site';
const NEW_INVENTORY_COLUMNS = ['ID', 'Show on site', 'Asking price', 'Condition', 'Box & papers', 'Description'];
const REQUEST_HEADERS = ['Received', 'Status', 'Name', 'Email', 'Phone', 'Interested in', 'Message', 'Page', 'Photos'];

/** Run once from the Apps Script editor: adds the website columns, tabs and photo folder. */
function setupWebsite() {
  const ss = SpreadsheetApp.getActive();
  const inv = ss.getSheetByName(CONFIG.inventoryTab);
  if (!inv) throw new Error('No tab named ' + CONFIG.inventoryTab);
  const headers = inv.getRange(1, 1, 1, Math.max(inv.getLastColumn(), 1)).getValues()[0].map(String);
  NEW_INVENTORY_COLUMNS.forEach(h => {
    if (headers.indexOf(h) === -1) {
      inv.getRange(1, inv.getLastColumn() + 1).setValue(h);
      headers.push(h);
    }
  });
  // Yes/No dropdown for "Show on site"
  const showCol = headers.indexOf(SHOW_COLUMN) + 1;
  inv.getRange(2, showCol, Math.max(inv.getMaxRows() - 1, 1), 1)
     .setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Yes', 'No'], true).build());
  [CONFIG.requestsTab, CONFIG.spamTab].forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    if (sh.getLastRow() === 0) sh.appendRow(REQUEST_HEADERS);
  });
  const req = ss.getSheetByName(CONFIG.requestsTab);
  req.getRange(2, 2, req.getMaxRows() - 1, 1)
     .setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['New', 'Replied', 'Done', 'Spam'], true).build());
  if (!DriveApp.getFoldersByName(CONFIG.photoFolderName).hasNext()) DriveApp.createFolder(CONFIG.photoFolderName);
  installSpamTrigger_();
  SpreadsheetApp.getUi && SpreadsheetApp.getActive().toast('Website setup done.');
}

function doGet(e) {
  const cache = CacheService.getScriptCache();
  const fresh = e && e.parameter && e.parameter.fresh;
  const hit = !fresh && cache.get('feed');
  const body = hit || JSON.stringify(buildFeed_());
  if (!hit) cache.put('feed', body, CONFIG.cacheSeconds);
  return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
}

function buildFeed_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(CONFIG.inventoryTab);
  const rows = sh.getDataRange().getDisplayValues();
  const head = rows.shift().map(h => String(h).trim());
  const showIdx = head.indexOf(SHOW_COLUMN);
  const idx = {};
  Object.keys(PUBLIC_FIELDS).forEach(h => idx[PUBLIC_FIELDS[h]] = head.indexOf(h));
  const folder = photoRoot_();
  const items = [];
  rows.forEach(r => {
    if (showIdx < 0 || String(r[showIdx]).trim().toLowerCase() !== 'yes') return;
    const item = {};
    Object.keys(idx).forEach(k => item[k] = idx[k] >= 0 ? String(r[idx[k]]).trim() : '');
    if (!item.id || !item.title) return;
    item.photos = folder ? photosFor_(folder, item.id) : [];
    items.push(item);
  });
  return { updated: new Date().toISOString(), items: items };
}

function photoRoot_() {
  const it = DriveApp.getFoldersByName(CONFIG.photoFolderName);
  return it.hasNext() ? it.next() : null;
}

// Photos live in "KnB Website Photos/<ID>/". Sorted by file name; "1 ..." is the main photo.
function photosFor_(root, id) {
  const sub = root.getFoldersByName(id);
  if (!sub.hasNext()) return [];
  const files = [];
  const it = sub.next().getFiles();
  while (it.hasNext()) {
    const f = it.next();
    if (!/^image\//.test(f.getMimeType())) continue;
    if (f.getSharingAccess() !== DriveApp.Access.ANYONE_WITH_LINK) {
      f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    }
    files.push({ name: f.getName(), url: 'https://lh3.googleusercontent.com/d/' + f.getId() + '=w1600' });
  }
  files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  return files.map(f => f.url);
}

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.website) return json_({ ok: true }); // honeypot field filled = bot
  const row = [new Date(), 'New', clip_(p.name), clip_(p.email), clip_(p.phone), clip_(p.topic), clip_(p.message, 3000), clip_(p.page), ''];
  const spam = looksLikeSpam_(p);
  const ss = SpreadsheetApp.getActive();
  if (spam) {
    row[1] = 'Spam';
    ss.getSheetByName(CONFIG.spamTab).appendRow(row); // photos from spam are never saved
    return json_({ ok: true });
  }
  const req = ss.getSheetByName(CONFIG.requestsTab);
  if (!req.getRange(1, REQUEST_HEADERS.length).getValue()) req.getRange(1, REQUEST_HEADERS.length).setValue('Photos');
  let blobs = [];
  try { blobs = photosFromPost_(p); } catch (err) { row[6] += '\n(Photos could not be saved: ' + err.message + ')'; }
  if (blobs.length) {
    const folder = sellFolder_().createFolder(Utilities.formatDate(row[0], Session.getScriptTimeZone(), 'yyyy-MM-dd HHmm') + ' ' + clip_(p.name, 60));
    blobs.forEach(b => folder.createFile(b));
    row[8] = folder.getUrl();
  }
  req.appendRow(row);
  MailApp.sendEmail({
    to: CONFIG.notifyEmail,
    replyTo: isEmail_(p.email) ? p.email : CONFIG.notifyEmail,
    subject: 'Website request: ' + (p.topic || 'General') + ' from ' + (p.name || 'someone'),
    body: REQUEST_HEADERS.slice(2).map((h, i) => h + ': ' + row[i + 2]).join('\n'),
    attachments: blobs.slice(0, 6)
  });
  return json_({ ok: true });
}

// Up to 6 photos posted as data URLs (photo0..photo5). JPEG/PNG only, 5 MB each at most.
function photosFromPost_(p) {
  const out = [];
  for (let i = 0; i < 6; i++) {
    const v = p['photo' + i];
    if (!v) continue;
    const m = /^data:(image\/(jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(v);
    if (!m) continue;
    const bytes = Utilities.base64Decode(m[3]);
    if (bytes.length > 5 * 1024 * 1024) continue;
    out.push(Utilities.newBlob(bytes, m[1], 'photo-' + (i + 1) + (m[2] === 'png' ? '.png' : '.jpg')));
  }
  return out;
}
function sellFolder_() {
  const it = DriveApp.getFoldersByName(CONFIG.sellPhotoFolderName);
  return it.hasNext() ? it.next() : DriveApp.createFolder(CONFIG.sellPhotoFolderName);
}

function looksLikeSpam_(p) {
  const text = [p.name, p.message].join(' ').toLowerCase();
  if ((text.match(/https?:\/\/|www\./g) || []).length >= 1) return true;
  return /\b(seo|backlinks?|web design|marketing services|crypto|casino|loan offer|rank your (site|website)|guest post)\b/.test(text);
}

// When a row's Status is set to "Spam", move it to the spam tab.
function installSpamTrigger_() {
  const exists = ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'onStatusEdit');
  if (!exists) ScriptApp.newTrigger('onStatusEdit').forSpreadsheet(SpreadsheetApp.getActive()).onEdit().create();
}
function onStatusEdit(e) {
  const sh = e.range.getSheet();
  if (sh.getName() !== CONFIG.requestsTab || e.range.getColumn() !== 2 || e.range.getRow() < 2) return;
  if (String(e.value) !== 'Spam') return;
  const r = e.range.getRow();
  const vals = sh.getRange(r, 1, 1, REQUEST_HEADERS.length).getValues()[0];
  e.source.getSheetByName(CONFIG.spamTab).appendRow(vals);
  sh.deleteRow(r);
}

function clip_(v, n) { return String(v || '').slice(0, n || 300); }
function isEmail_(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '')); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
