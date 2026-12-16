// App shell for every signed-in page: brand sidebar (pages, houses, admin View-as, account, ModernTap promo)
// and a footer strip. Load after auth.js and before the page's own script. Pages keep their own ids and
// listeners: their content is moved, never copied. No data is shown until the API answers for this user.
(function () {
  if (!window.MTAuth || !MTAuth.getToken()) return;
  var cfg = window.MODERNTAP || {};
  var PHONE = '(908) 472-5733';                     // ModernTap's public number
  var ICON = {
    overview: '<path d="M3 12l9-8 9 8"/><path d="M5 10v10h14V10"/>',
    houses: '<path d="M3 21h18"/><path d="M5 21V9l7-5 7 5v12"/><path d="M9 21v-6h6v6"/>',
    deep: '<path d="M3 3v18h18"/><path d="M7 14l4-4 3 3 5-6"/>',
    report: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M10 13h6M10 17h6"/>',
    admin: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    guest: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  };
  function svg(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[name] + '</svg>';
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function days() {
    var d = Number(new URLSearchParams(location.search).get('days'));
    return [7, 30, 90].indexOf(d) >= 0 ? d : 30;
  }
  var path = location.pathname.replace(/\/$/, '') || '/';
  var currentHouse = new URLSearchParams(location.search).get('p');

  function navLink(href, icon, label, isCurrent) {
    var a = el('a');
    a.href = href;
    a.innerHTML = svg(icon);                       // static icon markup only
    a.appendChild(document.createTextNode(label));
    if (isCurrent) a.setAttribute('aria-current', 'page');
    return a;
  }

  // Build the shell and move the page into it.
  var shell = el('div', 'mt-shell');
  var side = el('aside', 'mt-side');
  side.setAttribute('aria-label', 'ModernTap menu');
  var content = el('div', 'mt-content');

  var brand = el('a', 'mt-brand');
  brand.href = '/dashboard.html';
  brand.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 9a8 8 0 0 1 12 0"/><path d="M8.5 12a4.5 4.5 0 0 1 7 0"/><circle cx="12" cy="16" r="1.6" fill="currentColor" stroke="none"/></svg>';
  var bt = el('span'); bt.appendChild(document.createTextNode('ModernTap')); bt.appendChild(el('small', null, 'Owner dashboard'));
  brand.appendChild(bt);
  side.appendChild(brand);

  var menuBtn = el('button', 'mt-menu-btn', 'Menu');
  menuBtn.type = 'button';
  menuBtn.setAttribute('aria-expanded', 'false');
  menuBtn.addEventListener('click', function () {
    var open = side.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.textContent = open ? 'Close' : 'Menu';
  });
  side.appendChild(menuBtn);

  var drawer = el('div', 'mt-drawer');
  var adminSlot = el('div'); adminSlot.id = 'mt-side-admin';
  drawer.appendChild(adminSlot);

  var nav = el('nav', 'mt-nav');
  nav.setAttribute('aria-label', 'Pages');
  nav.appendChild(navLink('/dashboard.html?days=' + days(), 'overview', 'Overview', path === '/dashboard.html'));
  nav.appendChild(el('div', 'sec', 'Houses'));
  var houseList = el('div');
  houseList.appendChild(el('div', 'loading', 'Loading…'));
  nav.appendChild(houseList);
  nav.appendChild(el('div', 'sec', 'Reports'));
  var deepLink = navLink('/deepdive.html', 'deep', 'Deep dive', path === '/deepdive.html');
  deepLink.hidden = true;
  nav.appendChild(deepLink);
  var insLink = navLink('/insights.html', 'deep', 'Review insights', path === '/insights.html');
  insLink.hidden = true;
  nav.appendChild(insLink);
  nav.appendChild(navLink('/report.html?days=' + days(), 'report', 'Owner report (PDF)', path === '/report.html'));
  var adminSec = el('div', 'sec', 'ModernTap'); adminSec.hidden = true;
  var adminLink = navLink('/admin.html', 'admin', 'Admin settings', path === '/admin.html'); adminLink.hidden = true;
  nav.appendChild(adminSec);
  nav.appendChild(adminLink);
  drawer.appendChild(nav);

  var promo = el('div', 'mt-promo');
  promo.appendChild(el('b', null, 'Tap it. Love it. Book it again.'));
  promo.appendChild(document.createTextNode('Want plaques at another home, or know an owner who would? '));
  var pl = el('a', null, 'modern-tap.com'); pl.href = cfg.SITE_URL || 'https://modern-tap.com/'; pl.target = '_blank'; pl.rel = 'noopener';
  promo.appendChild(pl);
  promo.appendChild(document.createTextNode(' · ' + PHONE));
  drawer.appendChild(promo);

  var userBox = el('div', 'mt-user');
  var who = el('b', null, ' ');
  var role = el('span', 'role'); role.hidden = true;
  var out = el('button', null, 'Sign out'); out.type = 'button';
  out.addEventListener('click', MTAuth.signOut);
  userBox.appendChild(who); userBox.appendChild(role); userBox.appendChild(out);
  drawer.appendChild(userBox);
  side.appendChild(drawer);

  var foot = el('footer', 'mt-foot');
  foot.appendChild(el('b', null, 'ModernTap'));
  foot.appendChild(el('span', null, 'Smart plaques for Outer Banks vacation rentals'));
  var fl = el('a', null, 'modern-tap.com'); fl.href = cfg.SITE_URL || 'https://modern-tap.com/'; fl.target = '_blank'; fl.rel = 'noopener';
  foot.appendChild(fl);
  foot.appendChild(el('span', null, PHONE));

  // Move the page's own content (with its ids and listeners) into the content column.
  var nodes = Array.prototype.slice.call(document.body.childNodes);
  nodes.forEach(function (n) {
    if (n.nodeType === 1 && (n.tagName === 'SCRIPT' || n.id === 'mt-adminbar')) return;
    content.appendChild(n);
  });
  content.appendChild(foot);
  shell.appendChild(side);
  shell.appendChild(content);
  document.body.insertBefore(shell, document.body.firstChild);
  document.body.classList.add('mt-app');

  // Houses this person can see (same cached call the house switcher uses).
  MTAuth.apiCached('houses', {}, function (d) {
    if (!d || !d.ok) return;
    houseList.textContent = '';
    (d.houses || []).slice().sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); }).forEach(function (h) {
      var a = el('a', 'mt-house', h.name);
      a.href = '/property.html?p=' + encodeURIComponent(h.id) + '&days=' + days();
      if (path === '/property.html' && currentHouse === h.id) a.setAttribute('aria-current', 'page');
      houseList.appendChild(a);
    });
    if (!(d.houses || []).length) houseList.appendChild(el('div', 'loading', 'No houses yet'));
    if (d.user) setUser(d.user);
  }).catch(function () { houseList.textContent = ''; });

  // Called by auth.js whenever a page learns who is signed in.
  function setUser(u) {
    if (!u) return;
    who.textContent = u.name || u.email || '';
    role.textContent = u.viewingAsBy ? u.role + ' · preview' : u.role;
    role.hidden = false;
    deepLink.hidden = !(u.role === 'owner' || u.role === 'admin');
    insLink.hidden = deepLink.hidden;
    var isAdmin = u.role === 'admin' && !u.viewingAsBy;
    adminSec.hidden = !isAdmin;
    adminLink.hidden = !isAdmin;
  }
  window.MTShell = { setUser: setUser };
})();
