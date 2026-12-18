// 평가 모드: 로그인 → 6문제 → 결과 화면
(function (global) {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var LABEL = { '1-1': '1단계 ①', '1-2': '1단계 ②', '2-1': '2단계 ①', '2-2': '2단계 ②', '2-3': '2단계 ③', '2-4': '2단계 ④' };
  var state, problems, board;

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmt(iso) {
    var d = new Date(iso);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function show(id) {
    ['login', 'work', 'result'].forEach(function (k) { $(k).classList.toggle('hidden', k !== id); });
    $('who').textContent = state ? state.id + ' ' + state.name : '';
  }

  function startLogin() {
    show('login');
    $('start').addEventListener('click', function () {
      var v = global.validateLogin($('sid').value, $('sname').value);
      if (!v.ok) { $('login-msg').textContent = v.msg; $('login-msg').classList.remove('hidden'); return; }
      state = { id: v.id, name: v.name, seed: Date.now() % 2147483648, startedAt: new Date().toISOString(),
        index: 0, answers: [null, null, null, null, null, null], submittedAt: null };
      global.ExamStore.save(state);
      startWork();
    });
  }

  function startWork() {
    problems = global.Core.generateProblems(global.Core.makeRng(state.seed));
    show('work');
    if (!board) board = global.ProblemRunner.setupBoard($('board'));
    run(state.index);
  }

  function run(i) {
    if (i >= problems.length) {
      state.submittedAt = new Date().toISOString();
      global.ExamStore.save(state);
      showResult();
      return;
    }
    global.ProblemRunner.create({
      board: board, panel: $('panel'), mode: 'exam', problem: problems[i],
      title: LABEL[problems[i].id] + ' · ' + (i + 1) + ' / 6',
      progress: '한 번 확인하면 고칠 수 없습니다.',
      onDone: function (answer) {
        state.answers[i] = answer;
        state.index = i + 1;
        global.ExamStore.save(state);
        setTimeout(function () { run(i + 1); }, 700);
      }
    });
  }

  function pickText(a) {
    if (!a) return '미제출';
    return '출발 ' + a.start + ', 가로 ' + Math.abs(a.dx) + '·세로 ' + a.dy + ', ' + (a.dir > 0 ? '오른쪽' : '왼쪽');
  }

  function showResult() {
    problems = global.Core.generateProblems(global.Core.makeRng(state.seed));
    var scores = problems.map(function (p, i) {
      var a = state.answers[i];
      return a ? global.Core.scoreAnswer(p, a) : { start: false, diag: false, dir: false };
    });
    var sum = global.Core.summarize(scores);
    var ox = function (b) { return '<td class="' + (b ? 'o' : 'x') + '">' + (b ? '○' : '×') + '</td>'; };
    var rows = problems.map(function (p, i) {
      var s = scores[i];
      return '<tr><td>' + LABEL[p.id] + '</td><td class="prob">' + global.Tex.html(global.Core.problemTex(p)) + '</td>' +
        ox(s.start) + ox(s.diag) + ox(s.dir) + '<td class="pick">' + pickText(state.answers[i]) + '</td></tr>';
    }).join('');
    $('result').innerHTML =
      '<div class="sheet">' +
      '<h2>수행평가 결과 — 무리수를 수직선 위에 나타내기</h2>' +
      '<div class="meta">' + esc(state.id) + ' ' + esc(state.name) + ' · ' + fmt(state.startedAt) + ' ~ ' + fmt(state.submittedAt) + '</div>' +
      '<table class="result"><thead><tr><th>문항</th><th>문제</th><th>출발점</th><th>대각선</th><th>방향</th><th>학생이 고른 것</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table>' +
      '<div class="total">18칸 중 ' + sum.cells + '칸 · 세 항목 모두 맞은 문제 ' + sum.perfect + '개</div>' +
      '<p class="progress">이 화면을 캡처해서 제출하세요.</p>' +
      '<button class="btn small" id="restart">새로 시작(다음 학생용)</button>' +
      '</div>';
    show('result');
    $('restart').addEventListener('click', function () {
      if (global.confirm('이 결과를 지우고 처음부터 시작할까요? 결과를 캡처했는지 먼저 확인하세요.')) {
        global.ExamStore.reset();
        global.location.reload();
      }
    });
  }

  state = global.ExamStore.load();
  if (state && state.submittedAt) showResult();
  else if (state) startWork();
  else startLogin();
})(window);
