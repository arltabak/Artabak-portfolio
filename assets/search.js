/* Site search and tag filtering.
   - Adds a search button to the header. The search reads the project cards on
     projects.html and the post rows on notes.html, so anything listed there is
     searchable with no extra index to maintain.
   - Makes every tag clickable: it opens projects.html?tag=<tag>, which shows only
     the projects carrying that tag (cards use data-tags for their full tag list). */
(function () {
  var me = document.currentScript || document.querySelector('script[src*="assets/search.js"]');
  var root = new URL('../', me.src).href;           // site root, from /assets/search.js

  function norm(s) { return (s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // "FEA (ABAQUS)" -> ["fea"], "MATLAB / Simulink" -> ["matlab", "simulink"]
  function tagKeys(tag) {
    return norm(tag.replace(/\([^)]*\)/g, '')).split(/\s*\/\s*/).filter(Boolean);
  }
  function tagLabel(tag) { return tag.replace(/\s*\([^)]*\)/g, '').trim(); }
  function wordIn(key, text) {
    var k = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp('(^|[^a-z0-9])' + k + '($|[^a-z0-9])').test(text);
  }
  function itemHasTag(itemTags, filter) {
    var keys = tagKeys(filter);
    return itemTags.some(function (t) {
      var n = norm(t);
      return keys.some(function (k) { return wordIn(k, n); });
    });
  }
  function tagsOf(el) {
    var d = el.getAttribute('data-tags');
    if (d) return d.split('|').map(function (s) { return s.trim(); }).filter(Boolean);
    return Array.prototype.map.call(el.querySelectorAll('.tag'), function (t) { return t.textContent.trim(); });
  }
  function tagHref(tag) { return root + 'projects.html?tag=' + encodeURIComponent(tagLabel(tag)); }

  // ---------- Clickable tags ----------
  Array.prototype.forEach.call(document.querySelectorAll('.tag'), function (t) {
    var tag = t.textContent.trim();
    t.classList.add('tag-link');
    t.title = 'Show projects tagged ' + tagLabel(tag);
    if (t.closest('a')) {
      // tag inside a card link: can't nest links, so handle the click instead
      t.setAttribute('role', 'link');
      t.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); location.href = tagHref(tag); });
    } else {
      var a = document.createElement('a');
      a.className = t.className; a.href = tagHref(tag); a.textContent = t.textContent; a.title = t.title;
      t.parentNode.replaceChild(a, t);
    }
  });

  // ---------- Tag filter on projects.html ----------
  var params = new URLSearchParams(location.search);
  var filter = params.get('tag');
  var main = document.querySelector('main');
  if (filter && main && /projects\.html$|\/$/.test(location.pathname) && document.querySelector('#research')) {
    var items = main.querySelectorAll('.card, .mini');
    var shown = 0;
    Array.prototype.forEach.call(items, function (el) {
      var ok = itemHasTag(tagsOf(el), filter);
      el.hidden = !ok; if (ok) shown++;
    });
    Array.prototype.forEach.call(main.querySelectorAll('section[id]'), function (sec) {
      var any = sec.querySelector('.card:not([hidden]), .mini:not([hidden])');
      sec.hidden = !any;
    });
    var bar = document.createElement('div');
    bar.className = 'filter-bar';
    bar.innerHTML = (shown ? 'Showing ' + shown + ' project' + (shown === 1 ? '' : 's') + ' tagged '
                           : 'No projects tagged ') +
      '<span class="tag">' + esc(filter) + '</span> <a href="projects.html">Clear filter</a>';
    var intro = main.querySelector('.page-intro');
    (intro || main.firstChild).insertAdjacentElement(intro ? 'afterend' : 'beforebegin', bar);
  }

  // ---------- Search ----------
  var nav = document.querySelector('.site-header .nav');
  if (!nav) return;
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'theme-toggle search-toggle';
  btn.setAttribute('aria-label', 'Search');
  btn.title = 'Search (press /)';
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/></svg>';
  nav.insertBefore(btn, nav.querySelector('.theme-toggle:not(.search-toggle)'));

  var box = document.createElement('div');
  box.className = 'sx';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Search the site');
  box.innerHTML =
    '<div class="sx-card">' +
      '<div class="sx-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/></svg>' +
      '<input type="search" placeholder="Search projects and notes" aria-label="Search projects and notes" autocomplete="off">' +
      '<button type="button" class="sx-close" aria-label="Close search">Esc</button></div>' +
      '<div class="sx-results" role="listbox"></div>' +
    '</div>';
  document.body.appendChild(box);
  var input = box.querySelector('input');
  var out = box.querySelector('.sx-results');
  var index = null, loading = null, sel = 0;

  function text(el, q) { var n = el.querySelector(q); return n ? n.textContent.replace(/\s+/g, ' ').trim() : ''; }
  function load() {
    if (loading) return loading;
    function grab(page, kind) {
      return fetch(root + page).then(function (r) { return r.ok ? r.text() : ''; }).then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        return Array.prototype.map.call(doc.querySelectorAll('.card, .mini, .row'), function (el) {
          var sec = el.closest('section');
          var secTitle = sec ? text(sec, '.section-title') : '';
          return {
            kind: kind,
            href: new URL(el.getAttribute('href'), root + page).href,
            title: text(el, 'h3') || text(el, '.mini-title') || text(el, '.row-title'),
            desc: text(el, '.body p') || text(el, '.mini-desc') || text(el, '.row-desc'),
            meta: text(el, '.mini-meta') || text(el, '.row-meta') || secTitle,
            tags: tagsOf(el)
          };
        });
      }).catch(function () { return []; });
    }
    loading = Promise.all([grab('projects.html', 'Project'), grab('notes.html', 'Note')]).then(function (r) {
      index = r[0].concat(r[1]).filter(function (x) { return x.title; });
      return index;
    });
    return loading;
  }

  function render() {
    var q = norm(input.value);
    if (!index) { out.innerHTML = '<p class="sx-empty">Loading…</p>'; return; }
    if (!q) { out.innerHTML = '<p class="sx-empty">Type a keyword, tool or topic, e.g. FEA, machining, MATLAB.</p>'; return; }
    var words = q.split(' ');
    var hits = index.map(function (it) {
      var title = norm(it.title), tags = norm(it.tags.join(' ')), rest = norm(it.desc + ' ' + it.meta + ' ' + it.kind);
      var score = 0;
      for (var i = 0; i < words.length; i++) {
        var w = words[i];
        if (title.indexOf(w) >= 0) score += 3;
        else if (tags.indexOf(w) >= 0) score += 2;
        else if (rest.indexOf(w) >= 0) score += 1;
        else return null;
      }
      return { it: it, score: score };
    }).filter(Boolean).sort(function (a, b) { return b.score - a.score; });
    if (!hits.length) { out.innerHTML = '<p class="sx-empty">No matches for &ldquo;' + esc(input.value) + '&rdquo;.</p>'; return; }
    sel = 0;
    out.innerHTML = hits.map(function (h, i) {
      var it = h.it;
      return '<a class="sx-hit" role="option" href="' + esc(it.href) + '"' + (i === 0 ? ' aria-selected="true"' : '') + '>' +
        '<span class="sx-title">' + esc(it.title) + '</span>' +
        '<span class="sx-meta">' + esc(it.kind) + (it.meta ? ' &middot; ' + esc(it.meta) : '') + '</span>' +
        (it.desc ? '<span class="sx-desc">' + esc(it.desc) + '</span>' : '') +
        (it.tags.length ? '<span class="sx-tags">' + it.tags.map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</span>' : '') +
        '</a>';
    }).join('');
  }
  function move(d) {
    var hits = out.querySelectorAll('.sx-hit');
    if (!hits.length) return;
    hits[sel].removeAttribute('aria-selected');
    sel = (sel + d + hits.length) % hits.length;
    hits[sel].setAttribute('aria-selected', 'true');
    hits[sel].scrollIntoView({ block: 'nearest' });
  }
  function open() {
    box.classList.add('open');
    document.documentElement.classList.add('lb-lock');
    input.value = ''; render();
    load().then(render);
    setTimeout(function () { input.focus(); }, 30);
  }
  function close() {
    box.classList.remove('open');
    document.documentElement.classList.remove('lb-lock');
    btn.focus();
  }

  btn.addEventListener('click', open);
  box.querySelector('.sx-close').addEventListener('click', close);
  box.addEventListener('click', function (e) { if (e.target === box) close(); });
  input.addEventListener('input', render);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Enter') {
      var h = out.querySelectorAll('.sx-hit')[sel];
      if (h) location.href = h.href;
    }
  });
  document.addEventListener('keydown', function (e) {
    if (box.classList.contains('open')) { if (e.key === 'Escape') close(); return; }
    var tag = (e.target.tagName || '').toLowerCase();
    if (e.key === '/' && tag !== 'input' && tag !== 'textarea' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); open(); }
  });
})();
