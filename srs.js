/* Small spaced-repetition scheduler (SM-2 style). Browser: window.SRS. Node: require('./srs.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SRS = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var MIN = 60000, DAY = 86400000, GRADES = ['again', 'hard', 'good', 'easy'];
  function fresh() { return { reps: 0, lapses: 0, ease: 2.5, ivl: 0, due: 0, seen: false }; }
  /** grade: 0 again, 1 hard, 2 good, 3 easy. Returns new state; ivl in days. */
  function review(s, grade, now) {
    s = Object.assign(fresh(), s || {}); now = now || Date.now(); var n = Object.assign({}, s, { seen: true });
    if (grade === 0) { n.lapses = s.lapses + (s.reps ? 1 : 0); n.reps = 0; n.ease = Math.max(1.3, s.ease - 0.2); n.ivl = 0; n.due = now + 1 * MIN; return n; }
    if (!s.reps) n.ivl = grade === 1 ? 0.5 : grade === 2 ? 1 : 4;
    else if (s.reps === 1 && grade !== 3) n.ivl = grade === 1 ? Math.max(1, s.ivl * 1.2) : 3;
    else n.ivl = grade === 1 ? s.ivl * 1.2 : grade === 2 ? s.ivl * s.ease : s.ivl * s.ease * 1.3;
    n.ease = Math.max(1.3, s.ease + (grade === 1 ? -0.15 : grade === 3 ? 0.15 : 0));
    n.ivl = Math.round(n.ivl * 10) / 10; n.reps = s.reps + 1; n.due = now + n.ivl * DAY;
    return n;
  }
  /** cards due now (oldest first), then up to newLimit unseen cards in deck order */
  function queue(cards, states, now, newLimit, topics) {
    now = now || Date.now(); var due = [], fresh_ = [];
    cards.forEach(function (c) { if (topics && topics.length && topics.indexOf(c.topic) < 0) return; var s = states[c.id]; if (s && s.seen) { if (s.due <= now) due.push(c); } else fresh_.push(c); });
    due.sort(function (a, b) { return states[a.id].due - states[b.id].due; });
    return due.concat(fresh_.slice(0, newLimit == null ? 10 : newLimit));
  }
  function label(days) { if (days <= 0) return '1 min'; if (days < 1) return Math.round(days * 24) + ' h'; if (days < 30) return Math.round(days) + ' d'; return Math.round(days / 30) + ' mo'; }
  /** preview of the next interval for each grade (for button labels) */
  function preview(s, now) { return GRADES.map(function (g, i) { return label(review(s, i, now).ivl); }); }
  function summary(cards, states, now) { var seen = 0, learned = 0, due = 0; cards.forEach(function (c) { var s = states[c.id]; if (s && s.seen) { seen++; if (s.ivl >= 21) learned++; if (s.due <= (now || Date.now())) due++; } }); return { total: cards.length, seen: seen, learned: learned, due: due }; }
  /** Reviews due on each of the next `days` days (index 0 = today, including overdue). */
  function forecast(cards, states, now, days) {
    now = now || Date.now(); var out = new Array(days || 7).fill(0), start = new Date(now); start.setHours(0, 0, 0, 0);
    cards.forEach(function (c) { var s = states[c.id]; if (!s || !s.seen) return; var d = Math.floor((s.due - start.getTime()) / DAY); if (d < 0) d = 0; if (d < out.length) out[d]++; });
    return out;
  }
  /** Four choices for a quiz: the right meaning and three others, in random order. */
  function quizOptions(cards, card, n, rand, field) {
    var r = rand || Math.random, f = field || 'en', pool = cards.filter(function (c) { return c.id !== card.id && c[f] !== card[f]; }), same = pool.filter(function (c) { return c.topic === card.topic; }), out = [card];
    var pickFrom = function (list) { while (out.length < (n || 4) && list.length) { var c = list.splice(Math.floor(r() * list.length), 1)[0]; if (!out.some(function (o) { return o[f] === c[f]; })) out.push(c); } };
    pickFrom(same.slice()); pickFrom(pool.slice());
    for (var i = out.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = out[i]; out[i] = out[j]; out[j] = t; }
    return out;
  }
  /** Latin spelling without marks, so "salaam" matches "as-salaamu" style answers loosely. */
  function plain(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[ʿʾ'`’‘?،,.!-]/g, '').replace(/\s*\/\s*.*$/, '').replace(/\s+/g, '').replace(/(.)\1+/g, '$1');
  }
  function lev(a, b) { var m = a.length, n = b.length, d = []; for (var i = 0; i <= m; i++) { d[i] = [i]; } for (var j = 1; j <= n; j++) d[0][j] = j; for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; }
  /** Check a typed romanisation: ok when it matches without marks, close when one or two letters are off. */
  function checkTyped(typed, card) {
    var a = plain(typed), b = plain(card.tr), alt = String(card.tr).split('/').map(plain);
    if (!a) return { ok: false, close: false };
    if (alt.indexOf(a) >= 0 || a === b) return { ok: true, close: false };
    var d = Math.min.apply(null, alt.map(function (x) { return lev(a, x); }));
    return { ok: false, close: d <= Math.max(1, Math.floor(b.length / 6)) };
  }
  /** Cards matching words in Arabic, romanisation, English or Malayalam. */
  function search(cards, q) {
    var words = String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
    return cards.filter(function (c) { var hay = (c.ar + ' ' + plain(c.tr) + ' ' + c.tr + ' ' + c.en + ' ' + c.ml + ' ' + c.topic).toLowerCase(); return words.every(function (w) { return hay.indexOf(w) >= 0 || hay.indexOf(plain(w)) >= 0; }); });
  }
  /** Days in a row with at least one review. log: { 'YYYY-MM-DD': count } */
  function streak(log, now) {
    var d = new Date(now || Date.now()), k = function (x) { return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }, n = 0;
    if (!(log || {})[k(d)]) d.setDate(d.getDate() - 1);
    while ((log || {})[k(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  return { forecast: forecast, quizOptions: quizOptions, plain: plain, checkTyped: checkTyped, search: search, streak: streak, GRADES: GRADES, fresh: fresh, review: review, queue: queue, preview: preview, label: label, summary: summary };
});
