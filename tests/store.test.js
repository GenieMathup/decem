test('validateLogin: 앞뒤 공백 자르기', function () {
  eq(validateLogin('  30215 ', ' 홍길동 '), { ok: true, id: '30215', name: '홍길동' });
});
test('validateLogin: 빈 값 거부', function () {
  ok(!validateLogin('', '홍길동').ok, '학번 빈 값');
  ok(!validateLogin('30215', '   ').ok, '이름 공백');
  ok(typeof validateLogin('', '').msg === 'string', '안내 문구');
});
test('ExamStore 저장·불러오기 왕복', function () {
  ExamStore.reset();
  eq(ExamStore.load(), null);
  var s = { id: '1', name: '가', seed: 42, startedAt: '2026-12-14T01:00:00.000Z', index: 2,
    answers: [{ start: 0, dx: 1, dy: 2, dir: 1 }, null, null, null, null, null], submittedAt: null };
  ExamStore.save(s);
  eq(ExamStore.load(), s);
  ExamStore.reset();
  eq(ExamStore.load(), null);
});
test('ExamStore: 깨진 저장값은 null', function () {
  localStorage.setItem('decem-exam-v1', '{깨짐');
  eq(ExamStore.load(), null);
  ExamStore.reset();
});
test('정답 직사각형: 길이·높이·방향', function () {
  Core.N_POOL.forEach(function (n) {
    [1, -1].forEach(function (sign) {
      var r = ProblemRunner.answerRect({ start: 0, n: n, sign: sign });
      eq(r.dx * r.dx + r.dy * r.dy, n, 'n=' + n);
      ok(r.dy >= 1 && r.dy <= 4, '높이 n=' + n);
      ok(Math.sign(r.dx) === sign, '방향 n=' + n);
    });
  });
});
test('PracticeStore 기본값', function () {
  localStorage.removeItem('decem-practice-v1');
  eq(PracticeStore.load(), { id: '', name: '', found3: [], made41: [], pairs42: [],
    notes: { s3a: '', s3b: '', s41: '', s42a: '', s42b: '' } });
});
test('PracticeStore 왕복과 빠진 칸 채우기', function () {
  var p = PracticeStore.load();
  p.name = '가'; p.found3 = [5, 13]; p.notes.s3a = '두 제곱수의 합';
  PracticeStore.save(p);
  eq(PracticeStore.load(), p);
  localStorage.setItem('decem-practice-v1', JSON.stringify({ found3: [2] }));
  var q = PracticeStore.load();
  eq(q.found3, [2]); eq(q.made41, []); eq(q.notes.s42b, '');
  localStorage.removeItem('decem-practice-v1');
});
