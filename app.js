/* جمهورية النيل — الواجهة */
(function () {
  'use strict';
  var N = window.NILE;
  var SAVE = 'nile.president.v1';
  var app = document.getElementById('app');
  var sheet = document.getElementById('sheet');
  var sheetBody = document.getElementById('sheet-body');
  var toastEl = document.getElementById('toast');
  var S = null;

  var ICON = { p: '👥', e: '💰', a: '🎖️', s: '🛡️', m: '🏛️' };
  var COLOR = { p: 'var(--people)', e: 'var(--economy)', a: 'var(--army)', s: 'var(--security)' };
  var ARROW = { up: '↑', dn: '↓' };

  function save() {
    try { localStorage.setItem(SAVE, JSON.stringify({ st: S, at: Date.now() })); } catch (e) {}
  }
  function loadSave() {
    try {
      var raw = localStorage.getItem(SAVE);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || !o.st || !o.st.v) return null;
      if (o.st.phase === 'over') return null;
      return o.st;
    } catch (e) { return null; }
  }
  function clearSave() { try { localStorage.removeItem(SAVE); } catch (e) {} }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.classList.remove('on'); }, 1800);
  }

  function statRow(k) {
    var v = Math.round(S[k]);
    var warn = v < 25 ? ' warn' : '';
    return '<div class="stat">' +
      '<span class="ico">' + ICON[k] + '</span>' +
      '<span class="nm">' + N.NAMES[k] + '</span>' +
      '<span class="bar' + warn + '"><span style="width:' + v + '%;background:' + COLOR[k] + '"></span></span>' +
      '<span class="val">' + v + '</span>' +
      '</div>';
  }

  function hud() {
    return '<div class="hud">' + ['p', 'e', 'a', 's'].map(statRow).join('') +
      '<div class="treasury' + (S.m < 0 ? ' neg' : '') + '">' +
        '<span class="lbl">' + ICON.m + ' الخزينة</span>' +
        '<span class="amt">' + Math.round(S.m) + ' مليار ج.ن</span>' +
      '</div></div>';
  }

  function topBar() {
    return '<div class="top">' +
      '<div class="brand"><span class="crest">🦅</span><div><b>جمهورية النيل</b><i>مكتب الرئيس</i></div></div>' +
      '<div style="display:flex;gap:7px">' +
        '<div class="chip"><b>' + S.day + '</b><i>اليوم</i></div>' +
        '<div class="chip"><b>' + S.term + '/' + N.TERMS + '</b><i>الفترة</i></div>' +
      '</div></div>';
  }

  function ticker() {
    if (!S.headline) return '';
    return '<div class="ticker"><span class="dot"></span><span class="txt">' + S.headline + '</span></div>';
  }

  function hintHtml(opt) {
    var h = N.hintOf(opt);
    if (!h.length) return '';
    return '<span class="h">' + h.map(function (x) {
      var cls = x.dir === 'up' ? 'up' : 'dn';
      if (x.cash && x.dir === 'up') cls += ' cash';
      return '<span class="hint ' + cls + '">' + (x.cash ? '💰' : ICON[x.k]) + ' ' + x.name + ' ' + ARROW[x.dir] + (x.strong ? ARROW[x.dir] : '') + '</span>';
    }).join('') + '</span>';
  }

  function deltaChips(list) {
    if (!list || !list.length) return '';
    return '<div class="deltas">' + list.map(function (d) {
      var cls = d.v > 0 ? 'up' : 'dn';
      var sign = d.v > 0 ? '+' : '−';
      var val = d.k === 'm' ? (Math.abs(d.v) + ' مليار') : Math.abs(d.v);
      return '<span class="dchip ' + cls + '">' + ICON[d.k] + ' ' + d.name + ' <bdi dir="ltr">' + sign + val + '</bdi></span>';
    }).join('') + '</div>';
  }

  function foot() {
    return '<div class="foot">' +
      '<button class="btn btn-ghost" data-act="history">السجل</button>' +
      '<button class="btn btn-ghost" data-act="rules">إزاي بتتلعب</button>' +
      '</div>';
  }

  /* ---------- screens ---------- */

  function home() {
    var saved = loadSave();
    return '<div class="home">' +
      '<div class="seal">🦅</div>' +
      '<div class="kick">لعبة قرارات</div>' +
      '<h1>جمهورية النيل</h1>' +
      '<p class="sub">انت الرئيس. كل يوم بيجيلك قرار، وكل قرار بيحرّك الشعب والاقتصاد والجيش والأمن.</p>' +
      '<div class="rules">' +
        '<div><span>🗳️</span><span>٣ فترات، كل فترة ١٥ يوم، وفي آخرها انتخابات.</span></div>' +
        '<div><span>👥</span><span>الشعب هو اللي بيحدد الانتخابات. لو مش راضي، هتخسر.</span></div>' +
        '<div><span>⚠️</span><span>لو أي مؤشر وصل صفر، حكمك يخلص على طول.</span></div>' +
        '<div><span>💾</span><span>اللعبة بتتحفظ لوحدها، تقدر ترجع تكمّل في أي وقت.</span></div>' +
      '</div>' +
      (saved
        ? '<button class="btn btn-primary" data-act="resume">كمّل من يوم ' + saved.day + ' ←</button>' +
          '<div style="height:9px"></div><button class="btn btn-dark" data-act="new">حكم جديد من الأول</button>'
        : '<button class="btn btn-primary" data-act="new">ابدأ الحكم ←</button>') +
      '<p class="meta">بلد خيالي بالكامل. أي تشابه مع أي دولة حقيقية صدفة.</p>' +
      '</div>';
  }

  function decision() {
    var card = N.findCard(S.cur);
    if (!card) return '';
    var opts = card.opts.map(function (o, i) {
      var locked = N.optionLocked(S, o);
      return '<button class="opt' + (locked ? ' locked' : '') + '" data-act="pick" data-i="' + i + '"' + (locked ? ' disabled' : '') + '>' +
        '<span class="kbd">' + (i + 1) + '</span><span class="t">' + o.t + '</span>' + hintHtml(o) + '</button>';
    }).join('');
    return topBar() + hud() + ticker() +
      '<div class="card">' +
        '<div class="eyebrow"><span class="who">' + card.who + '</span><span class="tag">' + card.tag + '</span></div>' +
        '<h2>' + card.title + '</h2>' +
        '<div class="body">' + card.body + '</div>' +
      '</div>' +
      '<div class="opts">' + opts + '</div>' +
      foot();
  }

  function outcome() {
    var r = S.lastResult || { title: '', text: '', deltas: [] };
    var over = !!S.over;
    return topBar() + hud() + ticker() +
      '<div class="card">' +
        '<div class="eyebrow"><span class="who">نتيجة القرار</span><span class="tag">اليوم ' + S.day + '</span></div>' +
        '<div class="verdict">' + r.title + '</div>' +
        '<div class="quote">' + r.text + '</div>' +
        deltaChips(r.deltas) +
      '</div>' +
      '<div class="opts"><button class="btn btn-primary" data-act="next">' + (over ? 'شوف اللي حصل ←' : 'اليوم التالي ←') + '</button></div>' +
      foot();
  }

  function event() {
    var ev = S.pendingEvent;
    if (!ev) return '';
    var label = ev.k === 'good' ? 'خبر حلو' : (ev.k === 'bad' ? 'خبر وحش' : 'خبر');
    return topBar() + hud() +
      '<div class="card">' +
        '<div class="eyebrow"><span class="who">خبر عاجل</span><span class="tag">' + label + '</span></div>' +
        '<h2>' + ev.h + '</h2>' +
        '<div class="body">' + ev.t + '</div>' +
        deltaChips(ev.deltas) +
      '</div>' +
      '<div class="opts"><button class="btn btn-primary" data-act="next2">' + (S.over ? 'شوف اللي حصل ←' : 'كمّل ←') + '</button></div>' +
      foot();
  }

  function election() {
    var el = S.election || { votes: 0, need: 50, passed: false, turnout: 50 };
    var pct = el.votes;
    return '<div class="elect">' +
      '<div class="kick">انتخابات الفترة ' + el.term + '</div>' +
      '<h1>' + (el.passed ? 'كسبت الفترة' : 'خسرت الانتخابات') + '</h1>' +
      '<p class="sub">نسبة المشاركة <bdi dir="ltr">' + el.turnout + '%</bdi> — محتاج <bdi dir="ltr">' + el.need + '%</bdi> على الأقل</p>' +
      '<div class="big"><bdi dir="ltr">' + pct + '</bdi><small>%</small></div>' +
      '<div class="gauge"><div class="track"><div class="fill" id="fill" style="width:0"></div></div>' +
        '<div class="mark" style="right:' + el.need + '%"></div>' +
      '</div>' +
      '<div class="mlabel" style="text-align:right">خط الخسارة: <bdi dir="ltr">' + el.need + '%</bdi></div>' +
      '<div class="tally">' +
        '<div class="row"><span>👥 رضا الشعب</span><b>' + Math.round(S.p) + '%</b></div>' +
        '<div class="row"><span>💰 الاقتصاد</span><b>' + Math.round(S.e) + '%</b></div>' +
        '<div class="row"><span>🎖️ الجيش</span><b>' + Math.round(S.a) + '%</b></div>' +
        '<div class="row"><span>🛡️ الأمن</span><b>' + Math.round(S.s) + '%</b></div>' +
      '</div>' +
      '<p class="sub" style="margin-bottom:18px">' + (el.passed ? 'الشعب مديك فترة كمان.' : 'الشارع قال كلمته.') + '</p>' +
      '<button class="btn ' + (el.passed ? 'btn-primary' : 'btn-dark') + '" data-act="afterElection">' + (el.passed ? 'ابدأ الفترة الجديدة ←' : 'شوف النهاية ←') + '</button>' +
      '</div>';
  }

  function over() {
    var o = S.over || { reason: 'election' };
    var end = (window.ENDINGS || {})[o.reason] || (window.ENDINGS || {}).election;
    var win = o.reason === 'win';
    var cells = [
      ['أيام في الحكم', S.day],
      ['فترات كاملة', Math.max(0, S.term - (win ? 0 : 1))],
      ['رضا الشعب', Math.round(S.p) + '%'],
      ['الاقتصاد', Math.round(S.e) + '%'],
      ['الجيش', Math.round(S.a) + '%'],
      ['الأمن', Math.round(S.s) + '%']
    ].map(function (c) {
      return '<div class="cell"><i>' + c[0] + '</i><b>' + c[1] + '</b></div>';
    }).join('');
    return '<div class="end">' +
      '<div class="badge ' + (win ? 'win' : 'lose') + '">' + end.badge + '</div>' +
      '<h1>' + end.title + '</h1>' +
      '<p class="story">' + end.story + '</p>' +
      '<div class="stats">' + cells + '</div>' +
      '<div style="height:14px"></div>' +
      '<button class="btn btn-primary" data-act="new">حكم جديد ←</button>' +
      '<div style="height:9px"></div>' +
      '<button class="btn btn-ghost" data-act="history">السجل الكامل</button>' +
      '</div>';
  }

  function render() {
    if (!S) { app.innerHTML = home(); return; }
    switch (S.phase) {
      case 'decision': app.innerHTML = decision(); break;
      case 'outcome': app.innerHTML = outcome(); break;
      case 'event': app.innerHTML = event(); break;
      case 'election': app.innerHTML = election(); break;
      case 'over': app.innerHTML = over(); break;
      default: app.innerHTML = home();
    }
    if (S.phase === 'election') {
      var fill = document.getElementById('fill');
      if (fill) setTimeout(function () { fill.style.width = S.election.votes + '%'; }, 60);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    save();
  }

  /* ---------- sheets ---------- */

  function openSheet(html) {
    sheetBody.innerHTML = html;
    sheet.classList.remove('hidden');
  }
  function closeSheet() { sheet.classList.add('hidden'); }

  function historySheet() {
    var items = (S && S.history) ? S.history.slice().reverse() : [];
    var body = items.length
      ? items.map(function (h) {
          return '<div class="item"><div class="d">يوم ' + h.day + '</div><div class="c"><b>' + h.title + '</b><span>' + h.choice + '</span></div></div>';
        }).join('')
      : '<p>لسه مفيش قرارات. ابدأ الحكم.</p>';
    openSheet('<h3>سجل الرئاسة</h3>' + body + '<button class="btn btn-dark close" data-act="closeSheet">اقفل</button>');
  }

  function rulesSheet() {
    openSheet('<h3>إزاي بتتلعب</h3>' +
      '<p>كل يوم بتاخد قرار من وزير أو من الشارع. كل اختيار بيزوّد حاجة ويقلل حاجة — مفيش قرار مجاني.</p>' +
      '<ul><li><b>الشعب</b> أهم مؤشر: هو اللي بيحدد نتيجة الانتخابات.</li>' +
      '<li><b>الاقتصاد</b> و<b>الأمن</b> و<b>الجيش</b> بيأثروا على الاستقرار وعلى الانتخابات.</li>' +
      '<li><b>الخزينة</b> هي فلوس الدولة. لو نزلت تحت الصفر بكتير، البلد بتفلس.</li>' +
      '<li>بعد كل قرار ممكن يجي <b>خبر عاجل</b> يغيّر الأرقام من غير ما تسأل.</li>' +
      '<li>كل ١٥ يوم انتخابات. محتاج أغلبية رضا الشعب تكمل.</li>' +
      '<li>٣ فترات كاملة = حكم تاريخي.</li></ul>' +
      '<p style="font-size:11px;color:var(--dim)">على الكمبيوتر: دوس 1 / 2 / 3 لاختيار قرار، وEnter أو مسافة تكمّل.</p>' +
      '<button class="btn btn-dark close" data-act="closeSheet">اقفل</button>');
  }

  /* ---------- actions ---------- */

  function pick(i) {
    if (!S || S.phase !== 'decision') return;
    var r = N.choose(S, i);
    if (!r) { toast('القرار ده مش متاح'); return; }
    render();
  }
  function next() {
    if (!S) return;
    if (S.phase === 'outcome') N.continueFromOutcome(S);
    else if (S.phase === 'event') N.continueFromEvent(S);
    else if (S.phase === 'election') N.continueFromElection(S);
    if (S.phase === 'over') clearSave();
    render();
  }
  function startNew() {
    S = N.newGame();
    clearSave();
    render();
    toast('فترتك الأولى بدأت');
  }

  app.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-act]');
    if (!btn) return;
    var act = btn.getAttribute('data-act');
    if (act === 'pick') pick(parseInt(btn.getAttribute('data-i'), 10));
    else if (act === 'next' || act === 'next2' || act === 'afterElection') next();
    else if (act === 'new') startNew();
    else if (act === 'resume') { S = loadSave() || N.newGame(); render(); }
    else if (act === 'history') historySheet();
    else if (act === 'rules') rulesSheet();
  });

  sheet.addEventListener('click', function (e) {
    if (e.target.classList.contains('sheet-bg')) { closeSheet(); return; }
    var btn = e.target.closest('[data-act]');
    if (btn && btn.getAttribute('data-act') === 'closeSheet') closeSheet();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeSheet(); return; }
    if (!S || !sheet.classList.contains('hidden')) return;
    if (S.phase === 'decision' && /^[1-4]$/.test(e.key)) {
      var idx = parseInt(e.key, 10) - 1;
      var card = N.findCard(S.cur);
      if (card && card.opts[idx]) { e.preventDefault(); pick(idx); }
    } else if ((S.phase === 'outcome' || S.phase === 'event' || S.phase === 'election') && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault(); next();
    }
  });

  /* ---------- boot ---------- */
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
  var saved = loadSave();
  S = null;
  app.innerHTML = home();
  if (saved) toast('فيه حكم محفوظ لحد يوم ' + saved.day);
})();
