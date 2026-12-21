/* UI: state in localStorage, rendering, events. All calculations live in the other modules. */
(function () {
  'use strict';
  var P = window.Pedi, U = P.util, R = P.record, D = P.dosing, E = P.ead, A = P.anthro, V = P.vitals, N = P.notes;
  var C = P.data.content;
  var KEY_STATE = 'pedi.state.v1', KEY_TPL = 'pedi.templates.v1', KEY_LANG = 'pedi.lang';

  /* ---------- storage (every access guarded) ---------- */
  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function lsJson(k, dflt) { try { var v = JSON.parse(lsGet(k)); return v && typeof v === 'object' ? v : dflt; } catch (e) { return dflt; } }

  function freshPatient() { return { st: R.emptyState(), risk: {}, lme: {}, ov: { bottle: {}, hours: {}, days: {} }, vale: { risk: {}, riskTxt: {}, struct: {}, items: {} }, mchatAns: {} }; }
  var saved = lsJson(KEY_STATE, null);
  var S = freshPatient();
  if (saved && saved.st) {
    Object.keys(S.st).forEach(function (k) { if (saved.st[k] !== undefined) S.st[k] = saved.st[k]; });
    S.st.pd = Object.assign({ mg: '', mf: '', al: '', ps: '' }, saved.st.pd || {});
    S.risk = saved.risk || {}; S.lme = saved.lme || {};
    S.vale = Object.assign(S.vale, saved.vale || {}); S.mchatAns = saved.mchatAns || {};
    S.ov = { bottle: (saved.ov && saved.ov.bottle) || {}, hours: (saved.ov && saved.ov.hours) || {}, days: (saved.ov && saved.ov.days) || {} };
  }
  var TPL = lsJson(KEY_TPL, {});            // { es: {key: text}, en: {...}, snip: {es:{}, en:{}} }
  var lang = lsGet(KEY_LANG) || ((navigator.language || 'es').slice(0, 2) === 'en' ? 'en' : 'es');
  if (lang !== 'en') lang = 'es';

  function persist() { lsSet(KEY_STATE, JSON.stringify(S)); }
  function persistTpl() { lsSet(KEY_TPL, JSON.stringify(TPL)); }

  /* ---------- helpers ---------- */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function t(k) { return P.i18n.t(k, lang); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function chip(tone, text) { return '<span class="chip ' + tone + '">' + esc(text) + '</span>'; }
  function signed(z) { return (z > 0 ? '+' : z < 0 ? '\u2212' : '') + Math.abs(z); }
  function toast(msg) {
    var el = $('#toast'); el.textContent = msg; el.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(function () { el.hidden = true; }, 1600);
  }
  function copy(text, btn) {
    function done() { toast(t('copied')); }
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(done, fallback); } else fallback();
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { /* ignore */ }
      document.body.removeChild(ta);
    }
  }
  function tplEff() {
    var d = N.defaults(lang), o = (TPL[lang] || {}), r = {};
    Object.keys(d).forEach(function (k) { r[k] = typeof o[k] === 'string' ? o[k] : d[k]; });
    return r;
  }
  function snipEff() {
    var d = N.snippetDefaults(lang), o = ((TPL.snip || {})[lang] || {}), r = {};
    Object.keys(d).forEach(function (k) { r[k] = typeof o[k] === 'string' ? o[k] : d[k]; });
    return r;
  }

  var ICONS = {
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', pulse: '<path d="M3 12h3l3-7 4 14 3-7h5"/>', person: '<circle cx="12" cy="8" r="4"/><path d="M5 21c1-4 4-6 7-6s6 2 7 6"/>',
    pill: '<rect x="8" y="3" width="8" height="18" rx="3"/><path d="M8 10h8"/>', list: '<path d="M9 11l2 2 4-4"/><rect x="4" y="3" width="16" height="18" rx="2"/>', doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h7"/>', star: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>'
  };
  function ico(n) { return '<span class="ico"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[n] + '</svg></span>'; }
  var FLOWER = '<svg class="flower" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#0e5f63"/><g fill="#fff"><ellipse cx="16" cy="8.6" rx="4" ry="5.2"/><ellipse cx="16" cy="8.6" rx="4" ry="5.2" transform="rotate(72 16 16)"/><ellipse cx="16" cy="8.6" rx="4" ry="5.2" transform="rotate(144 16 16)"/><ellipse cx="16" cy="8.6" rx="4" ry="5.2" transform="rotate(216 16 16)"/><ellipse cx="16" cy="8.6" rx="4" ry="5.2" transform="rotate(288 16 16)"/></g><circle cx="16" cy="16" r="3.6" fill="#f3b63f"/></svg>';
  function emptyState() { return '<div class="empty-state">' + FLOWER + '<p><b>' + esc(t('empty.title')) + '</b><br>' + esc(t('empty.body')) + '</p></div>'; }

  /* ---------- i18n of static markup ---------- */
  function applyLang() {
    document.documentElement.lang = lang;
    document.title = t('app.title');
    $$('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    $$('[data-i18n-ph]').forEach(function (el) { el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph'))); });
    $$('#langSwitch button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang)); });
    var meta = $('meta[name="description"]'); if (meta && lang === 'en') meta.setAttribute('content', 'Pediatric calculator: WHO anthropometry, vital signs, EAD-3 development and syrup dosing. Data never leaves the browser.');
    buildStrips(); buildPdFields(); fillForm();
    buildDose(); renderMore(); valeKey = null; mchatBuilt = false; renderResults(true);
  }

  /* ---------- form ---------- */
  function buildPdFields() {
    $('#pdFields').innerHTML = E.AREAS.map(function (a) {
      return '<label class="fld"><span>' + esc(U.L(a.name, lang)) + '</span><input type="text" inputmode="numeric" data-pd="' + a.key + '" aria-label="' + esc(U.L(a.name, lang) + ' ' + t('ead.pdShort')) + '"></label>';
    }).join('');
  }
  var FIELD_SEL = '#form [name], .strip [name], #mchatBody [name]';
  function buildStrips() {
    $$('.strip').forEach(function (box) {
      var type = { dob: 'date', date: 'date', weeks: 'text' };
      box.innerHTML = box.getAttribute('data-fields').split(',').map(function (n) {
        var ph = n === 'weeks' ? ' inputmode="decimal" placeholder="40"' : '';
        return '<label class="fld"><span>' + esc(t(n === 'dob' ? 'f.dob' : n === 'date' ? 'f.date' : 'f.weeks')) + '</span><input type="' + type[n] + '" name="' + n + '"' + ph + '>' +
          (n === 'date' ? '<small>' + esc(t('f.date.hint')) + '</small>' : n === 'weeks' ? '<small>' + esc(t('f.weeks.hint')) + '</small>' : '') + '</label>';
      }).join('');
    });
  }
  function fillForm() {
    $$(FIELD_SEL).forEach(function (el) { el.value = S.st[el.name] == null ? '' : S.st[el.name]; });
    $$('[data-pd]').forEach(function (el) { el.value = S.st.pd[el.getAttribute('data-pd')] || ''; });
    $('#doseWeight').value = S.st.weight || '';
  }
  document.addEventListener('input', function (ev) {
    var el = ev.target;
    if (el.name && Object.prototype.hasOwnProperty.call(S.st, el.name) && el.closest('#form, .strip, #mchatBody')) {
      S.st[el.name] = el.value;
      $$('[name="' + el.name + '"]').forEach(function (o) { if (o !== el) o.value = el.value; });   // mirror shared fields
    } else if (el.getAttribute && el.getAttribute('data-pd')) S.st.pd[el.getAttribute('data-pd')] = el.value;
    else return;
    if (el.name === 'weight') $('#doseWeight').value = el.value;
    persist(); renderResults(); if (el.name === 'weight') updateDose();
  });
  $('#doseWeight').addEventListener('input', function (ev) {
    S.st.weight = ev.target.value; var w = $('#form [name="weight"]'); if (w) w.value = ev.target.value;
    persist(); renderResults(); updateDose();
  });

  /* ---------- results ---------- */
  var noteSkeletonBuilt = false;
  function buildResultsSkeleton() {
    $('#results').innerHTML =
      '<div id="resBody"></div>' +
      '<section class="notebox" id="noteBox"><div class="noterow"><h2 id="noteTitle"></h2><button type="button" class="btn" id="noteCopy"></button></div>' +
      '<textarea id="noteText" spellcheck="true"></textarea><p class="hint" id="noteHint"></p></section>';
    $('#noteCopy').addEventListener('click', function () { copy($('#noteText').value); });
    noteSkeletonBuilt = true;
  }

  function ageText(a) {
    var en = lang === 'en', p = [];
    function u(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
    if (a.y) p.push(u(a.y, en ? 'year' : 'año', en ? 'years' : 'años'));
    if (a.m || a.y) p.push(u(a.m, en ? 'month' : 'mes', en ? 'months' : 'meses'));
    p.push(u(a.d, en ? 'day' : 'día', en ? 'days' : 'días'));
    return p.join(' ');
  }
  function ageBlock(o) {
    var html = '<div class="age-row"><div><b>' + esc(ageText(o.ageParts)) + '</b><span>' + esc(t('res.age')) + '</span></div>';
    var w = U.num(S.st.weeks);
    if (U.isNum(w) && w < 40 && o.ead && o.ead.corrected) {
      html += '<div><b>' + esc(ageText(o.ead.corrected)) + '</b><span>' + esc(t('res.ageCorrected')) + '</span></div>';
    }
    if (o.anthro && o.anthro.bmi) html += '<div><b>' + esc(o.anthro.bmi) + '</b><span>' + esc(t('res.bmi')) + ' (kg/m\u00b2)</span></div>';
    return html + '</div>';
  }

  function indicatorRow(key, ind) {
    var name = U.L(A.TEXT[key].names, lang), main = name.split(' \u00b7 ')[0], sub = name.split(' \u00b7 ')[1] || '';
    var h = '<div class="irow"><div class="name">' + esc(main) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div><div>';
    if (!ind.ok) return h + '<span class="na">' + esc(U.L(ind.msg, lang)) + '</span></div></div>';
    var tone = ind.implausible ? 'bad' : ind.normal ? 'ok' : Math.abs(ind.z) > 2 ? 'bad' : 'warn';
    var pos = Math.max(0, Math.min(100, (ind.z + 4) / 8 * 100));
    var pct = ind.pct < 0.1 ? '<0.1' : ind.pct > 99.9 ? '>99.9' : (Math.round(ind.pct * 10) / 10);
    h += '<div class="dx">' + chip(tone, 'Z ' + signed(ind.z) + ' \u00b7 P' + pct) + ' ' + esc(U.L(ind.dx, lang)) + '</div>' +
      '<div class="ruler n-' + tone + '" role="img" aria-label="Z ' + signed(ind.z) + '"><i style="left:' + pos.toFixed(1) + '%"></i></div>' +
      '<div class="ticks" aria-hidden="true"><span>\u22124</span><span>\u22123</span><span>\u22122</span><span>\u22121</span><span>0</span><span>+1</span><span>+2</span><span>+3</span><span>+4</span></div>';
    if (ind.range && !ind.normal) h += '<div class="meta">' + esc(t('res.expected')) + ': ' + esc(ind.range) + '</div>';
    if (ind.implausible) h += '<div class="callout">' + esc(lang === 'en' ? 'Implausible value: check the measurement.' : 'Valor biológicamente improbable: verifique la medición.') + '</div>';
    return h + '</div></div>';
  }

  function anthroBlock(o) {
    var h = '<section><h2>' + ico('chart') + esc(t('res.anthro')) + '</h2><div class="rows">', na = [], any = false;
    A.ORDER.forEach(function (k) {
      var ind = o.anthro.indicators[k];
      if (!ind) return;
      if (!ind.ok && ind.msg && U.L(ind.msg, lang) === U.L(A.TEXT[k].outAge, lang)) { na.push(U.L(A.TEXT[k].names, lang).split(' \u00b7 ')[0]); return; }
      any = true; h += indicatorRow(k, ind);
    });
    h += '</div>';
    if (!any) h += '<p class="empty">' + esc(t('res.noInputs')) + '</p>';
    if (na.length) h += '<details><summary>' + esc(t('res.notApplicable')) + '</summary><ul><li>' + na.map(esc).join('</li><li>') + '</li></ul></details>';
    return h + '</section>';
  }

  function bpBlock(v) {
    var bp = v.bp, h = '<h3>' + esc(t('bp.title')) + '</h3>';
    if (!bp) return '';
    if (bp.error) return h + '<p class="callout info">' + esc(t(bp.error === 'sex' ? 'bp.sex' : bp.error === 'age' ? 'bp.age' : 'bp.height')) + '</p>';
    h += '<p class="hint">' + esc(bp.under1 ? t('bp.under1') : t('bp.heightPct') + ': P' + bp.heightPct) + '</p>';
    var cur = bp.short ? true : false, st = S.st;
    h += '<div class="tablewrap"><table><thead><tr><th>' + esc(t('bp.col.pct')) + '</th><th>' + esc(t('bp.sysShort')) + '</th><th>' + esc(t('bp.diaShort')) + '</th></tr></thead><tbody>';
    [['P50', bp.p50], ['P90', bp.p90], ['P95', bp.p95], ['P95 + 12', bp.p95p12]].forEach(function (r) {
      h += '<tr><td>' + r[0] + '</td><td>' + r[1][0] + '</td><td>' + r[1][1] + '</td></tr>';
    });
    if (cur) h += '<tr><td class="cur">' + esc(t('bp.current')) + '</td><td class="cur">' + esc(U.num(st.sbp)) + '</td><td class="cur">' + esc(U.num(st.dbp)) + '</td></tr>';
    h += '</tbody></table></div>';
    if (cur) {
      var L = V.LEVELS[bp.level];
      h += '<p style="margin-top:8px">' + chip(L.tone, U.L(L, lang)) + ' <b>' + esc(t('bp.map')) + ' ' + bp.map + '</b></p>';
      if (bp.under1) h += '<p class="hint">' + esc(t('bp.under1note')) + '</p>';
    }
    return h;
  }
  function rateBlock(kind, r) {
    var h = '<h3>' + esc(t(kind + '.title')) + '</h3><p>' + esc(t('range.normal')) + ': <b>' + esc(r.range.replace(' a ', lang === 'en' ? ' to ' : ' a ')) + '</b> ';
    if (r.status) h += chip(r.status === 'normal' ? 'ok' : 'warn', V.statusText(kind, r.status, lang));
    return h + '</p>';
  }
  function vitalsBlock(o) {
    var v = o.vitals;
    return '<section><h2>' + ico('pulse') + esc(t('res.vitals')) + '</h2>' + bpBlock(v) + (v.hr ? rateBlock('hr', v.hr) : '') + (v.rr ? rateBlock('rr', v.rr) : '') + '</section>';
  }

  function eadBlock(o) {
    var e = o.ead, h = '<section><h2>' + ico('person') + esc(t('res.ead')) + '</h2>';
    if (!e || !e.rango) return h + '<p class="empty">' + esc(t('ead.outAge')) + '</p></section>';
    h += '<p><b>' + esc(E.rangeFull(e.rango, lang)) + '</b></p>';
    var any = e.areas.some(function (a) { return U.isNum(a.pd); });
    if (!any) h += '<p class="hint">' + esc(t('ead.enter')) + '</p>';
    h += '<div class="tablewrap"><table><thead><tr><th>' + esc(t('ead.area')) + '</th><th>' + esc(t('ead.pdShort')) + '</th><th>' + esc(t('ead.pt')) + '</th><th>' + esc(t('ead.zone')) + '</th></tr></thead><tbody>';
    e.areas.forEach(function (a) {
      var z = a.zone ? E.ZONES[a.zone] : null;
      h += '<tr><td>' + esc(U.L(a.area.name, lang)) + '</td><td>' + (U.isNum(a.pd) ? a.pd : '\u2013') + '</td><td>' + (U.isNum(a.pt) ? a.pt : '\u2013') + '</td><td>' +
        (z ? '<span class="chip zone ' + z.tone + '">' + esc(U.L(z, lang)) + '</span>' : (a.notFound ? '<span class="hint">' + esc(t('ead.notFound')) + '</span>' : '')) + '</td></tr>';
    });
    h += '</tbody></table></div>';
    if (any) h += '<p class="callout">' + esc(t('ead.ocr')) + '</p>';
    [[e.rango - 1, 'ead.itemsPrev'], [e.rango, 'ead.items'], [e.rango + 1, 'ead.itemsNext']].forEach(function (x) {
      if (x[0] < 1 || x[0] > 12) return;
      var items = E.items(x[0]), keys = Object.keys(items);
      if (!keys.length) return;
      h += '<details' + (x[0] === e.rango ? ' open' : '') + '><summary>' + esc(t(x[1])) + ' \u2013 ' + esc(E.rangeFull(x[0], lang)) + '</summary>';
      if (lang === 'en') h += '<p class="hint">' + esc(t('ead.itemsNote')) + '</p>';
      keys.forEach(function (k) {
        h += '<div class="group-title">' + esc(k) + '</div><ul>' + items[k].map(function (i) { return '<li>' + esc(i.item + '. ' + i.text) + '</li>'; }).join('') + '</ul>';
      });
      h += '</details>';
    });
    return h + '</section>';
  }

  function renderResults(force) {
    if (!noteSkeletonBuilt) buildResultsSkeleton();
    $('#noteTitle').innerHTML = ico('doc') + esc(t('res.note')); $('#noteCopy').textContent = t('note.copy'); $('#noteHint').textContent = t('note.hint');
    var o = R.compute(S.st, lang, tplEff());
    var body = $('#resBody');
    if (!o.valid) {
      var bad = S.st.dob && U.toDay(S.st.dob) !== null && U.toDay(S.st.date || '') !== null;
      var msg = bad ? '<p class="empty">' + esc(t('res.badDates')) + '</p>' : emptyState();
      body.innerHTML = msg; $('#eadResults').innerHTML = msg; setEadNote('', force);
      setNote(t('note.needDob'), force); $('#noteCopy').disabled = true;
      renderVale(o); renderMchat(o);
      return;
    }
    $('#noteCopy').disabled = false;
    body.innerHTML = '<section>' + ageBlock(o) + '</section>' + anthroBlock(o) + vitalsBlock(o);
    $('#eadResults').innerHTML = '<section>' + ageBlock(o) + '</section>' + eadBlock(o);
    setEadNote(o.eadReport || '', force);
    setNote(o.note, force);
    renderVale(o); renderMchat(o);
  }
  function setEadNote(text, force) {
    var ta = $('#eadNote'); $('#eadCopy').disabled = !text;
    if (document.activeElement === ta && !force) return;
    if (ta.value !== text) ta.value = text;
  }
  $('#eadCopy').addEventListener('click', function () { copy($('#eadNote').value); });
  function setNote(text, force) {
    var ta = $('#noteText');
    if (document.activeElement === ta && !force) return;
    if (ta.value !== text) ta.value = text;
  }


  /* ---------- VALE tab ---------- */
  var valeKey = null;
  function yn(name, val) {
    return '<span class="yn" role="radiogroup">' +
      '<label><input type="radio" name="' + esc(name) + '" value="Y"' + (val === 'Y' ? ' checked' : '') + '><span>' + esc(t('vale.yes')) + '</span></label>' +
      '<label><input type="radio" name="' + esc(name) + '" value="N"' + (val === 'N' ? ' checked' : '') + '><span>' + esc(t('vale.no')) + '</span></label></span>';
  }
  function renderVale(o) {
    var box = $('#valeBody'); if (!box) return;
    if (!o.valid) { valeKey = null; box.innerHTML = emptyState(); return; }
    var VA = P.vale, months = o.ageMonthsTotal, rango = VA.rangeOf(months);
    if (rango < 0) { valeKey = null; box.innerHTML = '<p class="empty">' + esc(t('vale.outAge')) + '</p>'; return; }
    var key = lang + '|' + rango + '|' + (months < 24) + '|' + VA.vestFor(months).length;
    if (key !== valeKey) {
      valeKey = key;
      var D = P.data.vale, h = '<p class="hint">' + esc(t('vale.intro')) + '</p>';
      h += '<section class="card"><h2>' + ico('pulse') + esc(t('vale.risk')) + '</h2>' + VA.riskFor(months).map(function (q) {
        return '<div class="qrow"><div class="q">' + esc(q.q) + '</div>' + yn('vale:risk:' + q.id, S.vale.risk[q.id]) +
          (q.detail ? '<input type="text" class="detail" data-valetxt="' + q.id + '" placeholder="' + esc(t('vale.detail')) + '" value="' + esc(S.vale.riskTxt[q.id] || '') + '">' : '') + '</div>';
      }).join('') + '</section>';
      h += '<section class="card"><h2>' + ico('person') + esc(t('vale.struct')) + '</h2><div class="tablewrap"><table><thead><tr><th></th><th>' + esc(t('vale.present')) + '</th><th>' + esc(t('vale.intact')) + '</th></tr></thead><tbody>' +
        D.struct.map(function (x) {
          var v = S.vale.struct[x.id] || {};
          return '<tr><td>' + esc(x.name) + '</td><td>' + yn('vale:sp:' + x.id, v.p) + '</td><td>' + yn('vale:si:' + x.id, v.i) + '</td></tr>';
        }).join('') + '</tbody></table></div></section>';
      function itemRows(list) {
        return list.map(function (x) {
          return '<div class="qrow"><div class="q">' + (x.cat ? '<span class="chip cat">' + esc(t('cat.' + x.cat)) + '</span> ' : '<span class="chip cat">' + esc(t('cat.V')) + '</span> ') + esc(x.q) +
            '<small>' + esc(t('vale.observe')) + ': ' + esc(x.obs) + '</small></div>' + yn('vale:it:' + x.id, S.vale.items[x.id]) + '</div>';
        }).join('');
      }
      h += '<section class="card"><h2>' + ico('list') + esc(t('vale.items')) + '</h2><p class="hint">' + esc(t('vale.range')) + ': <b>' + esc(D.ranges[rango].label) + '</b></p>' + itemRows(VA.itemsFor(rango)) + '</section>';
      var vest = VA.vestFor(months);
      if (vest.length) h += '<section class="card"><h2>' + ico('pulse') + esc(t('vale.vest')) + '</h2>' + itemRows(vest) + '</section>';
      var home = VA.homeFor(rango), areas = {};
      home.forEach(function (x) { (areas[x.area] = areas[x.area] || []).push(x.text); });
      h += '<section class="card"><details><summary>' + esc(t('vale.home')) + ' \u2013 ' + esc(D.ranges[rango].label) + '</summary>' + Object.keys(areas).map(function (a) {
        return '<div class="group-title">' + esc(a) + '</div><ul>' + areas[a].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
      }).join('') + '</details></section>';
      h += '<section class="card" id="valeResult"></section>';
      box.innerHTML = h;
    }
    $('#valeBody')._months = months;
    var r = VA.compute(months, { risk: S.vale.risk, struct: S.vale.struct, items: S.vale.items });
    var res = $('#valeResult'), L = U.L;
    var out = '<h2>' + ico('star') + esc(t('vale.result')) + '</h2><p>' + chip(r.fail ? 'bad' : 'ok', L(r.fail ? { es: 'Falla', en: 'Fail' } : { es: 'Pasa', en: 'Pass' }, lang)) +
      ' <span class="hint">' + r.answered + ' / ' + r.total + ' ' + esc(t('vale.answered')) + '</span></p>' +
      '<p>' + esc(t('vale.counts')) + ': <b>' + r.riskPos + '</b> \u00b7 ' + esc(t('vale.countStruct')) + ': <b>' + r.structPos + '</b> \u00b7 ' + esc(t('vale.countItems')) + ': <b>' + r.itemPos + '</b></p>' +
      '<p>' + esc(L(r.fail ? VA.TEXT.fail : VA.TEXT.pass, lang)) + '</p>';
    if (r.routeRisk) out += '<p class="callout">' + esc(L(VA.TEXT.risk, lang)) + '</p>';
    if (r.routeStruct) out += '<p class="callout">' + esc(L(VA.TEXT.struct, lang)) + '</p>';
    if (r.answered < r.total) out += '<p class="hint">' + esc(t('vale.pending')) + '</p>';
    out += '<h3>' + esc(t('report.title')) + '</h3><textarea id="valeReport" spellcheck="true"></textarea>' +
      '<p><button type="button" class="btn" id="valeCopy">' + esc(t('vale.copy')) + '</button></p><p class="hint">' + esc(t('vale.source')) + '</p>';
    var prev = $('#valeReport') && document.activeElement === $('#valeReport') ? $('#valeReport').value : null;
    res.innerHTML = out;
    $('#valeReport').value = prev !== null ? prev : VA.summary(r, lang, { ans: { risk: S.vale.risk, struct: S.vale.struct, items: S.vale.items }, txt: S.vale.riskTxt });
  }
  $('#valeBody').addEventListener('change', function (ev) {
    var el = ev.target, n = el.name || '';
    if (n.indexOf('vale:') !== 0) return;
    var p = n.split(':'), kind = p[1], id = p[2];
    if (kind === 'risk') S.vale.risk[id] = el.value;
    else if (kind === 'it') S.vale.items[id] = el.value;
    else { S.vale.struct[id] = S.vale.struct[id] || {}; S.vale.struct[id][kind === 'sp' ? 'p' : 'i'] = el.value; }
    persist(); renderResults();
  });
  $('#valeBody').addEventListener('input', function (ev) {
    var id = ev.target.getAttribute('data-valetxt'); if (!id) return;
    S.vale.riskTxt[id] = ev.target.value; persist(); var rep0 = $('#valeReport'); if (rep0) { var vr = P.vale.compute($('#valeBody')._months || 0, { risk: S.vale.risk, struct: S.vale.struct, items: S.vale.items }); rep0.value = P.vale.summary(vr, lang, { ans: { risk: S.vale.risk, struct: S.vale.struct, items: S.vale.items }, txt: S.vale.riskTxt }); }
  });
  $('#valeBody').addEventListener('click', function (ev) {
    if (ev.target.id === 'valeCopy') copy($('#valeReport').value);
  });

  /* ---------- m-CHAT tab ---------- */
  var mchatBuilt = false;
  function mchatScoreNow() { return U.num(S.st.mchat); }
  function renderMchat(o) {
    var box = $('#mchatBody'); if (!box) return;
    var M = P.mchat;
    if (!mchatBuilt) {
      mchatBuilt = true;
      var h = '<section class="card"><p>' + esc(t('mchat.intro')) + '</p>' + (lang === 'en' ? '<p class="hint">' + esc(t('mchat.itemsEs')) + '</p>' : '') +
        '<p><a class="btn ghost small" href="' + esc(C.links.mchat) + '" target="_blank" rel="noopener">' + esc(t('mchat.open')) + '</a></p>';
      M.ITEMS.forEach(function (it, k) {
        var i = k + 1;
        h += '<div class="qrow"><div class="q"><b>' + i + '.</b> ' + esc(it.q) + (it.ex ? '<small>' + esc(t('mchat.example')) + ': ' + esc(it.ex) + '</small>' : '') + '</div>' + yn('mchat:' + i, S.mchatAns[i]) + '</div>';
      });
      h += '<div class="mscore"><label class="fld"><span>' + esc(t('mchat.score')) + '</span><input type="text" inputmode="numeric" name="mchat"><small>' + esc(t('mchat.scoreHint')) + '</small></label>' +
        '<button type="button" class="btn ghost small" id="mchatReset">' + esc(t('mchat.reset')) + '</button></div>' +
        '<div id="mchatResult"></div><div id="mchatWindow" class="hint"></div><p class="hint">' + esc(t('mchat.copyright')) + '</p></section>';
      box.innerHTML = h;
      $('[name="mchat"]', box).value = S.st.mchat || '';
    }
    var sc = mchatScoreNow(), res = $('#mchatResult');
    if (U.isNum(sc) && sc >= 0 && sc <= M.N) {
      var lv = M.level(sc), bad = [];
      for (var i = 1; i <= M.N; i++) if (M.atRisk(i, S.mchatAns)) bad.push(i);
      res.innerHTML = '<p>' + chip(lv === 'low' ? 'ok' : lv === 'mid' ? 'warn' : 'bad', t('mchat.score') + ': ' + sc) + ' <span class="hint">' + M.answered(S.mchatAns) + ' / ' + M.N + ' ' + esc(t('mchat.answered')) + '</span></p>' +
        (bad.length ? '<p>' + esc(t('mchat.atRisk')) + ': <b>' + bad.join(', ') + '</b></p>' : '') +
        '<p>' + esc(U.L(M.TEXT[lv], lang)) + '</p><h3>' + esc(t('report.title')) + '</h3><textarea id="mchatReport" spellcheck="true"></textarea>' +
        '<p><button type="button" class="btn" id="mchatCopy">' + esc(t('mchat.copy')) + '</button></p>';
      $('#mchatReport').value = M.report(S.mchatAns, sc, lang, o.valid && !o.mchatApplies);
    } else res.innerHTML = '';
    $('#mchatWindow').textContent = o.valid ? t(o.mchatApplies ? 'mchat.window' : 'mchat.outWindow') : '';
  }
  $('#mchatBody').addEventListener('change', function (ev) {
    var n = ev.target.name || ''; if (n.indexOf('mchat:') !== 0) return;
    S.mchatAns[n.split(':')[1]] = ev.target.value;
    S.st.mchat = String(P.mchat.scoreAns(S.mchatAns)); $('#mchatBody [name="mchat"]').value = S.st.mchat;
    persist(); renderResults();
  });
  $('#mchatBody').addEventListener('click', function (ev) {
    if (ev.target.id === 'mchatCopy') copy($('#mchatReport').value);
    if (ev.target.id !== 'mchatReset') return;
    S.mchatAns = {}; S.st.mchat = ''; $$('#mchatBody input[type=radio]').forEach(function (c) { c.checked = false; });
    $('#mchatBody [name="mchat"]').value = ''; persist(); renderResults();
  });

  /* ---------- dose tab ---------- */
  function miniInput(label, kind, key, value) {
    return '<label class="mini">' + esc(label) + '<input type="text" inputmode="decimal" data-ov="' + kind + '" data-key="' + esc(key) + '" value="' + esc(value == null ? '' : value) + '"></label>';
  }
  function rowHtml(r) {
    var side = '';
    (r.fields || []).forEach(function (f) {
      if (f === 'bottle') side += miniInput(t('dose.bottle'), 'bottle', r.id, r.bottle);
      else if (f === 'hours') side += miniInput(t('dose.hours'), 'hours', r.id, r.hours);
      else if (f === 'days') side += miniInput(t('dose.days'), 'days', r.id, r.days);
      else if (f === 'days_po') side += miniInput(t('dose.daysPO'), 'days', 'az_po', r.daysPO);
    });
    return '<div class="drow" data-row="' + esc(r.id) + '"><div><div class="lbl">' + esc(r.label) + (r.hint ? '<small>' + esc(r.hint) + '</small>' : '') + '</div>' +
      '<p class="txt" data-txt></p><div class="warnline" data-warn></div></div><div class="side">' + side +
      '<button type="button" class="btn ghost small" data-copy>' + esc(t('dose.copy')) + '</button></div></div>';
  }
  function buildDose() {
    var w = U.num(S.st.weight), secs = D.sections(U.isNum(w) && w > 0 ? w : 0, S.ov, lang);
    var h = '<div id="doseMsg"></div>';
    secs.forEach(function (s) {
      h += '<section class="dsec" data-sec="' + esc(s.id) + '"><h2>' + ico('pill') + esc(s.title) + '</h2>';
      if (s.presentation || (s.bottleKey && !s.bottleLocked)) {
        h += '<div class="bottle-line">' + (s.presentation ? '<span>' + esc(t('dose.presentation')) + ': <b>' + esc(s.presentation) + '</b></span>' : '');
        if (s.bottleKey && !s.bottleLocked) h += miniInput(s.id === 'ivermectina' ? t('dose.ivermectinBottle') : t('dose.bottle'), 'bottle', s.bottleKey, s.bottle);
        h += '</div>';
      }
      var notes = (s.notes || []).concat(s.extraHint ? [s.extraHint] : []);
      if (notes.length) h += '<div class="notes">' + notes.map(function (n) { return '<p>' + esc(n) + '</p>'; }).join('') + '</div>';
      if (s.fixed) {
        h += '<h3>' + esc(s.fixedTitle || t('dose.fixed')) + '</h3>' + s.fixed.map(function (f) {
          return '<div class="drow" data-fixed><div><div class="lbl">' + esc(f.label) + (f.hint ? '<small>' + esc(f.hint) + '</small>' : '') + '</div><p class="txt" data-txt-fixed>' + esc(f.text) + '</p></div>' +
            '<div class="side"><button type="button" class="btn ghost small" data-copy>' + esc(t('dose.copy')) + '</button></div></div>';
        }).join('') + '<h3 style="margin-top:14px">' + esc(s.weightTitle || t('dose.byWeight')) + '</h3>';
      }
      h += s.rows.map(rowHtml).join('') + '</section>';
    });
    $('#doseBody').innerHTML = h;
    updateDose();
  }
  function updateDose() {
    var w = U.num(S.st.weight), ok = U.isNum(w) && w > 0;
    $('#doseMsg').innerHTML = ok ? '' : '<p class="callout info">' + esc(t('dose.enterWeight')) + '</p>';
    var secs = D.sections(ok ? w : 0, S.ov, lang);
    secs.forEach(function (s) {
      s.rows.forEach(function (r) {
        var el = $('[data-row="' + r.id + '"]'); if (!el) return;
        $('[data-txt]', el).textContent = ok ? (r.text || '\u2014') : '';
        $('[data-warn]', el).innerHTML = ok && r.warns ? r.warns.map(function (x) { return chip('bad', x); }).join(' ') : '';
      });
    });
  }
  $('#doseBody').addEventListener('input', function (ev) {
    var el = ev.target, kind = el.getAttribute('data-ov'); if (!kind) return;
    var key = el.getAttribute('data-key'), v = U.num(el.value);
    if (U.isNum(v) && v > 0) S.ov[kind][key] = v; else delete S.ov[kind][key];
    persist(); updateDose();
  });
  $('#doseBody').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-copy]'); if (!b) return;
    var row = b.closest('.drow'); copy($('.txt', row).textContent);
  });

  /* ---------- "More" tab ---------- */
  function renderMore() {
    // risk factors
    var found = [];
    var h = '<h2>' + ico('list') + esc(t('more.risk')) + '</h2>';
    C.risk.forEach(function (g) {
      h += '<div class="group-title">' + esc(U.L(g.title, lang)) + '</div>';
      g.items.forEach(function (it) {
        var on = !!S.risk[it.id]; if (on) found.push(U.L(it, lang));
        h += '<label class="check"><input type="checkbox" data-risk="' + esc(it.id) + '"' + (on ? ' checked' : '') + '><span>' + esc(U.L(it, lang)) + '</span></label>';
      });
    });
    h += '<p id="riskSummary" style="margin-top:10px"></p>';
    $('#riskBlock').innerHTML = h; updateRiskSummary();

    // LME
    h = '<h2>' + ico('list') + esc(t('more.lme')) + '</h2>';
    C.lme.forEach(function (q, i) {
      h += '<label class="check"><input type="checkbox" data-lme="' + i + '"' + (S.lme[i] ? ' checked' : '') + '><span>' + esc(U.L(q, lang)) + ' <b>(' + esc(t('lme.yes')) + ')</b></span></label>';
    });
    h += '<p id="lmeSummary" style="margin-top:10px"></p>';
    $('#lmeBlock').innerHTML = h; updateLme();

    $('#milestonesBlock').innerHTML = '<h2>' + esc(t('more.milestones')) + '</h2><ul>' + C.hitos.map(function (m) { return '<li>' + esc(U.L(m, lang)) + '</li>'; }).join('') + '</ul>';
    $('#linksBlock').innerHTML = '<h2>' + esc(t('more.links')) + '</h2><ul><li><a href="' + esc(C.links.vale) + '" target="_blank" rel="noopener">' + esc(t('link.vale')) + '</a></li><li><a href="' + esc(C.links.mchat) + '" target="_blank" rel="noopener">' + esc(t('link.mchat')) + '</a></li></ul>';

    // templates
    var d = N.defaults(lang), eff = tplEff();
    h = '<div class="noterow"><h2>' + esc(t('more.templates')) + '</h2><button type="button" class="btn ghost small" id="tplRestore">' + esc(t('tpl.restore')) + '</button></div><p class="hint">' + esc(t('tpl.hint')) + '</p><div class="tplgrid">';
    N.TEMPLATE_KEYS.forEach(function (k) {
      h += '<label class="fld"><span>' + esc(t('tpl.' + k)) + '</span><textarea data-tpl="' + k + '">' + esc(eff[k]) + '</textarea></label>';
    });
    $('#templatesBlock').innerHTML = h + '</div>';

    var sn = snipEff();
    h = '<h2>' + esc(t('more.snippets')) + '</h2><div class="tplgrid">';
    ['foods', 'adolescent'].forEach(function (k) {
      h += '<div class="fld"><span>' + esc(t('snip.' + k)) + '</span><textarea data-snip="' + k + '">' + esc(sn[k]) + '</textarea><div><button type="button" class="btn ghost small" data-snipcopy="' + k + '">' + esc(t('dose.copy')) + '</button></div></div>';
    });
    $('#snippetsBlock').innerHTML = h + '</div>';
  }
  function updateRiskSummary() {
    var found = [];
    C.risk.forEach(function (g) { g.items.forEach(function (it) { if (S.risk[it.id]) found.push(U.L(it, lang)); }); });
    $('#riskSummary').innerHTML = found.length
      ? '<b>' + esc(t('risk.found')) + '</b> ' + esc(found.join('; ')) + ' <span class="hint">(' + found.length + ' ' + esc(t('risk.count')) + ')</span>'
      : esc(t('risk.none'));
  }
  function updateLme() {
    var any = C.lme.some(function (q, i) { return S.lme[i]; });
    $('#lmeSummary').innerHTML = chip(any ? 'warn' : 'ok', t(any ? 'lme.no' : 'lme.ok'));
  }
  $('#tab-more').addEventListener('input', function (ev) {
    var el = ev.target;
    if (el.hasAttribute('data-risk')) { S.risk[el.getAttribute('data-risk')] = el.checked; if (!el.checked) delete S.risk[el.getAttribute('data-risk')]; persist(); updateRiskSummary(); }
    else if (el.hasAttribute('data-lme')) { var i = el.getAttribute('data-lme'); if (el.checked) S.lme[i] = true; else delete S.lme[i]; persist(); updateLme(); }
    else if (el.hasAttribute('data-tpl')) {
      var k = el.getAttribute('data-tpl'); TPL[lang] = TPL[lang] || {};
      if (el.value === N.defaults(lang)[k]) delete TPL[lang][k]; else TPL[lang][k] = el.value;
      persistTpl(); renderResults(true);
    } else if (el.hasAttribute('data-snip')) {
      var s = el.getAttribute('data-snip'); TPL.snip = TPL.snip || {}; TPL.snip[lang] = TPL.snip[lang] || {};
      if (el.value === N.snippetDefaults(lang)[s]) delete TPL.snip[lang][s]; else TPL.snip[lang][s] = el.value;
      persistTpl();
    }
  });
  $('#tab-more').addEventListener('click', function (ev) {
    var el = ev.target;
    if (el.id === 'tplRestore') {
      if (!window.confirm(t('confirm.restore'))) return;
      delete TPL[lang]; if (TPL.snip) delete TPL.snip[lang];
      persistTpl(); renderMore(); renderResults(true); toast(t('toast.saved'));
    } else if (el.hasAttribute('data-snipcopy')) {
      copy($('[data-snip="' + el.getAttribute('data-snipcopy') + '"]').value);
    }
  });

  /* ---------- tabs, language, new patient ---------- */
  function showTab(name) {
    $$('#tabs [data-tab]').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-tab') === name)); });
    $$('.tabpanel').forEach(function (p) { p.hidden = p.id !== 'tab-' + name; });
    lsSet('pedi.tab', name);
  }
  $('#tabs').addEventListener('click', function (ev) { var b = ev.target.closest('[data-tab]'); if (b) showTab(b.getAttribute('data-tab')); });
  $('#tabs').addEventListener('keydown', function (ev) {
    if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
    var tabs = $$('#tabs [data-tab]'), i = tabs.indexOf(document.activeElement); if (i < 0) return;
    var n = tabs[(i + (ev.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]; n.focus(); showTab(n.getAttribute('data-tab'));
  });
  $('#langSwitch').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-lang]'); if (!b || b.getAttribute('data-lang') === lang) return;
    lang = b.getAttribute('data-lang'); lsSet(KEY_LANG, lang); applyLang();
  });
  $('#btnNew').addEventListener('click', function () {
    if (!window.confirm(t('confirm.new'))) return;
    S = freshPatient(); persist(); valeKey = null; mchatBuilt = false; fillForm(); buildDose(); renderMore(); renderResults(true); window.scrollTo(0, 0);
  });

  /* ---------- theme ---------- */
  function applyTheme(th) {
    if (th === 'light' || th === 'dark') document.documentElement.setAttribute('data-theme', th); else document.documentElement.removeAttribute('data-theme');
    $$('#themeSwitch button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-theme-set') === (th === 'light' || th === 'dark' ? th : 'auto'))); });
  }
  $('#themeSwitch').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-theme-set]'); if (!b) return;
    var th = b.getAttribute('data-theme-set'); lsSet('pedi.theme', th); applyTheme(th);
  });
  applyTheme(lsGet('pedi.theme'));

  /* ---------- start ---------- */
  applyLang();
  var tab = lsGet('pedi.tab'); showTab(['ead','dose','vale','mchat','more'].indexOf(tab) >= 0 ? tab : 'record');
  window.addEventListener('beforeunload', persist);
})();
