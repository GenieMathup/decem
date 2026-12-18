// 연습 모드: 탭, 1·2단계 연습, 탐구 결과 화면
(function (global) {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var LABEL = { '1-1': '1단계 ①', '1-2': '1단계 ②', '2-1': '2단계 ①', '2-2': '2단계 ②', '2-3': '2단계 ③', '2-4': '2단계 ④' };
  var store = global.PracticeStore.load();
  var mounted = {};
  function save() { global.PracticeStore.save(store); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  // ---- 탭 ----
  function showTab(name) {
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (t) {
      t.classList.toggle('on', t.getAttribute('data-tab') === name);
    });
    Array.prototype.forEach.call(document.querySelectorAll('.tab-page'), function (s) {
      s.classList.toggle('hidden', s.id !== name);
    });
    if (!mounted[name]) { mounted[name] = true; MOUNT[name](); }
    if (name === 'res') renderResult();
  }
  Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (t) {
    t.addEventListener('click', function () { showTab(t.getAttribute('data-tab')); });
  });

  // ---- 1·2단계 연습 ----
  var board, set, perfectFirst;
  function newSet() {
    set = global.Core.generateProblems(global.Core.makeRng(Date.now() % 2147483648));
    perfectFirst = 0;
    run(0);
  }
  function run(i) {
    var panel = $('p12-panel');
    if (i >= set.length) {
      ['shapes', 'marks', 'answer'].forEach(board.clear); board.compass.hide();
      board.setClickable({ lattice: false, line: false });
      panel.innerHTML = '<h2>연습 결과</h2>' +
        '<div class="msg good">6문제 중 ' + perfectFirst + '문제를 첫 시도에 모두 맞혔습니다.</div>' +
        '<button class="btn primary" id="again">새 문제 6개</button>';
      $('again').addEventListener('click', newSet);
      return;
    }
    global.ProblemRunner.create({
      board: board, panel: panel, mode: 'practice', problem: set[i],
      title: '연습 ' + LABEL[set[i].id] + ' · ' + (i + 1) + ' / 6',
      progress: '첫 시도에 모두 맞힌 문제: ' + perfectFirst + '개',
      onDone: function (answer, score, first) {
        if (first.start && first.diag && first.dir) perfectFirst++;
        run(i + 1);
      }
    });
  }

  // ---- 탐구 결과 ----
  function listTex(arr) {
    if (!arr.length) return '<span class="progress">아직 없음</span>';
    return arr.map(function (t) { return global.Tex.html(t); }).join(', ');
  }
  function note(s) { return s ? '<div class="note">' + esc(s).replace(/\n/g, '<br>') + '</div>' : '<span class="progress">(적지 않음)</span>'; }

  function renderResult() {
    var found = store.found3.slice().sort(function (a, b) { return a - b; });
    var irr = found.filter(function (n) { return !global.Core.isSquare(n); });
    $('res').innerHTML =
      '<div class="sheet">' +
      '<h2>탐구 결과 — 무리수를 수직선 위에 나타내기</h2>' +
      '<div class="row" style="margin:8px 0 14px">' +
      '<div style="flex:1"><label class="q" for="rid">학번</label><input type="text" id="rid" value="' + esc(store.id) + '"></div>' +
      '<div style="flex:1"><label class="q" for="rname">이름</label><input type="text" id="rname" value="' + esc(store.name) + '"></div></div>' +
      '<table class="result explore"><tbody>' +
      '<tr><th>3단계</th><td>찾은 무리수 ' + irr.length + '개: ' + listTex(irr.map(global.Core.sqrtTex)) +
      '<div class="ans"><b>규칙</b> ' + note(store.notes.s3a) + '</div>' +
      '<div class="ans"><b>나타낼 수 없는 수와 이유</b> ' + note(store.notes.s3b) + '</div></td></tr>' +
      '<tr><th>4-1</th><td>만든 수: ' + listTex(store.made41.map(global.Core.sqrtTex)) +
      '<div class="ans"><b>좋은 점·불편한 점</b> ' + note(store.notes.s41) + '</div></td></tr>' +
      '<tr><th>4-2</th><td>성공한 두 점: ' + listTex(store.pairs42.map(function (q) {
        return '(-' + q[0] + ',0),(' + q[1] + ',0)\\to\\sqrt{' + q[0] * q[1] + '}';
      })) +
      '<div class="ans"><b>√6을 나타내는 다른 두 점</b> ' + note(store.notes.s42a) + '</div>' +
      '<div class="ans"><b>일반화</b> ' + note(store.notes.s42b) + '</div></td></tr>' +
      '</tbody></table>' +
      '<p class="progress">이 화면을 캡처해서 제출하세요. (점수에 들어가지 않는 탐구 기록입니다)</p></div>';
    $('rid').addEventListener('input', function () { store.id = this.value.trim(); save(); });
    $('rname').addEventListener('input', function () { store.name = this.value.trim(); save(); });
  }

  function placeholder(id, text) {
    return function () { $(id).innerHTML = '<div class="sheet"><p class="progress">' + text + '</p></div>'; };
  }

  var MOUNT = {
    p12: function () { board = global.ProblemRunner.setupBoard($('p12-board')); newSet(); },
    s3: function () { if (global.Explore3) global.Explore3.mount($('s3'), store, save); else placeholder('s3', '준비 중')(); },
    s41: function () { if (global.Explore41) global.Explore41.mount($('s41'), store, save); else placeholder('s41', '준비 중')(); },
    s42: function () { if (global.Explore42) global.Explore42.mount($('s42'), store, save); else placeholder('s42', '준비 중')(); },
    res: function () {}
  };

  showTab('p12');
})(window);
