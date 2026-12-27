(function () {
  'use strict';
  var S = window.SRS, $ = function (id) { return document.getElementById(id); }, SK = 'gulf-cards-state', PK = 'gulf-cards-prefs', MK = 'gulf-cards-mine', LK = 'gulf-cards-log', STK = 'gulf-cards-stars';
  var states = {}, prefs = { topics: [], newN: '10', reverse: false, ml: true }, q = [], cur = null, shown = false, mode = 'cards', mine = [], log = {}, stars = {}, answered = false;
  try { states = JSON.parse(localStorage.getItem(SK)) || {}; prefs = Object.assign(prefs, JSON.parse(localStorage.getItem(PK)) || {}); mine = JSON.parse(localStorage.getItem(MK)) || []; log = JSON.parse(localStorage.getItem(LK)) || {}; stars = JSON.parse(localStorage.getItem(STK)) || {}; } catch (e) {}
  var D = window.DECK.concat(mine);
  $('newN').value = prefs.newN; $('reverse').checked = prefs.reverse; $('mlOn').checked = prefs.ml;
  var topics = D.map(function (c) { return c.topic; }).filter(function (t, i, a) { return a.indexOf(t) === i; });
  function addTopic(t) { topics.indexOf(t) < 0 && topics.push(t); mkTopic(t); }
  topics.forEach(mkTopic);
  function mkTopic(t) { var l = document.createElement('label'), c = document.createElement('input'); c.type = 'checkbox'; c.value = t; c.checked = !prefs.topics.length || prefs.topics.indexOf(t) >= 0; c.onchange = function () { prefs.topics = Array.prototype.filter.call($('topics').querySelectorAll('input'), function (x) { return x.checked; }).map(function (x) { return x.value; }); if (prefs.topics.length === topics.length) prefs.topics = []; save(); build(); }; l.appendChild(c); l.appendChild(document.createTextNode(' ' + t)); $('topics').appendChild(l); }
  function save() { prefs.newN = $('newN').value; prefs.reverse = $('reverse').checked; prefs.ml = $('mlOn').checked; prefs.starOnly = $('starOnly').checked; try { localStorage.setItem(SK, JSON.stringify(states)); localStorage.setItem(PK, JSON.stringify(prefs)); localStorage.setItem(LK, JSON.stringify(log)); localStorage.setItem(STK, JSON.stringify(stars)); localStorage.setItem(MK, JSON.stringify(mine)); } catch (e) {} }
  function dayKey(t) { var d = new Date(t || Date.now()); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function el(tag, cls, text, lang) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (lang) e.lang = lang; return e; }
  function pool() { return $('starOnly').checked ? D.filter(function (c) { return stars[c.id]; }) : D; }
  function build() { q = S.queue(pool(), states, Date.now(), +$('newN').value, prefs.topics); next(); }
  function summary() {
    var s = S.summary(D, states, Date.now()); $('sum').textContent = (q.length + (cur ? 1 : 0)) + ' card(s) to study now · ' + s.seen + ' of ' + s.total + ' seen · ' + s.learned + ' learned well'; $('bar').style.width = (s.seen / s.total * 100) + '%';
    var st = S.streak(log), today = log[dayKey()] || 0; $('streak').textContent = (st ? '🔥 ' + st + ' day' + (st > 1 ? 's' : '') + ' · ' : '') + today + ' reviewed today';
    var f = S.forecast(D, states, Date.now(), 7), box = $('fc'), mx = Math.max.apply(null, f.concat(1)), names = ['Today', 'Tomorrow']; box.textContent = '';
    f.forEach(function (n, i) { var d = new Date(); d.setDate(d.getDate() + i); var col = el('div', 'fcd'), bar = el('i'); bar.style.height = (n / mx * 100) + '%'; col.appendChild(el('b', null, String(n))); var w = el('span', 'fw'); w.appendChild(bar); col.appendChild(w); col.appendChild(el('small', null, names[i] || d.toLocaleDateString('en-GB', { weekday: 'short' }))); box.appendChild(col); });
    $('fcNote').textContent = f[0] ? f[0] + ' review' + (f[0] > 1 ? 's are' : ' is') + ' due today.' : 'Nothing due today. New cards are always ready.';
  }
  function render() {
    var box = $('card'); box.textContent = '';
    if (!cur) { box.appendChild(el('div', 'en', 'All done for now. Come back later for your next review.')); $('show').hidden = true; $('grades').hidden = true; summary(); return; }
    var rev = $('reverse').checked || mode === 'type';
    var front = rev ? [el('div', 'en', cur.en), $('mlOn').checked ? el('div', 'ml', cur.ml, 'ml') : null] : [el('div', 'ar', cur.ar, 'ar')];
    var star = el('button', 'star' + (stars[cur.id] ? ' on' : ''), stars[cur.id] ? '★' : '☆'); star.type = 'button'; star.title = stars[cur.id] ? 'Unstar' : 'Star this card'; star.onclick = function (e) { e.stopPropagation(); if (stars[cur.id]) delete stars[cur.id]; else stars[cur.id] = 1; save(); render(); book(); }; box.appendChild(star);
    front.forEach(function (n) { if (n) box.appendChild(n); });
    $('opts').hidden = mode !== 'quiz'; $('typeBox').hidden = mode !== 'type' || shown; $('nextBtn').hidden = !(mode !== 'cards' && shown);
    if (mode === 'quiz' && !shown) {
      var ob = $('opts'); ob.textContent = '';
      S.quizOptions(pool().length >= 4 ? pool() : D, cur, 4, null, rev ? 'ar' : 'en').forEach(function (c) { var b = el('button', null, rev ? c.ar : c.en, rev ? 'ar' : null); b.type = 'button'; b.onclick = function () { answer(c.id === cur.id ? 2 : 0, c.id === cur.id ? 'Right!' : 'Not quite. It means: ' + cur.en); }; ob.appendChild(b); });
    }
    if (mode !== 'cards' && !shown) { $('show').hidden = true; $('grades').hidden = true; box.appendChild(el('div', 'note', cur.topic)); summary(); return; }
    if (shown) {
      var back = rev ? [el('div', 'ar', cur.ar, 'ar'), el('div', 'tr', cur.tr)] : [el('div', 'tr', cur.tr), el('div', 'en', cur.en), $('mlOn').checked ? el('div', 'ml', cur.ml, 'ml') : null];
      back.forEach(function (n) { if (n) box.appendChild(n); });
      var pv = S.preview(states[cur.id], Date.now()), g = $('grades'); g.textContent = '';
      ['Again', 'Hard', 'Good', 'Easy'].forEach(function (name, i) { var b = el('button'); b.type = 'button'; b.appendChild(document.createTextNode((i + 1) + ' ' + name)); b.appendChild(el('small', null, pv[i])); b.onclick = function () { grade(i); }; g.appendChild(b); });
    }
    box.appendChild(el('div', 'note', cur.topic));
    $('show').hidden = shown || mode !== 'cards'; $('grades').hidden = !shown || mode !== 'cards'; if (mode !== 'cards') $('opts').hidden = true; summary();
  }
  function answer(g, msg) { if (!cur || shown) return; states[cur.id] = S.review(states[cur.id], g, Date.now()); log[dayKey()] = (log[dayKey()] || 0) + 1; if (g === 0) q.splice(Math.min(3, q.length), 0, cur); save(); shown = true; $('fb').textContent = msg; $('fb').className = 'fb ' + (g >= 2 ? 'good' : g === 1 ? 'mid' : 'bad'); render(); say(); }
  function next() { cur = q.shift() || null; shown = false; $('fb').textContent = ''; $('typed').value = ''; render(); if (mode === 'type' && cur) try { $('typed').focus(); } catch (e) {} }
  function show() { if (cur && !shown) { shown = true; render(); if ($('reverse').checked) say(); } }
  function grade(g) { if (!cur || !shown || mode !== 'cards') return; states[cur.id] = S.review(states[cur.id], g, Date.now()); log[dayKey()] = (log[dayKey()] || 0) + 1; if (g === 0) q.splice(Math.min(3, q.length), 0, cur); save(); next(); }
  function say() {
    if (!cur || !window.speechSynthesis) return;
    var u = new SpeechSynthesisUtterance(cur.ar.replace(/\s*\/\s*/g, '، ')); u.lang = 'ar-SA'; u.rate = 0.85;
    var v = speechSynthesis.getVoices().filter(function (x) { return /^ar/i.test(x.lang); }); if (v.length) u.voice = v.filter(function (x) { return /AE|OM|SA/.test(x.lang); })[0] || v[0];
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  }
  $('show').onclick = show; $('card').onclick = function () { if (mode === 'cards') show(); }; $('say').onclick = say;
  Array.prototype.forEach.call(document.querySelectorAll('[data-mode]'), function (b) { b.onclick = function () { mode = b.dataset.mode; Array.prototype.forEach.call(document.querySelectorAll('[data-mode]'), function (x) { x.setAttribute('aria-selected', String(x === b)); }); if (cur) q.unshift(cur); next(); }; });
  $('nextBtn').onclick = next;
  $('check').onclick = function () { var r = S.checkTyped($('typed').value, cur || {}); if (!cur || !$('typed').value.trim()) return; answer(r.ok ? 2 : r.close ? 1 : 0, r.ok ? 'Right! ' + cur.tr : r.close ? 'Almost. The spelling is ' + cur.tr : 'The answer is ' + cur.tr); };
  $('typed').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); if (shown) next(); else $('check').click(); } });
  $('starOnly').checked = !!prefs.starOnly; $('starOnly').onchange = function () { save(); build(); };
  function book() {
    var ul = $('book'), list = $('find').value.trim() ? S.search(D, $('find').value) : D; ul.textContent = '';
    list.slice(0, 200).forEach(function (c) { var li = el('li'), t = el('div'); t.appendChild(el('b', 'ar', c.ar, 'ar')); t.appendChild(el('span', null, ' ' + c.tr + ' · ' + c.en)); t.appendChild(el('small', 'ml', c.ml, 'ml'));
      var sb = el('button', 'star' + (stars[c.id] ? ' on' : ''), stars[c.id] ? '★' : '☆'); sb.type = 'button'; sb.setAttribute('aria-label', 'Star'); sb.onclick = function () { if (stars[c.id]) delete stars[c.id]; else stars[c.id] = 1; save(); book(); };
      var lb = el('button', null, '🔊'); lb.type = 'button'; lb.setAttribute('aria-label', 'Listen'); lb.onclick = function () { var keep = cur; cur = c; say(); cur = keep; };
      li.appendChild(t); li.appendChild(lb); li.appendChild(sb); ul.appendChild(li); });
    if (!list.length) ul.appendChild(el('li', 'note', 'No phrase matches. You can add it as your own card below.'));
  }
  $('find').addEventListener('input', book);
  $('nAdd').onclick = function () {
    var ar = $('nAr').value.trim(), en = $('nEn').value.trim(); if (!ar || !en) { $('nMsg').textContent = 'Arabic and the English meaning are needed.'; return; }
    var c = { id: 'u' + Date.now().toString(36), ar: ar, tr: $('nTr').value.trim() || '-', en: en, ml: $('nMl').value.trim() || '', topic: 'My cards' };
    mine.push(c); D.push(c); save(); ['nAr', 'nTr', 'nEn', 'nMl'].forEach(function (k) { $(k).value = ''; }); $('nMsg').textContent = 'Added to "My cards".';
    if (!$('topics').querySelector('input[value="My cards"]')) addTopic('My cards'); book(); build();
  };
  $('backup').onclick = function () { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'arabic-flashcards', version: 1, states: states, mine: mine, log: log, stars: stars }, null, 1)], { type: 'application/json' })); a.download = 'arabic-cards-progress.json'; document.body.appendChild(a); a.click(); a.remove(); };
  $('restore').onchange = function () { var f = $('restore').files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { try { var b = JSON.parse(String(r.result)); if (b.app !== 'arabic-flashcards') throw 0; states = b.states || {}; mine = b.mine || []; log = b.log || {}; stars = b.stars || {}; D = window.DECK.concat(mine); save(); book(); build(); $('nMsg').textContent = 'Progress restored.'; } catch (e) { $('nMsg').textContent = 'That file is not a progress backup.'; } }; r.readAsText(f); };
  ['reverse', 'mlOn'].forEach(function (k) { $(k).onchange = function () { save(); render(); }; });
  $('newN').onchange = function () { save(); build(); };
  $('reset').onclick = function () { states = {}; save(); build(); };
  document.addEventListener('keydown', function (e) { if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') return; if (e.key === ' ') { e.preventDefault(); show(); } else if (/^[1-4]$/.test(e.key)) grade(+e.key - 1); else if (e.key === 'l' || e.key === 'L') say(); });
  book(); build();
})();
