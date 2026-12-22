// Blog posts that everybody can see. To release a post, add its folder name to this list, for example
// ['reworldmodel', 'lr-jepa', 'spinning-straw-into-gold', 'gateskip']
var RELEASED = [];

// Opening any page with ?admin=1 shows all posts in this browser, and ?admin=0 returns to the public view.
(function () {
  var q = new URLSearchParams(location.search).get('admin'), admin = q === '1';
  try { if (q === '1') localStorage.setItem('admin', '1'); if (q === '0') localStorage.removeItem('admin'); admin = localStorage.getItem('admin') === '1'; } catch (e) {}
  var open = function (s) { return RELEASED.indexOf(s) >= 0; }, any = admin || RELEASED.length > 0;
  document.querySelectorAll('[data-post]').forEach(function (e) { var s = e.dataset.post; e.hidden = !(admin || open(s)); if (admin && !open(s)) e.classList.add('draft'); });
  document.querySelectorAll('[data-blog]').forEach(function (e) { e.hidden = !any; });
  var page = document.body.dataset.page; if (page === undefined) return;
  var show = page ? admin || open(page) : any;
  document.querySelectorAll('[data-soon]').forEach(function (e) { e.hidden = show; });
  if (page ? !open(page) : !RELEASED.length) { var m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex'; document.head.append(m); }
  if (page && show) import(new URL(page + '.js', location.href.split(/[?#]/)[0].replace(/[^/]*$/, '')).href);
})();
