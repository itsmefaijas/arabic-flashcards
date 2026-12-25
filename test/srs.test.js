const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../srs.js');
const DECK = require('../deck.js');
const now = Date.UTC(2026, 11, 26);
test('deck is complete', () => {
  assert.ok(DECK.length >= 60);
  DECK.forEach(c => { assert.ok(c.ar && c.tr && c.en && c.ml && c.topic, c.id); assert.ok(/[\u0600-\u06FF]/.test(c.ar), c.id); assert.ok(/[\u0D00-\u0D7F]/.test(c.ml), c.id); });
  assert.equal(new Set(DECK.map(c => c.ar)).size, DECK.length);
});
test('scheduling', () => {
  let s = S.review(null, 2, now); assert.equal(s.ivl, 1); assert.equal(s.reps, 1);
  s = S.review(s, 2, now); assert.equal(s.ivl, 3);
  s = S.review(s, 2, now); assert.equal(s.ivl, 7.5);
  const lapse = S.review(s, 0, now); assert.equal(lapse.reps, 0); assert.equal(lapse.lapses, 1); assert.equal(lapse.due, now + 60000); assert.ok(Math.abs(lapse.ease - 2.3) < 1e-9);
  assert.equal(S.review(null, 3, now).ivl, 4);
  assert.deepEqual(S.preview(null, now), ['1 min', '12 h', '1 d', '4 d']);
});
test('queue and summary', () => {
  const cards = DECK.slice(0, 5), st = { c1: { seen: true, due: now - 1, ivl: 30 }, c2: { seen: true, due: now + 999, ivl: 1 } };
  const q = S.queue(cards, st, now, 2);
  assert.deepEqual(q.map(c => c.id), ['c1', 'c3', 'c4']);
  assert.deepEqual(S.summary(cards, st, now), { total: 5, seen: 2, learned: 1, due: 1 });
  assert.equal(S.queue(DECK, {}, now, 100, ['Numbers']).length, 10);
});
