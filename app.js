/* わりばし / Waribashi — UI */
(function () {
  'use strict';
  var W = window.Waribashi;
  var $ = function (id) { return document.getElementById(id); };

  var dict = {
    ja: {
      title: 'わりばし', linkRules: 'あそびかた',
      hSettings: '■ 設定', hGame: '■ 対戦', hMoves: '■ 手を選ぶ', hLog: '■ 記録', hRules: '■ あそびかた',
      lblMode: '対戦モード', optBot: 'BOTと対戦', optLocal: 'ふたりで対戦(同じ画面)',
      lblSide: 'あなたの順番', optFirst: '先攻', optSecond: '後攻',
      lblLevel: 'BOTの強さ', lvEasy: 'かんたん', lvNormal: 'ふつう', lvHard: 'つよい', lvMax: 'さいきょう',
      btnStart: 'この設定ではじめる', chkHint: '最善手を表示する', btnSurrender: '降参する',
      footer: 'わりばし — ブラウザだけで動きます。',
      you: 'あなた', bot: function (lv) { return 'BOT(' + this['lv' + lv.charAt(0).toUpperCase() + lv.slice(1)] + ')'; },
      p1: 'プレイヤー1', p2: 'プレイヤー2', first: '先攻', second: '後攻',
      left: '左', right: '右', fingers: function (n) { return n + '本'; },
      turn: function (n) { return n + 'の番です'; },
      thinking: function (n) { return n + 'が考えています…'; },
      win: function (n) { return n + 'の勝ち!'; }, draw: '引き分け(同じ局面が5回)',
      surrendered: function (n) { return n + 'が降参しました'; },
      rep: function (c) { return 'この局面は' + c + '回目(5回で引き分け)'; },
      grpAttack: '攻撃', grpSplit: '指を分ける',
      noMoves: '今は手を選べません。',
      oWin: function (d) { return '◎勝ち(' + d + '手)'; }, oDraw: '△引き分け', oLose: function (d) { return '×負け(' + d + '手)'; },
      posWin: function (d) { return 'この局面は、最善を尽くせば<b>勝てます</b>(最短' + d + '手)。'; },
      posDraw: 'この局面は、最善を尽くすと<b>引き分け</b>です。',
      posLose: function (d) { return 'この局面は、相手が最善を尽くすと<b>負け</b>です(最長' + d + '手)。'; },
      bestLabel: '最善手: ', startLog: 'ゲーム開始',
      confirmSurrender: '本当に降参しますか?'
    },
    en: {
      title: 'Waribashi', linkRules: 'How to play',
      hSettings: '■ Settings', hGame: '■ Game', hMoves: '■ Choose a move', hLog: '■ Log', hRules: '■ How to play',
      lblMode: 'Mode', optBot: 'Play against BOT', optLocal: 'Two players (same screen)',
      lblSide: 'Your turn order', optFirst: 'First', optSecond: 'Second',
      lblLevel: 'BOT level', lvEasy: 'Easy', lvNormal: 'Normal', lvHard: 'Hard', lvMax: 'Perfect',
      btnStart: 'Start with these settings', chkHint: 'Show best moves', btnSurrender: 'Surrender',
      footer: 'Waribashi — runs entirely in your browser.',
      you: 'You', bot: function (lv) { return 'BOT (' + this['lv' + lv.charAt(0).toUpperCase() + lv.slice(1)] + ')'; },
      p1: 'Player 1', p2: 'Player 2', first: 'first', second: 'second',
      left: 'Left', right: 'Right', fingers: function (n) { return n; },
      turn: function (n) { return n + ': your move'; },
      thinking: function (n) { return n + ' is thinking...'; },
      win: function (n) { return n + ' wins!'; }, draw: 'Draw (same position 5 times)',
      surrendered: function (n) { return n + ' surrendered'; },
      rep: function (c) { return 'This position has occurred ' + c + ' time(s) (5 = draw)'; },
      grpAttack: 'Attack', grpSplit: 'Split fingers',
      noMoves: 'No moves to choose right now.',
      oWin: function (d) { return '◎Win (' + d + ' moves)'; }, oDraw: '△Draw', oLose: function (d) { return '×Loss (' + d + ' moves)'; },
      posWin: function (d) { return 'With best play this position is a <b>win</b> (fastest: ' + d + ' moves).'; },
      posDraw: 'With best play this position is a <b>draw</b>.',
      posLose: function (d) { return 'Against best play this position is a <b>loss</b> (longest: ' + d + ' moves).'; },
      bestLabel: 'Best: ', startLog: 'Game started',
      confirmSurrender: 'Really surrender?'
    }
  };

  var lang = /^ja/i.test(navigator.language || 'ja') ? 'ja' : 'en';
  try { var saved = localStorage.getItem('waribashi-lang'); if (saved === 'ja' || saved === 'en') lang = saved; } catch (e) {}
  var D = function () { return dict[lang]; };
  function t(k) { var v = D()[k]; return typeof v === 'function' ? v.apply(D(), [].slice.call(arguments, 1)) : v; }

  var S = null, token = 0;

  /* ---- move text ---- */
  function hn(i) { return t(i === 0 ? 'left' : 'right'); }
  function moveText(mv, me, opp) {
    if (mv.type === 'attack') {
      var res = mv.opp[mv.to];
      if (lang === 'ja') {
        return hn(mv.from) + '(' + me[mv.from] + '本)で相手の' + hn(mv.to) + '(' + opp[mv.to] + '本)を攻撃 → ' + (res === 0 ? '0本(消える)' : res + '本');
      }
      return hn(mv.from) + ' (' + me[mv.from] + ') attacks opponent\'s ' + hn(mv.to) + ' (' + opp[mv.to] + ') → ' + res;
    }
    if (lang === 'ja') {
      return hn(mv.from) + 'から' + hn(mv.to) + 'へ' + mv.k + '本移す → ' + hn(0) + mv.me[0] + '本・' + hn(1) + mv.me[1] + '本';
    }
    return 'Move ' + mv.k + ' from ' + hn(mv.from) + ' to ' + hn(mv.to) + ' → ' + hn(0) + ' ' + mv.me[0] + ', ' + hn(1) + ' ' + mv.me[1];
  }

  /* ---- players ---- */
  function bottomP() { return S.mode === 'bot' ? S.humanSide : 0; }
  function pname(p) {
    var order = t(p === 0 ? 'first' : 'second');
    var base = S.mode === 'local' ? t(p === 0 ? 'p1' : 'p2') : (p === S.humanSide ? t('you') : t('bot', S.level));
    return { base: base, order: order };
  }
  function pfull(p) { var n = pname(p); return n.base + (lang === 'ja' ? '(' + n.order + ')' : ' (' + n.order + ')'); }
  function isHumanTurn() {
    return !S.over && !S.busy && (S.mode === 'local' || S.turn === S.humanSide);
  }

  /* ---- game flow ---- */
  function newGame() {
    token++;
    S = {
      mode: $('mode').value,
      humanSide: parseInt($('side').value, 10),
      level: $('level').value,
      hands: [[1, 1], [1, 1]], turn: 0,
      over: false, result: '', counts: {}, log: [], busy: false
    };
    S.counts[W.positionKey(S.hands[0], S.hands[1], 0)] = 1;
    addLog(t('startLog'));
    render();
    maybeBot();
  }

  function addLog(text) { S.log.push(text); }

  function playMove(mv) {
    var me = S.hands[S.turn], opp = S.hands[1 - S.turn];
    addLog(pfull(S.turn) + ': ' + moveText(mv, me, opp));
    S.hands[S.turn] = mv.me;
    S.hands[1 - S.turn] = mv.opp;
    if (W.isDead(mv.opp)) {
      S.over = true; S.result = 'win'; S.winner = S.turn;
      addLog(t('win', pfull(S.turn)));
    } else {
      S.turn = 1 - S.turn;
      var k = W.positionKey(S.hands[0], S.hands[1], S.turn);
      S.counts[k] = (S.counts[k] || 0) + 1;
      if (S.counts[k] >= 5) { S.over = true; S.result = 'draw'; addLog(t('draw')); }
    }
    render();
    maybeBot();
  }

  function surrender() {
    if (!isHumanTurn()) return;
    if (!window.confirm(t('confirmSurrender'))) return;
    addLog(t('surrendered', pfull(S.turn)));
    S.over = true; S.result = 'surrender'; S.winner = 1 - S.turn;
    addLog(t('win', pfull(S.winner)));
    render();
  }

  function maybeBot() {
    if (S.over || S.mode !== 'bot' || S.turn === S.humanSide) return;
    S.busy = true;
    render();
    var my = token;
    setTimeout(function () {
      if (my !== token) return;
      var mv = W.botChoose(S.hands[S.turn], S.hands[1 - S.turn], S.level);
      S.busy = false;
      playMove(mv);
    }, 650);
  }

  /* ---- rendering ---- */
  function handBox(p, i) {
    var n = S.hands[p][i];
    var d = document.createElement('div');
    d.className = 'hand' + (n === 0 ? ' dead' : '');
    var f = '';
    for (var k = 1; k <= 4; k++) f += '<i class="' + (k <= n ? 'on' : '') + '"></i>';
    d.innerHTML = '<div class="lab">' + hn(i) + '</div><div class="num">' + n + '</div><div class="fingers">' + f + '</div>';
    return d;
  }
  function renderHands(el, p) {
    el.innerHTML = '';
    el.appendChild(handBox(p, 0));
    el.appendChild(handBox(p, 1));
  }
  function renderName(el, p) {
    var n = pname(p);
    el.className = 'pname' + (!S.over && S.turn === p ? ' active' : '');
    el.innerHTML = (!S.over && S.turn === p ? '▶ ' : '') + n.base + '<span class="tag">[' + n.order + ']</span>';
  }

  function render() {
    var b = bottomP(), tp = 1 - b;
    renderName($('top-name'), tp);
    renderName($('bottom-name'), b);
    renderHands($('top-hands'), tp);
    renderHands($('bottom-hands'), b);

    // status
    var st = $('status'), msg;
    st.className = 'status' + (S.over ? ' over' : '');
    if (S.over) {
      msg = S.result === 'draw' ? t('draw') : t('win', pname(S.winner).base);
    } else if (S.busy) {
      msg = t('thinking', pname(S.turn).base);
    } else {
      msg = t('turn', pname(S.turn).base);
    }
    var c = S.counts[W.positionKey(S.hands[0], S.hands[1], S.turn)] || 0;
    if (!S.over && c >= 2) msg += '<span class="rep">' + t('rep', c) + '</span>';
    st.innerHTML = msg;

    // moves & hint
    var human = isHumanTurn();
    $('surrender').disabled = !human;
    var movesEl = $('moves'), hintEl = $('hinttext');
    movesEl.innerHTML = '';
    hintEl.className = '';
    if (!human) {
      movesEl.innerHTML = '<p class="empty">' + (S.over ? '' : t('noMoves')) + '</p>';
    } else {
      var me = S.hands[S.turn], opp = S.hands[1 - S.turn];
      var showHint = $('hint').checked;
      var info = {};
      if (showHint) {
        var a = W.analyze(me, opp);
        a.moves.forEach(function (x) { info[W.stateKey(x.move.me, x.move.opp)] = x; });
        var txt = a.outcome === 'win' ? t('posWin', a.depth) : a.outcome === 'draw' ? t('posDraw') : t('posLose', a.depth);
        var bests = a.moves.filter(function (x) { return x.best; }).map(function (x) { return moveText(x.move, me, opp); });
        hintEl.innerHTML = txt + '<br>' + t('bestLabel') + bests.join(' / ');
        hintEl.className = 'show';
      }
      var moves = W.genMoves(me, opp);
      [['attack', 'grpAttack'], ['split', 'grpSplit']].forEach(function (g) {
        var list = moves.filter(function (m) { return m.type === g[0]; });
        if (!list.length) return;
        var h = document.createElement('div');
        h.className = 'grp'; h.textContent = t(g[1]);
        movesEl.appendChild(h);
        var ul = document.createElement('ul');
        list.forEach(function (m) {
          var li = document.createElement('li'), bt = document.createElement('button');
          var x = info[W.stateKey(m.me, m.opp)], badge = '';
          if (x) {
            badge = '<span class="badge ' + x.outcome + '">' +
              (x.outcome === 'win' ? t('oWin', x.depth) : x.outcome === 'draw' ? t('oDraw') : t('oLose', x.depth)) + '</span>';
            if (x.best) bt.className = 'best';
          }
          bt.innerHTML = badge + (x && x.best ? '★ ' : '') + moveText(m, me, opp).replace(/&/g, '&amp;').replace(/</g, '&lt;');
          bt.addEventListener('click', function () { if (isHumanTurn()) playMove(m); });
          li.appendChild(bt); ul.appendChild(li);
        });
        movesEl.appendChild(ul);
      });
    }

    // log
    var lg = $('log');
    lg.innerHTML = '';
    S.log.forEach(function (line, i) {
      var d = document.createElement('div');
      d.textContent = (i === 0 ? '' : i + '. ') + line;
      lg.appendChild(d);
    });
    lg.scrollTop = lg.scrollHeight;
  }

  /* ---- static text / settings ---- */
  function applyLang() {
    document.body.setAttribute('data-lang', lang);
    document.documentElement.lang = lang;
    document.title = lang === 'ja' ? 'わりばし / Waribashi' : 'Waribashi';
    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) nodes[i].textContent = t(nodes[i].getAttribute('data-i18n'));
    if (S) render();
  }
  function updateBotRows() {
    var rows = document.querySelectorAll('.botonly');
    for (var i = 0; i < rows.length; i++) rows[i].style.display = $('mode').value === 'bot' ? '' : 'none';
  }

  $('mode').addEventListener('change', updateBotRows);
  $('start').addEventListener('click', newGame);
  $('surrender').addEventListener('click', surrender);
  $('hint').addEventListener('change', function () { if (S) render(); });
  function setLang(l) {
    return function (e) {
      e.preventDefault(); lang = l;
      try { localStorage.setItem('waribashi-lang', l); } catch (err) {}
      applyLang();
    };
  }
  $('lang-ja').addEventListener('click', setLang('ja'));
  $('lang-en').addEventListener('click', setLang('en'));

  updateBotRows();
  applyLang();
  newGame();
})();
