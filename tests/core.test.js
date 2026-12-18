test('같은 seed면 같은 문제', function () {
  eq(Core.generateProblems(Core.makeRng(7)), Core.generateProblems(Core.makeRng(7)));
});
test('6문제 구성과 범위', function () {
  for (var s = 1; s <= 2000; s++) {
    var ps = Core.generateProblems(Core.makeRng(s));
    eq(ps.map(function (p) { return p.id; }), ['1-1', '1-2', '2-1', '2-2', '2-3', '2-4']);
    ok(new Set(ps.map(function (p) { return p.n; })).size === 6, 'n 중복 seed ' + s);
    ok(ps.every(function (p) { return Core.N_POOL.indexOf(p.n) >= 0; }), 'n 후보');
    ok(ps.every(function (p) { return Math.abs(Core.arrival(p)) <= 5; }), '도착점 -5~5 seed ' + s);
    ok(ps.every(function (p) { var r = ProblemRunner.answerRect(p); return Math.abs(p.start + r.dx) <= 5; }), '정답 격자점 -5~5 seed ' + s);
    var s1 = ps.filter(function (p) { return p.stage === 1; });
    ok(s1.every(function (p) { return p.start === 0; }) && s1.some(function (p) { return p.sign === 1; }) && s1.some(function (p) { return p.sign === -1; }), '1단계');
    var s2 = ps.filter(function (p) { return p.stage === 2; });
    eq(s2.map(function (p) { return (p.start > 0 ? 'P' : 'N') + (p.sign > 0 ? 'R' : 'L'); }).sort(), ['NL', 'NR', 'PL', 'PR']);
    ok(s2.every(function (p) { return p.start !== 0 && Math.abs(p.start) <= 5; }), '2단계 출발점');
  }
});
test('seed가 다르면 대체로 다른 문제', function () {
  var keys = new Set();
  for (var s = 1; s <= 50; s++) keys.add(JSON.stringify(Core.generateProblems(Core.makeRng(s))));
  ok(keys.size >= 45, '서로 다른 세트 ' + keys.size);
});
test('세 항목 독립 채점', function () {
  var p = { id: '2-2', stage: 2, start: 2, n: 10, sign: -1 };
  eq(Core.scoreAnswer(p, { start: 2, dx: 1, dy: 3, dir: -1 }), { start: true, diag: true, dir: true });
  eq(Core.scoreAnswer(p, { start: 2, dx: -3, dy: 1, dir: -1 }), { start: true, diag: true, dir: true });
  eq(Core.scoreAnswer(p, { start: 1, dx: 3, dy: 1, dir: 1 }), { start: false, diag: true, dir: false });
  eq(Core.scoreAnswer(p, { start: 2, dx: 0, dy: 3, dir: -1 }), { start: true, diag: false, dir: true });
});
test('요약', function () {
  eq(Core.summarize([{ start: true, diag: true, dir: true }, { start: true, diag: false, dir: true }]), { cells: 5, total: 18, perfect: 1 });
});
test('problemTex', function () {
  eq(Core.problemTex({ start: 0, n: 13, sign: 1 }), '\\sqrt{13}');
  eq(Core.problemTex({ start: 0, n: 5, sign: -1 }), '-\\sqrt{5}');
  eq(Core.problemTex({ start: 2, n: 10, sign: -1 }), '2-\\sqrt{10}');
  eq(Core.problemTex({ start: -1, n: 5, sign: 1 }), '-1+\\sqrt{5}');
});
test('2단계 출발점이 여러 값으로 나옴', function () {
  var starts = new Set();
  for (var s = 1; s <= 200; s++) Core.generateProblems(Core.makeRng(s)).forEach(function (p) { if (p.stage === 2) starts.add(p.start); });
  ok(starts.size >= 8, '출발점 종류 ' + starts.size);
});
