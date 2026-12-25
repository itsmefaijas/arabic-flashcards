(function () {
  'use strict';
  var D = window.DECK, S = window.SRS, $ = function (id) { return document.getElementById(id); }, SK = 'gulf-cards-state', PK = 'gulf-cards-prefs';
  var states = {}, prefs = { topics: [], newN: '10', reverse: false, ml: true }, q = [], cur = null, shown = false;
  try { states = JSON.parse(localStorage.getItem(SK)) || {}; prefs = Object.assign(prefs, JSON.parse(localStorage.getItem(PK)) || {}); } catch (e) {}
  $('newN').value = prefs.newN; $('reverse').checked = prefs.reverse; $('mlOn').checked = prefs.ml;
  var topics = D.map(function (c) { return c.topic; }).filter(function (t, i, a) { return a.indexOf(t) === i; });
  topics.forEach(function (t) { var l = document.createElement('label'), c = document.createElement('input'); c.type = 'checkbox'; c.value = t; c.checked = !prefs.topics.length || prefs.topics.indexOf(t) >= 0; c.onchange = function () { prefs.topics = Array.prototype.filter.call($('topics').querySelectorAll('input'), function (x) { return x.checked; }).map(function (x) { return x.value; }); if (prefs.topics.length === topics.length) prefs.topics = []; save(); build(); }; l.appendChild(c); l.appendChild(document.createTextNode(' ' + t)); $('topics').appendChild(l); });
  function save() { prefs.newN = $('newN').value; prefs.reverse = $('reverse').checked; prefs.ml = $('mlOn').checked; try { localStorage.setItem(SK, JSON.stringify(states)); localStorage.setItem(PK, JSON.stringify(prefs)); } catch (e) {} }
  function el(tag, cls, text, lang) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (lang) e.lang = lang; return e; }
  function build() { q = S.queue(D, states, Date.now(), +$('newN').value, prefs.topics); next(); }
  function summary() { var s = S.summary(D, states, Date.now()); $('sum').textContent = (q.length + (cur ? 1 : 0)) + ' card(s) to study now · ' + s.seen + ' of ' + s.total + ' seen · ' + s.learned + ' learned well'; $('bar').style.width = (s.seen / s.total * 100) + '%'; }
  function render() {
    var box = $('card'); box.textContent = '';
    if (!cur) { box.appendChild(el('div', 'en', 'All done for now. Come back later for your next review.')); $('show').hidden = true; $('grades').hidden = true; summary(); return; }
    var front = $('reverse').checked ? [el('div', 'en', cur.en), $('mlOn').checked ? el('div', 'ml', cur.ml, 'ml') : null] : [el('div', 'ar', cur.ar, 'ar')];
    front.forEach(function (n) { if (n) box.appendChild(n); });
    if (shown) {
      var back = $('reverse').checked ? [el('div', 'ar', cur.ar, 'ar'), el('div', 'tr', cur.tr)] : [el('div', 'tr', cur.tr), el('div', 'en', cur.en), $('mlOn').checked ? el('div', 'ml', cur.ml, 'ml') : null];
      back.forEach(function (n) { if (n) box.appendChild(n); });
      var pv = S.preview(states[cur.id], Date.now()), g = $('grades'); g.textContent = '';
      ['Again', 'Hard', 'Good', 'Easy'].forEach(function (name, i) { var b = el('button'); b.type = 'button'; b.appendChild(document.createTextNode((i + 1) + ' ' + name)); b.appendChild(el('small', null, pv[i])); b.onclick = function () { grade(i); }; g.appendChild(b); });
    }
    box.appendChild(el('div', 'note', cur.topic));
    $('show').hidden = shown; $('grades').hidden = !shown; summary();
  }
  function next() { cur = q.shift() || null; shown = false; render(); }
  function show() { if (cur && !shown) { shown = true; render(); if ($('reverse').checked) say(); } }
  function grade(g) { if (!cur || !shown) return; states[cur.id] = S.review(states[cur.id], g, Date.now()); if (g === 0) q.splice(Math.min(3, q.length), 0, cur); save(); next(); }
  function say() {
    if (!cur || !window.speechSynthesis) return;
    var u = new SpeechSynthesisUtterance(cur.ar.replace(/\s*\/\s*/g, '، ')); u.lang = 'ar-SA'; u.rate = 0.85;
    var v = speechSynthesis.getVoices().filter(function (x) { return /^ar/i.test(x.lang); }); if (v.length) u.voice = v.filter(function (x) { return /AE|OM|SA/.test(x.lang); })[0] || v[0];
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  }
  $('show').onclick = show; $('card').onclick = show; $('say').onclick = say;
  ['reverse', 'mlOn'].forEach(function (k) { $(k).onchange = function () { save(); render(); }; });
  $('newN').onchange = function () { save(); build(); };
  $('reset').onclick = function () { states = {}; save(); build(); };
  document.addEventListener('keydown', function (e) { if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') return; if (e.key === ' ') { e.preventDefault(); show(); } else if (/^[1-4]$/.test(e.key)) grade(+e.key - 1); else if (e.key === 'l' || e.key === 'L') say(); });
  build();
})();
