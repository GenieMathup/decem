// ProblemRunner: 1·2단계 한 문제 진행 (① 출발점 → ② 격자점 → ③ 방향 → 확인)
(function (global) {
  'use strict';
  var C = { red: '#d9363e', blue: '#1c64d1', orange: '#f08c00', green: '#2b8a3e' };
  var STAGE_VIEW = { xMin: -5.6, xMax: 5.6, yMin: -1.1, yMax: 4.5 };

  function setupBoard(container) {
    var b = global.Board.create(container, STAGE_VIEW);
    b.drawGrid({ latticeXMin: -5, latticeXMax: 5, latticeYMin: 1, latticeYMax: 4, lineMin: -5, lineMax: 5, gridYMin: 0 });
    return b;
  }


  // 길이 n의 정답 직사각형: 세로(dy)는 0이 아닌 작은 쪽, 가로는 도착 방향 쪽으로
  function answerRect(p) {
    var pairs = global.Core.twoSquares(p.n, 4).filter(function (q) { return q[0] > 0; });
    var q = pairs[0] || global.Core.twoSquares(p.n, 10)[0];
    return { dx: p.sign * q[1], dy: q[0] };
  }

  function create(o) {
    var board = o.board, panel = o.panel, p = o.problem, exam = o.mode === 'exam';
    var ans, step, busy = false, locked = false, attempts = 0, firstScore = null;

    panel.innerHTML =
      '<h2>' + o.title + '</h2>' +
      '<div class="question">' + global.Tex.mixed('$' + global.Core.problemTex(p) + '$ 을(를) 수직선 위에 나타내시오.') + '</div>' +
      '<ol class="steps">' +
      '<li data-s="1">① 출발점을 수직선에서 클릭</li>' +
      '<li data-s="2">② 직사각형의 꼭짓점(격자점) 클릭</li>' +
      '<li data-s="3">③ 호를 내릴 방향 고르기</li>' +
      '</ol>' +
      '<div class="row"><button class="btn dir" data-d="-1">◀ 왼쪽으로</button><button class="btn dir" data-d="1">오른쪽으로 ▶</button></div>' +
      '<div class="row"><button class="btn" data-act="reset">다시 고르기</button><button class="btn primary" data-act="ok">확인</button></div>' +
      '<div class="out"></div>' +
      (o.progress ? '<div class="progress">' + o.progress + '</div>' : '');

    var q = function (sel) { return panel.querySelector(sel); };
    var out = q('.out');

    function refresh() {
      Array.prototype.forEach.call(panel.querySelectorAll('.steps li'), function (li) {
        var s = +li.getAttribute('data-s');
        li.className = s < step ? 'done' : (s === step ? 'now' : '');
      });
      Array.prototype.forEach.call(panel.querySelectorAll('.btn.dir'), function (bt) {
        bt.disabled = locked || busy || step < 3;
        bt.classList.toggle('on', ans.dir === +bt.getAttribute('data-d'));
      });
      q('[data-act=ok]').disabled = locked || busy || step !== 4;
      q('[data-act=reset]').disabled = locked || busy || step === 1;
      board.setClickable({ line: !locked && !busy && step === 1, lattice: !locked && !busy && (step === 2 || step === 3) });
    }

    function reset() {
      ['shapes', 'marks', 'answer'].forEach(board.clear); board.compass.hide();
      ans = { start: null, dx: null, dy: null, dir: null };
      step = 1; out.innerHTML = '';
      refresh();
    }

    board.onLinePoint(function (x) {
      if (busy || locked || step !== 1) return;
      ans.start = x;
      board.point('marks', x, 0, C.red, 7);
      board.compass.show(x, 0);
      board.label('marks', x, 0, 'A', { dx: -14, dy: -16, color: C.red });
      step = 2; refresh();
    });

    board.onLattice(function (x, y) {
      if (busy || locked || (step !== 2 && step !== 3)) return;
      board.clear('shapes');
      ans.dx = x - ans.start; ans.dy = y;
      board.rect('shapes', ans.start, 0, x, y, C.blue, { dash: true, width: 1.5 });
      board.segment('shapes', ans.start, 0, x, y, C.blue, { width: 3 });
      board.point('shapes', x, y, C.blue, 5);
      board.compass.place(ans.start, 0, x, y);
      board.label('shapes', x, y, 'B', { dx: 12, dy: -14, color: C.blue });
      if (!exam) {
        var sq = ans.dx * ans.dx + ans.dy * ans.dy;
        board.label('shapes', (ans.start + x) / 2, y / 2, '\\overline{AB}=' + global.Core.sqrtTex(sq),
          { dx: 0, dy: -18, color: C.blue });
      }
      step = 3; refresh();
    });

    Array.prototype.forEach.call(panel.querySelectorAll('.btn.dir'), function (bt) {
      bt.addEventListener('click', function () {
        if (busy || locked || step !== 3) return;
        var d = +bt.getAttribute('data-d');
        var r = Math.sqrt(ans.dx * ans.dx + ans.dy * ans.dy);
        var a0 = Math.atan2(ans.dy, ans.dx), a1 = d > 0 ? 0 : Math.PI;
        ans.dir = d; busy = true; refresh();
        board.arc('shapes', ans.start, 0, r, a0, a1, C.orange, { ms: 900, compass: true }).then(function () {
          var px = ans.start + d * r;
          board.point('shapes', px, 0, C.orange, 7);
          board.label('shapes', px, 0, 'P', { dx: 0, dy: -20, color: C.orange });
          busy = false; step = 4; refresh();
        });
      });
    });

    q('[data-act=reset]').addEventListener('click', function () { if (!busy && !locked) reset(); });

    q('[data-act=ok]').addEventListener('click', function () {
      if (busy || locked || step !== 4) return;
      var score = global.Core.scoreAnswer(p, ans);
      attempts++;
      if (firstScore === null) firstScore = score;
      locked = true; refresh();
      var answer = { start: ans.start, dx: ans.dx, dy: ans.dy, dir: ans.dir };
      if (exam) {
        out.innerHTML = '<div class="msg info">제출했습니다. 다음 문제로 넘어갑니다.</div>';
        o.onDone(answer, score, firstScore); // 저장은 즉시, 화면 전환은 페이지가 늦춤
        return;
      }
      showPracticeResult(score, answer);
    });

    function cell(name, good) { return '<div class="' + (good ? 'o' : 'x') + '">' + name + '<br>' + (good ? '○' : '×') + '</div>'; }

    function showPracticeResult(score, answer) {
      var all = score.start && score.diag && score.dir;
      var hints = [];
      if (!score.start) hints.push('출발점: 식에서 √ 앞의 정수가 어디인지 보세요.');
      if (!score.diag) hints.push('대각선: 가로² + 세로² 가 √ 안의 수가 되는 직사각형을 찾으세요.');
      if (!score.dir) hints.push('방향: +√이면 오른쪽, −√이면 왼쪽입니다.');
      out.innerHTML =
        '<div class="checks">' + cell('출발점', score.start) + cell('대각선', score.diag) + cell('방향', score.dir) + '</div>' +
        (all ? '<div class="msg good">정답입니다!</div>' : '<div class="msg bad">' + hints.join('<br>') + '</div>') +
        '<div class="row">' +
        (all ? '' : '<button class="btn" data-act="retry">다시 풀기</button><button class="btn" data-act="show">정답 보기</button>') +
        '<button class="btn primary" data-act="next">다음 문제</button></div>';
      var retry = out.querySelector('[data-act=retry]'), show = out.querySelector('[data-act=show]');
      if (retry) retry.addEventListener('click', function () { locked = false; reset(); });
      if (show) show.addEventListener('click', function () { show.disabled = true; drawAnswer(); });
      var moved = false;
      out.querySelector('[data-act=next]').addEventListener('click', function () {
        if (moved) return;
        moved = true;
        o.onDone(answer, score, firstScore);
      });
    }

    function drawAnswer() {
      var r = answerRect(p), bx = p.start + r.dx, len = Math.sqrt(p.n);
      board.point('answer', p.start, 0, C.green, 6);
      board.rect('answer', p.start, 0, bx, r.dy, C.green, { dash: true, width: 1.5 });
      board.segment('answer', p.start, 0, bx, r.dy, C.green, { dash: true, width: 2.5 });
      board.arc('answer', p.start, 0, len, Math.atan2(r.dy, r.dx), p.sign > 0 ? 0 : Math.PI, C.green, { ms: 500, dash: true })
        .then(function () {
          board.point('answer', global.Core.arrival(p), 0, C.green, 6);
          board.label('answer', global.Core.arrival(p), 0, global.Core.problemTex(p), { dy: 30, color: C.green });
        });
    }

    reset();
    return { isBusy: function () { return busy; } };
  }

  global.ProblemRunner = { create: create, setupBoard: setupBoard, answerRect: answerRect };
})(window);
