// 4-1: 이미 만든 길이 위에 세워 원을 점점 키우기 / 4-2: 닮음(지름 위 원)으로 √n 만들기
(function (global) {
  'use strict';
  var C = { red: '#d9363e', blue: '#1c64d1', orange: '#f08c00', green: '#2b8a3e' };

  function notes(section, store, save) {
    Array.prototype.forEach.call(section.querySelectorAll('textarea[data-note]'), function (t) {
      var k = t.getAttribute('data-note');
      t.value = store.notes[k];
      t.addEventListener('input', function () { store.notes[k] = t.value; save(); });
    });
  }

  function targetButtons(box, isDone, current, onPick) {
    box.innerHTML = global.Core.S4_TARGETS.map(function (n) {
      return '<button class="btn small target' + (n === current ? ' on' : '') + '" data-n="' + n + '">' +
        global.Tex.html('\\sqrt{' + n + '}') + (isDone(n) ? ' ✔' : '') + '</button>';
    }).join('');
    Array.prototype.forEach.call(box.querySelectorAll('button'), function (b) {
      b.addEventListener('click', function () { onPick(+b.getAttribute('data-n')); });
    });
  }

  // ---------------- 4-1 ----------------
  function mount41(section, store, save) {
    var Core = global.Core, Tex = global.Tex;
    section.innerHTML =
      '<div class="board-wrap"><div class="b41"></div></div>' +
      '<aside class="panel">' +
      '<h2>4-1 · 원을 점점 키워 가기</h2>' +
      '<div>이미 수직선에 나타낸 점(주황)에서 위로 수직인 선분을 세우면, 원점에서 그 끝까지의 거리는 ' +
      Tex.html('\\sqrt{m+k^2}') + ' 입니다. 이 길이로 호를 그려 새 점을 만들어 보세요.</div>' +
      '<div><b>목표</b><div class="row targets"></div></div>' +
      '<ol class="steps"><li data-s="1">① 재료 점(주황) 클릭</li><li data-s="2">② 세울 높이 클릭</li><li data-s="3">③ 수직선에 내리기</li></ol>' +
      '<div class="row"><button class="btn" data-act="reset">다시 고르기</button><button class="btn primary" data-act="drop">수직선에 내리기</button></div>' +
      '<div class="out"></div>' +
      '<div><b>만든 수</b> <span class="made"></span></div>' +
      '<div><label class="q">이 방법으로 √n을 만들 때 좋은 점과 불편한 점은?</label><textarea data-note="s41"></textarea></div>' +
      '</aside>';
    var q = function (s) { return section.querySelector(s); };
    var board = global.Board.create(q('.b41'), { xMin: -0.6, xMax: 8.5, yMin: -0.9, yMax: 4.6 });
    board.drawGrid({ latticeXMin: 1, latticeXMax: 0, latticeYMin: 1, latticeYMax: 0, lineMin: 0, lineMax: 8, gridYMin: 0, noLineHits: true });
    board.point('marks', 0, 0, C.red, 5);
    board.label('marks', 0, 0, 'O', { dx: -12, dy: -14, color: C.red });

    var target = Core.S4_TARGETS.filter(function (n) { return store.made41.indexOf(n) < 0; })[0] || Core.S4_TARGETS[0];
    var m = null, k = null, step = 1, busy = false;

    function materials() {
      var list = [2];
      store.made41.forEach(function (n) { if (list.indexOf(n) < 0) list.push(n); });
      return list.filter(function (n) { return Math.sqrt(n) <= 8; });
    }

    function drawMaterials() {
      board.clear('hit'); board.clear('fill');
      materials().slice().sort(function (a, b) { return a - b; }).forEach(function (n, i) {
        var x = Math.sqrt(n);
        board.hotspot('hit', x, 0, function () { pickMaterial(n); }, { cls: 'material', dot: 5 });
        board.label('fill', x, 0, Core.sqrtTex(n), { dy: 42 + (i % 2) * 24, color: C.orange });
      });
      if (m !== null && step === 2) {
        for (var h = 1; h <= 4; h++) {
          (function (hh) { board.hotspot('hit', Math.sqrt(m), hh, function () { pickHeight(hh); }, { cls: 'height', dot: 4 }); })(h);
        }
      }
    }

    function refresh() {
      Array.prototype.forEach.call(section.querySelectorAll('.steps li'), function (li) {
        var s = +li.getAttribute('data-s');
        li.className = s < step ? 'done' : (s === step ? 'now' : '');
      });
      q('[data-act=drop]').disabled = busy || step !== 3;
      q('[data-act=reset]').disabled = busy;
      targetButtons(q('.targets'), function (n) { return store.made41.indexOf(n) >= 0; }, target, function (n) { target = n; refresh(); });
      q('.made').innerHTML = store.made41.length ? store.made41.map(function (n) { return Tex.html(Core.sqrtTex(n)); }).join(', ') : '<span class="progress">아직 없음</span>';
    }

    function reset() {
      if (busy) return;
      board.clear('shapes'); board.compass.hide(); m = null; k = null; step = 1;
      drawMaterials(); refresh();
    }

    function pickMaterial(n) {
      if (busy || step === 3) return;
      board.clear('shapes');
      m = n; step = 2;
      board.point('shapes', Math.sqrt(n), 0, C.red, 7);
      q('.out').innerHTML = '<div class="msg info">' + Tex.html('\\sqrt{' + n + '}') + ' 위로 몇 칸 세울까요?</div>';
      drawMaterials(); refresh();
    }

    function pickHeight(h) {
      if (busy || step !== 2) return;
      k = h; step = 3;
      var x = Math.sqrt(m);
      board.segment('shapes', x, 0, x, h, C.blue, { width: 3 });
      board.polygon('shapes', [[x - 0.18, 0], [x - 0.18, 0.18], [x, 0.18]], C.blue, 'none', { width: 1 });
      board.segment('shapes', 0, 0, x, h, C.blue, { width: 3 });
      board.label('shapes', x, h / 2, String(h), { dx: 14, color: C.blue });
      board.label('shapes', x / 2, h / 2, '\\sqrt{' + m + '+' + h + '^2}', { dx: -30, dy: -14, color: C.blue });
      q('.out').innerHTML = '<div class="msg info">' + Tex.html('\\sqrt{' + m + '+' + h + '^2}=\\sqrt{' + Core.stackSq(m, h) + '}') + '</div>';
      drawMaterials(); refresh();
    }

    q('[data-act=reset]').addEventListener('click', function () { reset(); q('.out').innerHTML = ''; });
    q('[data-act=drop]').addEventListener('click', function () {
      if (busy || step !== 3) return;
      busy = true; refresh();
      var x = Math.sqrt(m), sq = Core.stackSq(m, k), r = Math.sqrt(sq);
      board.arc('shapes', 0, 0, r, Math.atan2(k, x), 0, C.orange, { ms: 800, width: 3, compass: true }).then(function () {
        board.point('shapes', r, 0, C.orange, 7);
        var isNew = sq !== 2 && store.made41.indexOf(sq) < 0;
        if (isNew && r <= 8) { store.made41.push(sq); save(); }
        var msg = sq === target
          ? '<div class="msg good">성공! ' + Tex.html('\\sqrt{' + sq + '}') + '을(를) 만들었습니다.</div>'
          : '<div class="msg info">' + Tex.html('\\sqrt{' + sq + '}' + (Core.isSquare(sq) ? '=' + Core.sqrtTex(sq) : '')) +
            '을(를) 만들었어요. 목표는 ' + Tex.html('\\sqrt{' + target + '}') + '입니다.' + (r > 8 ? ' (화면 밖이라 재료로는 쓰지 않아요)' : '') + '</div>';
        if (sq === target) {
          var next = Core.S4_TARGETS.filter(function (n) { return store.made41.indexOf(n) < 0; })[0];
          if (next) { target = next; msg += '<div class="msg info">다음 목표: ' + Tex.html('\\sqrt{' + next + '}') + '</div>'; }
        }
        busy = false; step = 1; m = null; k = null;
        q('.out').innerHTML = msg;
        drawMaterials(); refresh();
      });
    });

    notes(section, store, save);
    drawMaterials(); refresh();
  }

  // ---------------- 4-2 ----------------
  function mount42(section, store, save) {
    var Core = global.Core, Tex = global.Tex;
    section.innerHTML =
      '<div class="board-wrap"><div class="b42"></div></div>' +
      '<aside class="panel">' +
      '<h2>4-2 · 닮음을 이용해 나타내기</h2>' +
      '<div>수직선 위의 두 점 ' + Tex.html('A(-p,0)') + ', ' + Tex.html('B(q,0)') + '을 지름의 양 끝으로 하는 원을 그리면, ' +
      '원이 y축과 만나는 점 H의 높이(원점 O에서 잰 길이)는 ' + Tex.html('\\sqrt{pq}') + '입니다.</div>' +
      '<div><b>목표</b><div class="row targets"></div></div>' +
      '<ol class="steps"><li data-s="1">① 음수 쪽 점과 양수 쪽 점을 하나씩 클릭</li><li data-s="2">② 닮음으로 높이 구하기</li><li data-s="3">③ 수직선에 내리기</li></ol>' +
      '<div class="row"><button class="btn" data-act="reset">다시 고르기</button><button class="btn primary" data-act="drop">수직선에 내리기</button></div>' +
      '<div class="out"></div>' +
      '<div><b>성공한 두 점</b> <span class="pairs"></span></div>' +
      '<div><label class="q">√6을 나타내는 다른 두 점을 찾아보세요.</label><textarea data-note="s42a"></textarea></div>' +
      '<div><label class="q">√n을 나타내려면 두 점을 어떻게 잡으면 되나요?</label><textarea data-note="s42b"></textarea></div>' +
      '</aside>';
    var q = function (s) { return section.querySelector(s); };
    var board = global.Board.create(q('.b42'), { xMin: -6.6, xMax: 16.6, yMin: -0.9, yMax: 8.6 });
    board.drawGrid({ latticeXMin: 1, latticeXMax: 0, latticeYMin: 1, latticeYMax: 0, lineMin: -6, lineMax: 16, gridYMin: 0 });
    board.segment('grid', 0, 0, 0, 8.4, '#999', { width: 1.2 });
    board.label('grid', 0, 8.4, 'y', { dx: 12, color: '#666' });

    var target = Core.S4_TARGETS.filter(function (n) {
      return !store.pairs42.some(function (pq) { return pq[0] * pq[1] === n; });
    })[0] || Core.S4_TARGETS[0];
    var p = null, qv = null, step = 1, busy = false;

    function done(n) { return store.pairs42.some(function (pq) { return pq[0] * pq[1] === n; }); }

    function refresh() {
      Array.prototype.forEach.call(section.querySelectorAll('.steps li'), function (li) {
        var s = +li.getAttribute('data-s');
        li.className = s < step ? 'done' : (s === step ? 'now' : '');
      });
      q('[data-act=drop]').disabled = busy || step !== 3;
      q('[data-act=reset]').disabled = busy;
      board.setClickable({ lattice: false, line: !busy && step === 1 });
      targetButtons(q('.targets'), done, target, function (n) { target = n; refresh(); });
      q('.pairs').innerHTML = store.pairs42.length ? store.pairs42.map(function (pq) {
        return Tex.html('(-' + pq[0] + ',0),(' + pq[1] + ',0)\\to\\sqrt{' + pq[0] * pq[1] + '}');
      }).join('<br>') : '<span class="progress">아직 없음</span>';
    }

    function reset() {
      if (busy) return;
      board.clear('shapes'); board.clear('fill'); board.clear('marks'); board.compass.hide();
      p = null; qv = null; step = 1; q('.out').innerHTML = '';
      refresh();
    }

    board.onLinePoint(function (x) {
      if (busy || step !== 1) return;
      if (x === 0) { q('.out').innerHTML = '<div class="msg bad">원점이 아닌 점을 고르세요. 한 점은 음수 쪽, 한 점은 양수 쪽입니다.</div>'; return; }
      if (x < 0) p = -x; else qv = x;
      board.clear('marks');
      if (p !== null) { board.point('marks', -p, 0, C.red, 7); board.label('marks', -p, 0, 'A', { dx: -10, dy: -16, color: C.red }); }
      if (qv !== null) { board.point('marks', qv, 0, C.red, 7); board.label('marks', qv, 0, 'B', { dx: 10, dy: -16, color: C.red }); }
      if (p !== null && qv !== null) drawCircle();
      else q('.out').innerHTML = '<div class="msg info">' + (p === null ? '음수' : '양수') + ' 쪽 점도 클릭하세요.</div>';
    });

    function drawCircle() {
      busy = true; refresh();
      var c = (qv - p) / 2, R = (p + qv) / 2, h = Math.sqrt(p * qv);
      board.arc('shapes', c, 0, R, Math.PI, 0, C.blue, { ms: 1100, width: 2.5, compass: true }).then(function () {
        board.polygon('fill', [[-p, 0], [0, 0], [0, h]], C.blue, 'rgba(28,100,209,.13)');
        board.polygon('fill', [[0, 0], [qv, 0], [0, h]], C.orange, 'rgba(240,140,0,.13)');
        board.segment('shapes', -p, 0, 0, h, C.blue, { width: 1.5 });
        board.segment('shapes', qv, 0, 0, h, C.blue, { width: 1.5 });
        board.segment('shapes', 0, 0, 0, h, C.green, { width: 3.5 });
        board.point('shapes', 0, h, C.green, 6);
        board.label('shapes', 0, h, 'H', { dx: -14, dy: -14, color: C.green });
        board.label('shapes', -p / 2, 0, String(p), { dy: -14, color: C.blue });
        board.label('shapes', qv / 2, 0, String(qv), { dy: -14, color: C.orange });
        board.label('shapes', 0, h / 2, 'h', { dx: 12, color: C.green });
        q('.out').innerHTML = '<div class="msg info">' +
          '∠AHB = 90° (지름에 대한 원주각)이므로<br>' +
          Tex.html('\\triangle AOH \\sim \\triangle HOB') + '<br>' +
          Tex.html(p + ' : h = h : ' + qv) + '<br>' +
          Tex.html('h^2=' + p + '\\times' + qv + '=' + p * qv + ',\\quad h=' + Core.sqrtTex(p * qv)) +
          '<br><span class="progress">h는 원의 중심이 아니라 원점 O에서 잰 높이입니다.</span></div>';
        busy = false; step = 3; refresh();
      });
    }

    q('[data-act=reset]').addEventListener('click', reset);
    q('[data-act=drop]').addEventListener('click', function () {
      if (busy || step !== 3) return;
      busy = true; refresh();
      var n = p * qv, h = Math.sqrt(n);
      board.arc('shapes', 0, 0, h, Math.PI / 2, 0, C.orange, { ms: 800, width: 3, compass: true }).then(function () {
        board.point('shapes', h, 0, C.orange, 7);
        board.label('shapes', h, 0, Core.sqrtTex(n), { dy: 40, cls: 'big', color: C.orange });
        var msg;
        if (n === target) {
          var dup = store.pairs42.some(function (pq) { return pq[0] === p && pq[1] === qv; });
          if (!dup) { store.pairs42.push([p, qv]); save(); }
          msg = '<div class="msg good">성공! ' + Tex.html('\\sqrt{' + n + '}') + '을(를) 나타냈습니다.' + (dup ? ' (이미 찾은 두 점)' : '') + ' 다른 두 점으로도 해 보세요.</div>';
        } else {
          msg = '<div class="msg info">' + Tex.html('\\sqrt{' + n + '}' + (Core.isSquare(n) ? '=' + Core.sqrtTex(n) : '')) +
            '이(가) 나왔어요. 목표는 ' + Tex.html('\\sqrt{' + target + '}') + '입니다. [다시 고르기]로 두 점을 바꿔 보세요.</div>';
        }
        q('.out').insertAdjacentHTML('beforeend', msg);
        busy = false; step = 4; refresh();
      });
    });

    notes(section, store, save);
    refresh();
  }

  global.Explore41 = { mount: mount41 };
  global.Explore42 = { mount: mount42 };
})(window);
