// Sign in with Google + calls to the signed-in API. Used by every dashboard page.
// The Google ID token lives in sessionStorage only (cleared when the tab closes) and expires after ~1 hour.
(function () {
  var cfg = window.MODERNTAP;
  var KEY = 'mt_id_token';
  var VIEW_KEY = 'mt_view_as';   // admin-only "View as" preview (read-only, checked again on the server)

  function getToken() {
    try { return sessionStorage.getItem(KEY); } catch (e) { return null; }
  }
  function setToken(t) {
    try { sessionStorage.setItem(KEY, t); } catch (e) { /* private mode: stays signed in for this page only */ }
  }
  function getViewAs() {
    try { return sessionStorage.getItem(VIEW_KEY) || ''; } catch (e) { return ''; }
  }
  function setViewAs(email) {
    try { if (email) sessionStorage.setItem(VIEW_KEY, email); else sessionStorage.removeItem(VIEW_KEY); } catch (e) { /* ignore */ }
  }
  function signOut() {
    try { sessionStorage.clear(); } catch (e) { /* ignore */ }
    if (window.google && google.accounts && google.accounts.id) google.accounts.id.disableAutoSelect();
    location.href = '/';
  }

  /** POST to the Apps Script API with the token in the body (never in the address). */
  function api(action, params) {
    var token = getToken();
    if (!token) { signOut(); return Promise.reject(new Error('signed_out')); }
    var body = Object.assign({ action: action, token: token }, params || {});
    var viewAs = getViewAs();
    if (viewAs && !body.noViewAs) body.viewAs = viewAs;
    delete body.noViewAs;
    return fetch(cfg.API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },   // avoids a CORS preflight
      body: JSON.stringify(body),
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (!data.ok && body.viewAs && (data.error === 'view_as_unknown' || data.error === 'admin_only')) {
          // The preview target was removed or isn't allowed: drop the preview instead of signing out.
          setViewAs('');
          location.reload();
          throw new Error('view_as_ended');
        }
        if (!data.ok && (data.error === 'signed_out' || data.error === 'not_authorized')) {
          signOut();
          throw new Error(data.error);
        }
        return data;
      });
  }

  /** Pages that need a signed-in user call this first. */
  function requireSignIn() {
    if (!getToken()) { location.replace('/'); return false; }
    return true;
  }

  /**
   * Same as api(), but shows the last answer for this page straight away (kept in this tab only) and then
   * the fresh one. onData(data, fromCache) can run twice. Never use it for private deep dive data.
   */
  function apiCached(action, params, onData) {
    var key = 'mtc:' + action + ':' + JSON.stringify(params || {}) + ':' + getViewAs();
    var hadCache = false;
    try {
      var hit = sessionStorage.getItem(key);
      if (hit) { hadCache = true; onData(JSON.parse(hit), true); }
    } catch (e) { /* no cache: fine */ }
    return api(action, params).then(function (data) {
      if (data && data.ok) { try { sessionStorage.setItem(key, JSON.stringify(data)); } catch (e) { /* storage full */ } }
      onData(data, false);
      return data;
    }, function (err) { if (!hadCache) throw err; });
  }

  /**
   * Admin bar on every signed-in page: "View as" any user (read-only preview), checked again on the server.
   * Shown to admins, and while an admin is previewing someone else.
   */
  var BAR_CSS = '.mt-adminbar{display:flex;flex-wrap:wrap;justify-content:center;gap:8px 12px;align-items:center;background:#12313f;color:#fff;padding:7px 14px;font:600 13px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif}' +
    '.mt-adminbar.previewing{background:#4a2f86}' +
    '.mt-adminbar select{font:inherit;font-weight:600;border-radius:999px;border:0;padding:4px 10px;max-width:70vw}' +
    '.mt-adminbar button{font:inherit;background:#fff;color:#4a2f86;border:0;border-radius:999px;padding:4px 12px;cursor:pointer}' +
    '.mt-adminbar a{color:#cfe8f3}' +
    '@media print{.mt-adminbar{display:none!important}}';
  function showViewAs(user) {
    ['viewas-banner', 'mt-adminbar'].forEach(function (id) { var old = document.getElementById(id); if (old) old.remove(); });
    if (window.MTShell) MTShell.setUser(user);
    if (!user || !(user.role === 'admin' || user.viewingAsBy)) return;
    var slot = document.getElementById('mt-side-admin');   // the sidebar, when the page has one
    if (!document.getElementById('mt-adminbar-css')) {
      var st = document.createElement('style'); st.id = 'mt-adminbar-css'; st.textContent = BAR_CSS; document.head.appendChild(st);
    }
    var bar = document.createElement('div');
    bar.id = 'mt-adminbar';
    bar.className = 'mt-adminbar' + (slot ? ' side' : '') + (user.viewingAsBy ? ' previewing' : '');
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Admin view switcher');
    var label = document.createElement('label');
    label.textContent = user.viewingAsBy ? 'Previewing (read-only) as ' : 'Admin · view as ';
    var sel = document.createElement('select');
    var me = document.createElement('option');
    me.value = ''; me.textContent = 'Me (admin)';
    sel.appendChild(me);
    if (user.viewingAsBy) {
      var cur = document.createElement('option');
      cur.value = user.email; cur.textContent = (user.name || user.email) + ' · ' + user.role; cur.selected = true;
      sel.appendChild(cur);
    }
    label.appendChild(sel);
    bar.appendChild(label);
    if (user.viewingAsBy) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = 'Exit preview';
      b.addEventListener('click', function () { setViewAs(''); location.reload(); });
      bar.appendChild(b);
    }
    var admin = document.createElement('a');
    admin.href = '/admin.html'; admin.textContent = 'Admin settings';
    bar.appendChild(admin);
    sel.addEventListener('change', function () { setViewAs(sel.value); location.reload(); });
    if (slot) slot.appendChild(bar); else document.body.insertBefore(bar, document.body.firstChild);

    // Fill the list of people (cached in this tab; asked as the real admin, never as the preview).
    function fill(users) {
      (users || []).forEach(function (u) {
        if (u.email === user.email && user.viewingAsBy) return;
        var o = document.createElement('option');
        o.value = u.email; o.textContent = (u.name || u.email) + ' · ' + u.role;
        sel.appendChild(o);
      });
    }
    var LKEY = 'mt_viewas_list';
    var cached = null;
    try { cached = JSON.parse(sessionStorage.getItem(LKEY) || 'null'); } catch (e) {}
    if (cached) { fill(cached); return; }
    api('viewAsList', { noViewAs: true }).then(function (d) {
      if (d && d.ok) { try { sessionStorage.setItem(LKEY, JSON.stringify(d.users)); } catch (e) {} fill(d.users); }
    }).catch(function () { /* the bar still works for "Me" */ });
  }

  window.MTAuth = { getToken: getToken, setToken: setToken, signOut: signOut, api: api, requireSignIn: requireSignIn,
                    getViewAs: getViewAs, setViewAs: setViewAs, showViewAs: showViewAs, apiCached: apiCached };
})();
