// Photo carousel and share button for a watch page.
(function () {
  var t = document.getElementById('dtr'); if (!t) return;
  var n = t.children.length, i = 0, c = document.getElementById('dn');
  function go(k) { i = (k + n) % n; t.scrollTo({ left: t.clientWidth * i, behavior: 'smooth' }); if (c) c.textContent = (i + 1) + ' / ' + n; }
  var p = document.getElementById('dp'), x = document.getElementById('dnx');
  if (p) p.onclick = function () { go(i - 1); };
  if (x) x.onclick = function () { go(i + 1); };
  document.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') go(i - 1); if (e.key === 'ArrowRight') go(i + 1); });
  t.addEventListener('scroll', function () { var k = Math.round(t.scrollLeft / t.clientWidth); if (k !== i) { i = k; if (c) c.textContent = (i + 1) + ' / ' + n; } });
  var s = document.getElementById('share');
  if (s) s.onclick = function () {
    var d = { title: document.title, url: location.href.split('#')[0] };
    if (navigator.share) { navigator.share(d).catch(function () {}); return; }
    var done = function () { s.textContent = 'Link copied'; setTimeout(function () { s.textContent = 'Share this watch'; }, 2500); };
    if (navigator.clipboard) navigator.clipboard.writeText(d.url).then(done, function () { prompt('Copy this link:', d.url); });
    else prompt('Copy this link:', d.url);
  };
})();
