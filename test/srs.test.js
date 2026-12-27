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

test('bigger deck with new topics', () => {
  assert.ok(DECK.length >= 100);
  ['Emergency', 'Work', 'Family', 'Feelings'].forEach(t => assert.ok(DECK.some(c => c.topic === t), t));
});

test('forecast and streak', () => {
  const st = { c1: { seen: true, due: now - 5 * 86400000 }, c2: { seen: true, due: now + 1 * 86400000 + 3600000 }, c3: { seen: true, due: now + 30 * 86400000 } };
  const f = S.forecast(DECK, st, now, 7); assert.equal(f.length, 7); assert.equal(f[0], 1); assert.equal(f[1], 1); assert.equal(f.reduce((a, b) => a + b, 0), 2);
  const day = new Date(2027, 0, 10, 12); const key = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const log = {}; [0, 1, 2].forEach(i => { const d = new Date(day); d.setDate(d.getDate() - i); log[key(d)] = 3; });
  assert.equal(S.streak(log, day.getTime()), 3); const tmr = new Date(day); tmr.setDate(tmr.getDate() + 1); assert.equal(S.streak(log, tmr.getTime()), 3);
});

test('quiz options', () => {
  let i = 0; const r = () => ((i++ * 37) % 100) / 100;
  const card = DECK.find(c => c.en === 'Tomorrow'), o = S.quizOptions(DECK, card, 4, r);
  assert.equal(o.length, 4); assert.ok(o.includes(card)); assert.equal(new Set(o.map(x => x.en)).size, 4);
  assert.ok(o.filter(x => x.topic === 'Time').length >= 3, 'prefers the same topic');
});

test('typed answers and search', () => {
  const salam = DECK[0];
  assert.equal(S.checkTyped('as salamu alaykum', salam).ok, true);
  assert.equal(S.checkTyped('as-salaamu ʿalaykum', salam).ok, true);
  assert.equal(S.checkTyped('as salamu alaykom', salam).close, true);
  assert.deepEqual(S.checkTyped('shukran', DECK.find(c => c.en === 'Thank you')), { ok: true, close: false });
  assert.equal(S.checkTyped('naam', DECK.find(c => c.en === 'Yes')).ok, true);
  assert.equal(S.checkTyped('', salam).ok, false);
  assert.ok(S.search(DECK, 'tyre').some(c => c.ar === 'تاير'));
  assert.ok(S.search(DECK, 'വെള്ളം').some(c => c.ar === 'ماي'));
  assert.ok(S.search(DECK, 'شكرا').length >= 1);
});
