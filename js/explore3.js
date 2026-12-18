// 3단계: 1사분면 10×10 격자점을 원점 중심 호로 수직선에 떨어뜨려 보기
(function (global) {
  'use strict';
  var C = { blue: '#1c64d1', orange: '#f08c00', light: '#f7c77a' };

  function mount(section, store, save) {
    var Core = global.Core, Tex = global.Tex;
    section.innerHTML =
      '<div class="board-wrap"><div class="s3-board"></div></div>' +
      '<aside class="panel">' +
      '<h2>3단계 · 격자점을 모두 떨어뜨려 보기</h2>' +
      '<div>원점 O에서 격자점까지의 대각선을 반지름으로 호를 그려 수직선에 떨어뜨립니다. 격자점을 하나씩 클릭해 보세요.</div>' +
      '<div class="s3-now msg info">격자점을 클릭하세요.</div>' +
      '<div><b>1~50 표</b> <span class="progress s3-count"></span><div class="numtable s3-table"></div>' +
      '<div class="progress">주황: 무리수로 나옴 · 회색: 정수로 나옴 · 흰색: 아직 안 나옴</div></div>' +
      '<div><b>모은 수</b><div class="s3-list collected"></div></div>' +
      '<div><label class="q">√ 안의 수에는 어떤 규칙이 있나요?</label><textarea data-note="s3a"></textarea></div>' +
      '<div><label class="q">1~50 중 대각선으로 나타낼 수 없는 수는 무엇인가요? 이유는?</label><textarea data-note="s3b"></textarea></div>' +
      '</aside>';
    var q = function (s) { return section.querySelector(s); };

    var board = global.Board.create(q('.s3-board'), { xMin: -0.6, xMax: 15.5, yMin: -0.9, yMax: 10.5 });
    board.drawGrid({ latticeXMin: 0, latticeXMax: 10, latticeYMin: 0, latticeYMax: 10, lineMin: 0, lineMax: 15,
      gridYMin: 0, noLineHits: true, skip: function (x, y) { return x === 0 && y === 0; } });
    board.point('marks', 0, 0, '#d9363e', 6);
    board.label('marks', 0, 0, 'O', { dx: -14, dy: -14, color: '#d9363e' });
    board.setClickable({ lattice: true, line: false });

    var busy = false;

    function drawHistory(n, a, b) {
      var r = Math.sqrt(n);
      board.arc('fill', 0, 0, r, Math.atan2(b, a), 0, C.light, { ms: 0, width: 1.2 });
      board.point('fill', r, 0, C.orange, 3);
    }

    function renderTable() {
      var html = '';
      for (var n = 1; n <= 50; n++) {
        var found = store.found3.indexOf(n) >= 0;
        var cls = found ? (Core.isSquare(n) ? 'int' : 'irr') : '';
        html += '<div class="' + cls + '">' + n + '</div>';
      }
      q('.s3-table').innerHTML = html;
      var irr = store.found3.filter(function (k) { return !Core.isSquare(k); }).length;
      q('.s3-count').textContent = '찾은 수 ' + store.found3.length + '개 (무리수 ' + irr + '개)';
    }

    function renderList() {
      q('.s3-list').innerHTML = store.found3.slice().reverse().map(function (n) {
        var tex = n + Core.twoSquares(n).map(function (p) { return Core.decompTex(p[0], p[1]).replace(/^\d+/, ''); }).join('') + '\\;\\Rightarrow\\;' + (Core.isSquare(n) ? '\\sqrt{' + n + '}=' + Core.sqrtTex(n) : Core.sqrtTex(n));
        return '<div>' + Tex.html(tex) + (Core.isSquare(n) ? ' <span class="tag">정수</span>' : '') + '</div>';
      }).join('') || '<span class="progress">아직 없음</span>';
    }

    board.onLattice(function (a, b) {
      if (busy) return;
      busy = true;
      var n = a * a + b * b, r = Math.sqrt(n);
      board.clear('shapes');
      board.segment('shapes', 0, 0, a, b, C.blue, { width: 3 });
      board.point('shapes', a, b, C.blue, 5);
      board.arc('shapes', 0, 0, r, Math.atan2(b, a), 0, C.orange, { ms: 800, width: 3, compass: true }).then(function () {
        board.point('shapes', r, 0, C.orange, 7);
        board.label('shapes', r, 0, Core.sqrtTex(n), { dy: -22, cls: 'big', color: C.orange });
        var isNew = store.found3.indexOf(n) < 0;
        if (isNew) { store.found3.push(n); save(); drawHistory(n, a, b); }
        q('.s3-now').innerHTML = Tex.html('(' + a + ',' + b + ')\\;:\\;' + Core.decompTex(a, b) + '\\;\\Rightarrow\\;' +
          (Core.isSquare(n) ? '\\sqrt{' + n + '}=' + Core.sqrtTex(n) : Core.sqrtTex(n))) +
          (isNew ? ' <b>새로 찾음!</b>' : ' (이미 찾은 수)');
        renderTable(); renderList();
        busy = false;
      });
    });

    Array.prototype.forEach.call(section.querySelectorAll('textarea[data-note]'), function (t) {
      var k = t.getAttribute('data-note');
      t.value = store.notes[k];
      t.addEventListener('input', function () { store.notes[k] = t.value; save(); });
    });

    store.found3.forEach(function (n) { var p = Core.twoSquares(n)[0]; drawHistory(n, p[0], p[1]); });
    renderTable(); renderList();
  }

  global.Explore3 = { mount: mount };
})(window);
