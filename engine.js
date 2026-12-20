/* わりばし / Waribashi — game engine, solver and BOT */
(function (root) {
  'use strict';

  function sortPair(p) { return p[0] <= p[1] ? [p[0], p[1]] : [p[1], p[0]]; }
  function pairKey(p) { var s = sortPair(p); return s[0] * 5 + s[1]; }
  function stateKey(me, opp) { return pairKey(me) * 25 + pairKey(opp); }
  function isDead(p) { return p[0] === 0 && p[1] === 0; }
  function positionKey(h0, h1, turn) { return stateKey(h0, h1) * 2 + turn; }

  /* All legal moves for the player to move (me) against opp. */
  function genMoves(me, opp) {
    var moves = [], seen = {};
    function add(m) {
      var k = stateKey(m.me, m.opp);
      if (seen[k]) return;
      seen[k] = true;
      moves.push(m);
    }
    // 1. attack
    for (var i = 0; i < 2; i++) {
      if (me[i] === 0) continue;
      for (var j = 0; j < 2; j++) {
        if (opp[j] === 0) continue;
        var no = [opp[0], opp[1]];
        no[j] = (opp[j] + me[i]) % 5;
        add({ type: 'attack', from: i, to: j, me: [me[0], me[1]], opp: no });
      }
    }
    // 2. split: move k fingers from one hand to the other
    for (var f = 0; f < 2; f++) {
      var t = 1 - f;
      for (var k = 1; k <= me[f]; k++) {
        var nm = [me[0], me[1]];
        nm[f] = me[f] - k;
        nm[t] = (me[t] + k) % 5;
        if (isDead(nm)) continue;                       // never kill yourself
        var a = sortPair(nm), b = sortPair(me);
        if (a[0] === b[0] && a[1] === b[1]) continue;   // no real change
        add({ type: 'split', from: f, to: t, k: k, me: nm, opp: [opp[0], opp[1]] });
      }
    }
    return moves;
  }

  /* ---------- perfect solver (ignores the 5-fold repetition rule) ---------- */
  var res = null, dep = null; // res: 1 = mover wins, 2 = mover loses, 0 = draw
  function solve() {
    if (res) return;
    var N = 625, i, j;
    res = new Array(N); dep = new Array(N);
    var succ = new Array(N);
    function unpack(pk) { return [Math.floor(pk / 5), pk % 5]; }
    for (i = 0; i < N; i++) {
      res[i] = 0; dep[i] = 0; succ[i] = null;
      var m = unpack(Math.floor(i / 25)), o = unpack(i % 25);
      if (m[0] > m[1] || o[0] > o[1]) { res[i] = -1; continue; }   // not a canonical pair
      if (isDead(m)) { res[i] = 2; dep[i] = 0; continue; }
      if (isDead(o)) { res[i] = -1; continue; }                   // unreachable
      succ[i] = genMoves(m, o).map(function (mv) { return stateKey(mv.opp, mv.me); });
    }
    var idle = 0;
    for (var n = 1; n < 500 && idle < 3; n++) {
      var upd = [];
      for (i = 0; i < N; i++) {
        if (res[i] !== 0) continue;
        var s = succ[i];
        if (n % 2 === 1) {
          for (j = 0; j < s.length; j++) if (res[s[j]] === 2 && dep[s[j]] === n - 1) { upd.push([i, 1]); break; }
        } else {
          var all = true, hit = false;
          for (j = 0; j < s.length; j++) {
            if (res[s[j]] !== 1) { all = false; break; }
            if (dep[s[j]] === n - 1) hit = true;
          }
          if (all && hit) upd.push([i, 2]);
        }
      }
      for (j = 0; j < upd.length; j++) { res[upd[j][0]] = upd[j][1]; dep[upd[j][0]] = n; }
      idle = upd.length ? 0 : idle + 1;
    }
  }

  function evalMove(mv) {
    solve();
    if (isDead(mv.opp)) return { outcome: 'win', depth: 1, score: 10000 - 1 };
    var s = stateKey(mv.opp, mv.me);
    if (res[s] === 2) return { outcome: 'win', depth: dep[s] + 1, score: 10000 - (dep[s] + 1) };
    if (res[s] === 1) return { outcome: 'lose', depth: dep[s] + 1, score: -10000 + (dep[s] + 1) };
    return { outcome: 'draw', depth: 0, score: 0 };
  }

  /* Evaluate every legal move. depth = number of plies (both players) until the game ends. */
  function analyze(me, opp) {
    var list = genMoves(me, opp).map(function (mv) {
      var e = evalMove(mv);
      return { move: mv, outcome: e.outcome, depth: e.depth, score: e.score };
    });
    var best = -Infinity, i;
    for (i = 0; i < list.length; i++) if (list[i].score > best) best = list[i].score;
    list.forEach(function (x) { x.best = x.score === best; });
    var top = list.filter(function (x) { return x.best; })[0];
    return { moves: list, outcome: top ? top.outcome : 'lose', depth: top ? top.depth : 0 };
  }

  /* ---------- depth-limited negamax for weaker BOTs ---------- */
  function heuristic(me, opp) {
    var a = (me[0] > 0) + (me[1] > 0), b = (opp[0] > 0) + (opp[1] > 0);
    return 10 * (a - b) + (me[0] + me[1]) - (opp[0] + opp[1]) * 0.5;
  }
  function search(me, opp, depth, memo) {
    if (isDead(me)) return -1000 - depth;
    if (depth === 0) return heuristic(me, opp);
    var key = stateKey(me, opp) * 64 + depth;
    if (memo[key] !== undefined) return memo[key];
    var ms = genMoves(me, opp), best = -Infinity;
    for (var i = 0; i < ms.length; i++) {
      var v = -search(ms[i].opp, ms[i].me, depth - 1, memo);
      if (v > best) best = v;
    }
    memo[key] = best;
    return best;
  }
  var LEVELS = {
    easy:   { depth: 2, random: 0.3 },
    normal: { depth: 4, random: 0.1 },
    hard:   { depth: 8, random: 0 }
  };
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function botChoose(me, opp, level) {
    var ms = genMoves(me, opp);
    if (!ms.length) return null;
    if (level === 'max') {
      var a = analyze(me, opp);
      return pick(a.moves.filter(function (x) { return x.best; })).move;
    }
    var cfg = LEVELS[level] || LEVELS.normal;
    if (Math.random() < cfg.random) return pick(ms);
    var memo = {}, scored = ms.map(function (mv) {
      return { mv: mv, v: -search(mv.opp, mv.me, cfg.depth - 1, memo) };
    });
    var top = Math.max.apply(null, scored.map(function (x) { return x.v; }));
    return pick(scored.filter(function (x) { return x.v === top; })).mv;
  }

  root.Waribashi = {
    genMoves: genMoves, analyze: analyze, botChoose: botChoose,
    isDead: isDead, positionKey: positionKey, stateKey: stateKey
  };
  if (typeof module !== 'undefined') module.exports = root.Waribashi;
})(typeof window !== 'undefined' ? window : globalThis);
