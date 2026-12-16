// Text-first contact. On phones, "Text us" links open Messages.
// On computers (mouse, no touch), they show a QR code to scan with a phone instead.
(function () {
  var desktop = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!desktop) return;
  var src = (document.currentScript && document.currentScript.src) || '';
  var qrSrc = src.replace(/sms\.js(\?.*)?$/, 'qrcode.js');
  var box, loading;
  function load(cb) {
    if (window.qrcode) return cb();
    if (loading) return loading.push(cb);
    loading = [cb];
    var s = document.createElement('script'); s.src = qrSrc;
    s.onload = function () { loading.forEach(function (f) { f(); }); };
    document.head.appendChild(s);
  }
  function show(href) {
    var m = /^sms:([^?]*)\?&?body=(.*)$/.exec(href) || [];
    var num = m[1] || '+17274215410';
    var body = m[2] ? decodeURIComponent(m[2]) : '';
    if (!box) {
      box = document.createElement('dialog'); box.className = 'qrbox';
      box.innerHTML = '<button class="x" aria-label="Close">×</button><h2>Text us from your phone</h2><p class="small">Point your phone camera at this code. It opens a text to KnB with your message filled in.</p><div class="qrimg"></div><p class="small">Or text <a href="tel:+17274215410">(727) 421-5410</a></p>';
      box.querySelector('.x').onclick = function () { box.close(); };
      box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
      document.body.appendChild(box);
    }
    load(function () {
      var q = qrcode(0, 'M'); q.addData('SMSTO:' + num + ':' + body); q.make();
      box.querySelector('.qrimg').innerHTML = q.createSvgTag({ cellSize: 6, margin: 3, alt: 'QR code to text KnB Timepieces' });
      if (box.showModal) box.showModal(); else box.setAttribute('open', '');
    });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="sms:"]');
    if (!a) return;
    e.preventDefault(); show(a.getAttribute('href'));
  });
})();
