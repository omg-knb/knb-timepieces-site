// Sell or trade form: shrinks photos in the browser, then posts everything to the sheet script.
(function () {
  var FEED_URL = 'https://script.google.com/macros/s/AKfycbzhXsfFxoTEun2oWHuyGtdbZDd2TbtWoewTmkXJbyctODUqZEd5oCJNUZ4FJMOOGnxj/exec';
  var MAX = 6, EDGE = 1600;
  var f = document.getElementById('sf'), out = document.getElementById('sent'), btn = document.getElementById('sbtn');
  var thumbs = document.getElementById('thumbs'), pics = [];
  var $ = function (id) { return document.getElementById(id); };

  f.addEventListener('change', function (e) {
    if (e.target.name === 'goal') $('wantl').hidden = e.target.value !== 'Trade';
  });

  function shrink(file) {
    return new Promise(function (ok, bad) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var s = Math.min(1, EDGE / Math.max(img.width, img.height));
        var c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = function () { URL.revokeObjectURL(url); bad(new Error('Could not read ' + file.name)); };
      img.src = url;
    });
  }
  function draw() {
    thumbs.innerHTML = pics.map(function (d, i) {
      return '<figure><img src="' + d + '" alt="Your photo ' + (i + 1) + '"><button type="button" data-x="' + i + '" aria-label="Remove photo ' + (i + 1) + '">×</button></figure>';
    }).join('');
  }
  $('pics').addEventListener('change', function (e) {
    var files = Array.prototype.slice.call(e.target.files || []).filter(function (x) { return /^image\//.test(x.type) || /\.(heic|heif)$/i.test(x.name); });
    var room = MAX - pics.length;
    if (files.length > room) out.textContent = 'You can add up to ' + MAX + ' photos.';
    Promise.all(files.slice(0, room).map(function (x) { return shrink(x).catch(function () { return null; }); })).then(function (list) {
      var failed = list.filter(function (x) { return !x; }).length;
      pics = pics.concat(list.filter(Boolean)); draw();
      if (failed) out.textContent = failed + ' photo(s) could not be read. Try a JPG or PNG, or text them to us.';
    });
    e.target.value = '';
  });
  thumbs.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-x]'); if (!b) return;
    pics.splice(+b.dataset.x, 1); draw();
  });

  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var miss = ['model', 'name', 'phone'].filter(function (id) { return !$(id).value.trim(); });
    if (miss.length) { out.textContent = 'Please fill in the watch, your name and your phone number.'; $(miss[0]).focus(); return; }
    var goal = (f.querySelector('input[name=goal]:checked') || {}).value || 'Sell';
    var lines = [
      'Goal: ' + goal,
      'Watch: ' + $('model').value,
      $('ref').value && 'Reference: ' + $('ref').value,
      $('year').value && 'Year: ' + $('year').value,
      'Condition: ' + $('cond').value,
      'Box and papers: ' + $('bp').value,
      $('ask').value && 'Price in mind: ' + $('ask').value,
      goal === 'Trade' && $('want').value && 'Wants to trade for: ' + $('want').value,
      $('notes').value && 'Notes: ' + $('notes').value,
      'Photos attached: ' + pics.length
    ].filter(Boolean);
    var body = new URLSearchParams({
      name: $('name').value, email: $('email').value, phone: $('phone').value,
      topic: goal === 'Trade' ? 'Trade a watch' : goal === 'Sell' ? 'Sell a watch' : 'Sell or trade a watch',
      message: lines.join('\n'), website: $('website').value, page: location.pathname
    });
    pics.forEach(function (d, i) { body.append('photo' + i, d); });
    btn.disabled = true; out.textContent = pics.length ? 'Sending your details and photos…' : 'Sending…';
    fetch(FEED_URL, { method: 'POST', mode: 'no-cors', body: body }).then(function () {
      out.textContent = 'Thanks! We got your watch details and will text you back soon.';
      f.reset(); pics = []; draw(); $('wantl').hidden = true;
    }).catch(function () {
      out.textContent = 'Sorry, that did not go through. Please text your photos to (727) 421-5410.';
    }).then(function () { btn.disabled = false; });
  });
})();
