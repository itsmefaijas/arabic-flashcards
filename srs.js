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
  return { GRADES: GRADES, fresh: fresh, review: review, queue: queue, preview: preview, label: label, summary: summary };
});
