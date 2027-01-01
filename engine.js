/* جمهورية النيل — المحرك (منطق اللعبة، بدون DOM) */
(function (root) {
  'use strict';

  var TERM_DAYS = 15;
  var TERMS = 3;
  var START = { p: 62, e: 58, a: 62, s: 58, m: 140 };
  var KEYS = ['p', 'e', 'a', 's'];
  var NAMES = { p: 'الشعب', e: 'الاقتصاد', a: 'الجيش', s: 'الأمن', m: 'الخزينة' };
  var NEEDS = [53, 58, 63];

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function rnd(st) {
    st.rng = (st.rng + 0x6D2B79F5) | 0;
    var t = st.rng;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function shuffled(st, arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rnd(st) * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }
  function allDecisions() { return (root.DECISIONS || []).map(function (d) { return d.id; }); }
  function allCrises() { return (root.CRISES || []).map(function (d) { return d.id; }); }
  function allEvents() { return (root.EVENTS || []).map(function (d) { return d.id; }); }
  function byId(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function findCard(id) { return byId(root.DECISIONS || [], id) || byId(root.CRISES || [], id); }
  function findEvent(id) { return byId(root.EVENTS || [], id); }

  function newGame(seed) {
    seed = (seed === undefined || seed === null) ? (Date.now() % 2147483647) : seed;
    var st = {
      v: 1, seed: seed, rng: seed | 0,
      day: 1, term: 1,
      p: START.p, e: START.e, a: START.a, s: START.s, m: START.m,
      deck: [], cdeck: [], evdeck: [],
      phase: 'decision', cur: null, pendingEvent: null, over: null, mercy: false,
      election: null, history: [], headline: 'بدأت فترتك الأولى. البلد مستنية أول قرار.'
    };
    st.cur = drawCard(st);
    return st;
  }

  function drawCard(st) {
    var crisis = rnd(st) < 0.24;
    if (crisis) {
      if (!st.cdeck.length) st.cdeck = shuffled(st, allCrises());
      return st.cdeck.shift();
    }
    if (!st.deck.length) st.deck = shuffled(st, allDecisions());
    return st.deck.shift();
  }

  function applyEffects(st, e) {
    if (!e) return;
    for (var i = 0; i < KEYS.length; i++) {
      var k = KEYS[i];
      if (typeof e[k] === 'number') st[k] = clamp(st[k] + e[k], 0, 100);
    }
    if (typeof e.m === 'number') st.m = Math.max(-200, st.m + e.m);
  }

  function deltaList(e) {
    var out = [];
    ['p', 'e', 'a', 's', 'm'].forEach(function (k) {
      if (e && typeof e[k] === 'number' && e[k] !== 0) out.push({ k: k, v: e[k], name: NAMES[k] });
    });
    return out;
  }

  var MERCY = {
    people: 'الشعب كان هيخرج عليك، بس مليون واحد نزلوا يدعموك في آخر لحظة. رجعت من على الحافة.',
    economy: 'البنك المركزي لقى تمويل طارئ في آخر ساعة. الاقتصاد رجع يتنفس، بس الدين ده هيتحسب.',
    security: 'الأجهزة شدّت الحزام في آخر لحظة والقوات الخاصة نزلت الشارع. الأمن رجع بالعافية.',
    army: 'القيادة العسكرية قالت إنها «هتديك فرصة أخيرة». الجيش رجع يقف معاك... مؤقتًا.',
    money: 'لقيت قرض طوارئ من دولة صديقة. الخزينة اتنفست، والدين اتحوّل لملف مفتوح.'
  };

  function checkEnd(st) {
    var r = null;
    if (st.p <= 0) r = 'people';
    else if (st.e <= 0) r = 'economy';
    else if (st.s <= 0) r = 'security';
    else if (st.a <= 0) r = 'army';
    else if (st.m <= -60) r = 'money';
    if (!r) return null;
    if (!st.mercy && st.day > 2) {
      // فرصة واحدة في الحكم: الشارع أو الأجهزة بيدّوك لقطة رجوع
      st.mercy = true;
      if (r === 'money') { st.m = -20; }
      else { st[r] = 22; }
      st.pendingEvent = { id: 'mercy', h: 'لقطة رجوع', t: MERCY[r], k: 'good', deltas: [{ k: r, v: (r === 'money' ? 40 : 22), name: NAMES[r] }] };
      st.headline = 'الحكم كان قريب يقع... ووقف تاني.';
      return null;
    }
    st.over = { reason: r, day: st.day, term: st.term };
    return r;
  }

  function optionLocked(st, opt) {
    return typeof opt.need === 'number' && st.m < opt.need;
  }

  function choose(st, idx) {
    var card = findCard(st.cur);
    if (!card) return null;
    var opt = card.opts[idx];
    if (!opt || optionLocked(st, opt)) return null;
    applyEffects(st, opt.e);
    var res = { title: opt.t, text: opt.out, deltas: deltaList(opt.e) };
    st.history.push({ day: st.day, term: st.term, title: card.title, choice: opt.t, deltas: res.deltas });
    st.headline = card.title + ' — ' + opt.t;
    checkEnd(st);

    if (!st.over && !st.pendingEvent && rnd(st) < 0.4) {
      if (!st.evdeck.length) st.evdeck = shuffled(st, allEvents());
      var ev = findEvent(st.evdeck.shift());
      if (ev) {
        applyEffects(st, ev.e);
        st.pendingEvent = { id: ev.id, h: ev.h, t: ev.t, k: ev.k, deltas: deltaList(ev.e) };
        st.headline = ev.h;
        checkEnd(st);
      }
    }
    st.phase = 'outcome';
    st.lastResult = res;
    return res;
  }

  function income(st) {
    return Math.round(3 + st.e * 0.07);
  }
  // الحكم بياكل من رصيدك كل يوم: كل ما الفترة تتقدم، التعب بيزيد
  function drift(st) {
    var k = 0.85 + 0.22 * (st.term - 1);
    st.p = clamp(st.p - (0.4 + st.p * 0.022) * k, 0, 100);
    st.e = clamp(st.e - (0.35 + st.e * 0.018) * k, 0, 100);
    st.s = clamp(st.s - (0.25 + st.s * 0.014) * k, 0, 100);
    st.a = clamp(st.a - (0.2 + st.a * 0.012) * k, 0, 100);
  }


  function advance(st) {
    st.pendingEvent = null;
    // إيرادات الدولة اليومية: بتزيد كل ما الاقتصاد يبقى أحسن
    st.m += income(st);
    drift(st);
    if (st.m < 0) st.e = clamp(st.e - 1.2, 0, 100);
    if (checkEnd(st)) { st.phase = 'over'; return; }
    if (st.day % TERM_DAYS === 0) {
      runElection(st);
    } else {
      st.day += 1;
      st.cur = drawCard(st);
      st.phase = 'decision';
    }
  }

  function runElection(st) {
    var votes = Math.round(0.55 * st.p + 0.18 * st.e + 0.14 * st.s + 0.13 * st.a);
    votes = clamp(votes, 0, 100);
    var need = NEEDS[Math.min(st.term - 1, NEEDS.length - 1)];
    var passed = votes >= need;
    st.election = { votes: votes, need: need, passed: passed, term: st.term, turnout: 40 + Math.round(rnd(st) * 25) };
    if (!passed) {
      var weakest = 'election';
      var low = 100;
      KEYS.forEach(function (k) { if (st[k] < low) { low = st[k]; weakest = { p: 'people', e: 'economy', a: 'army', s: 'security' }[k]; } });
      st.over = { reason: low < 38 ? weakest : 'election', day: st.day, term: st.term, votes: votes, need: need };
    }
    st.phase = 'election';
  }

  function continueFromOutcome(st) {
    if (st.over) { st.phase = 'over'; return; }
    if (st.pendingEvent) { st.phase = 'event'; return; }
    advance(st);
  }
  function continueFromEvent(st) {
    if (st.over) { st.phase = 'over'; return; }
    advance(st);
  }
  function continueFromElection(st) {
    if (!st.election) { st.phase = 'decision'; return; }
    if (!st.election.passed) { st.phase = 'over'; return; }
    if (st.term >= TERMS) {
      st.over = { reason: 'win', day: st.day, term: st.term, votes: st.election.votes, need: st.election.need };
      st.phase = 'over';
      return;
    }
    st.term += 1;
    st.day += 1;
    st.p = clamp(st.p + 3, 0, 100);
    st.election = null;
    st.cur = drawCard(st);
    st.phase = 'decision';
  }

  function hintOf(opt) {
    var out = [];
    ['p', 'e', 'a', 's'].forEach(function (k) {
      var v = opt.e && opt.e[k];
      if (typeof v === 'number' && v !== 0) {
        out.push({ k: k, dir: v > 0 ? 'up' : 'dn', strong: Math.abs(v) >= 6, name: NAMES[k] });
      }
    });
    out.sort(function (x, y) { return (y.strong ? 1 : 0) - (x.strong ? 1 : 0); });
    if (opt.e && typeof opt.e.m === 'number' && opt.e.m !== 0) {
      out.push({ k: 'm', dir: opt.e.m > 0 ? 'up' : 'dn', strong: Math.abs(opt.e.m) >= 20, name: NAMES.m, cash: true });
    }
    return out;
  }

  root.NILE = {
    TERM_DAYS: TERM_DAYS, TERMS: TERMS, START: START, KEYS: KEYS, NAMES: NAMES, NEEDS: NEEDS,
    income: income, drift: drift, newGame: newGame, drawCard: drawCard, choose: choose, advance: advance, runElection: runElection,
    continueFromOutcome: continueFromOutcome, continueFromEvent: continueFromEvent,
    continueFromElection: continueFromElection, checkEnd: checkEnd, hintOf: hintOf,
    optionLocked: optionLocked, findCard: findCard, findEvent: findEvent, deltaList: deltaList
  };
})(typeof window !== 'undefined' ? window : globalThis);
