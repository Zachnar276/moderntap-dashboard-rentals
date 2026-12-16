/* Review insights: the weighting formula.
 *
 * The daily scout only reads and tags reviews. This file does all the math, the same way every time,
 * so a theme's score changes only when the reviews change. It holds no data: reviews arrive after sign-in.
 *
 * For each theme, praise and knocks are scored separately:
 *   - Each review counts a theme once, however often it repeats it.
 *   - Review weight = recency x home similarity.
 *       recency: half weight every 24 months since the stay (floor 0.15; unknown date = 0.5).
 *       similarity: 10+ bedrooms 1.0, 7-9 bedrooms 0.85; oceanfront x1.1, soundfront x0.95.
 *   - Share = weighted reviews mentioning the theme / all weighted reviews.
 *   - Spread = sqrt(homes mentioning it, capped at 5, / 5). Ten guests at one house is that house; ten across
 *     eight houses is the market.
 *   - Score = share x spread, scaled so the top theme in view is 100.
 * Labels:
 *   Pattern  5+ guests across 3+ homes
 *   One home 3+ guests, all at one home
 *   One-off  1-2 guests
 *   Watch    everything else
 *   Rising   (extra) 3+ guests in the last 12 months and its recent share at least 1.5x its earlier share
 * Who it matters to: for each guest group with 5+ reviews, how much more often that group mentions the theme
 * than guests overall (lift). Shown when lift >= 1.5 and at least 3 of that group mention it.
 */
(function (root) {
  var GROUPS = {
    multi_gen: 'Multi-generation families', young_kids: 'Families with young kids', teens: 'Families with teens',
    friends: 'Friends’ trips', couples: 'Couples', event: 'Weddings and reunions', sports: 'Golf and fishing trips'
  };

  function monthsSince(ym, now) {
    var m = /^(\d{4})-(\d{2})/.exec(ym || '');
    if (!m) return null;
    return (now.getFullYear() - Number(m[1])) * 12 + (now.getMonth() + 1 - Number(m[2]));
  }
  function recency(r, now) {
    var age = monthsSince(r.stayed, now);
    if (age == null) age = monthsSince(r.seen, now);
    if (age == null) return 0.5;
    return Math.max(0.15, Math.pow(0.5, Math.max(0, age) / 24));
  }
  function similarity(h) {
    if (!h) return 0.9;
    var s = h.bedrooms >= 10 ? 1 : h.bedrooms >= 7 ? 0.85 : 0.6;
    if (h.location === 'oceanfront') s *= 1.1;
    else if (h.location === 'soundfront') s *= 0.95;
    return s;
  }

  function score(data, opts) {
    opts = opts || {};
    var now = opts.now || new Date();
    var group = opts.group || '';
    var homes = {};
    (data.homes || []).forEach(function (h) { homes[h.code] = h; });
    var labels = {};
    (data.themes || []).forEach(function (t) { labels[t.id] = t.label; });

    var market = (data.reviews || []).filter(function (r) { return !r.owner; });
    var mine = (data.reviews || []).filter(function (r) { return r.owner; });
    var pool = group ? market.filter(function (r) { return r.groups.indexOf(group) >= 0; }) : market;

    var totalW = 0, recentW = 0, olderW = 0;
    pool.forEach(function (r) {
      r._w = recency(r, now) * similarity(homes[r.home]);
      r._recent = (monthsSince(r.stayed || r.seen, now) || 99) <= 12;
      totalW += r._w;
      if (r._recent) recentW += r._w; else olderW += r._w;
    });

    // group sizes over the whole market (for lift)
    var groupN = {}, marketN = market.length;
    market.forEach(function (r) { r.groups.forEach(function (g) { if (GROUPS[g]) groupN[g] = (groupN[g] || 0) + 1; }); });

    function build(kind) {
      var by = {};
      pool.forEach(function (r) {
        var seen = {};
        r[kind].forEach(function (t) {
          if (seen[t]) return; seen[t] = 1;
          var x = by[t] || (by[t] = { id: t, label: labels[t] || t, n: 0, w: 0, homes: {}, recentW: 0, olderW: 0, recentN: 0, notes: [] });
          x.n++; x.w += r._w; x.homes[r.home] = (x.homes[r.home] || 0) + 1;
          if (r._recent) { x.recentW += r._w; x.recentN++; } else x.olderW += r._w;
          if (r.note) x.notes.push({ note: r.note, home: r.home, stayed: r.stayed, rating: r.rating });
        });
      });
      var list = Object.keys(by).map(function (k) {
        var x = by[k];
        var homeCodes = Object.keys(x.homes);
        x.homeCount = homeCodes.length;
        x.share = totalW ? x.w / totalW : 0;
        x.spread = Math.sqrt(Math.min(x.homeCount, 5) / 5);
        x.raw = x.share * x.spread;
        x.kind = x.n <= 2 ? 'One-off' : (x.homeCount === 1 ? 'One home' : (x.n >= 5 && x.homeCount >= 3 ? 'Pattern' : 'Watch'));
        var rs = recentW ? x.recentW / recentW : 0, os = olderW ? x.olderW / olderW : 0;
        x.rising = x.recentN >= 3 && (os === 0 ? rs > 0 : rs >= 1.5 * os);
        x.homeList = homeCodes.sort(function (a, b) { return x.homes[b] - x.homes[a]; })
          .map(function (c) { return { code: c, name: homes[c] ? homes[c].name : c, n: x.homes[c] }; });
        x.notes.sort(function (a, b) { return String(b.stayed).localeCompare(String(a.stayed)); });
        x.notes = x.notes.slice(0, 6);
        // who it matters to (whole market, not the filtered pool)
        if (!group) {
          var overall = market.filter(function (r) { return r[kind].indexOf(k) >= 0; }).length / (marketN || 1);
          x.groups = Object.keys(groupN).filter(function (g) { return groupN[g] >= 5; }).map(function (g) {
            var inG = market.filter(function (r) { return r.groups.indexOf(g) >= 0; });
            var hit = inG.filter(function (r) { return r[kind].indexOf(k) >= 0; }).length;
            return { id: g, label: GROUPS[g], hit: hit, lift: overall ? (hit / inG.length) / overall : 0 };
          }).filter(function (g) { return g.lift >= 1.5 && g.hit >= 3; })
            .sort(function (a, b) { return b.lift - a.lift; });
        } else x.groups = [];
        // your homes on this theme
        x.yoursPraise = mine.filter(function (r) { return r.praise.indexOf(k) >= 0; }).length;
        x.yoursKnock = mine.filter(function (r) { return r.knock.indexOf(k) >= 0; }).length;
        x.yoursKnockHomes = uniq(mine.filter(function (r) { return r.knock.indexOf(k) >= 0; }).map(function (r) { return r.home; }));
        return x;
      });
      var max = list.reduce(function (m, x) { return Math.max(m, x.raw); }, 0) || 1;
      list.forEach(function (x) { x.score = Math.round(x.raw / max * 100); });
      list.sort(function (a, b) { return b.raw - a.raw || b.n - a.n; });
      return list;
    }

    function uniq(a) { return a.filter(function (v, i) { return a.indexOf(v) === i; }); }

    // coverage
    var comps = (data.homes || []).filter(function (h) { return !h.owner && h.status !== 'excluded'; });
    var done = comps.filter(function (h) { return h.status === 'done'; });
    var last = (data.homes || []).map(function (h) { return h.lastChecked; }).filter(Boolean).sort().pop() || '';

    // your homes vs the market
    var yours = (data.homes || []).filter(function (h) { return h.owner; }).map(function (h) {
      var rs = mine.filter(function (r) { return r.home === h.code; });
      function top(kind) {
        var c = {};
        rs.forEach(function (r) { r[kind].forEach(function (t) { c[t] = (c[t] || 0) + 1; }); });
        return Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }).slice(0, 3).map(function (t) { return { id: t, label: labels[t] || t, n: c[t] }; });
      }
      return { code: h.code, name: h.name, reviews: rs.length, praise: top('praise'), knock: top('knock') };
    });

    return {
      praise: build('praise'), knock: build('knock'),
      coverage: { comps: comps.length, done: done.length, pct: comps.length ? Math.round(done.length / comps.length * 100) : 0,
        reviews: market.length, poolReviews: pool.length, lastChecked: last },
      yours: yours, groups: GROUPS, groupCounts: groupN
    };
  }

  var api = { score: score, GROUPS: GROUPS, _recency: recency, _similarity: similarity };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MTInsights = api;
})(this);
