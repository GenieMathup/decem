test('twoSquares', function () {
  eq(Core.twoSquares(13), [[2, 3]]);
  eq(Core.twoSquares(25), [[0, 5], [3, 4]]);
  eq(Core.twoSquares(6), []);
  eq(Core.twoSquares(200), [[10, 10]]);
});
test('isSquare', function () { ok(Core.isSquare(25) && !Core.isSquare(8) && Core.isSquare(0)); });
test('unreachable 앞부분', function () { eq(Core.unreachable(50).slice(0, 8), [3, 6, 7, 11, 12, 14, 15, 19]); });
test('sqrtTex', function () { eq(Core.sqrtTex(25), '5'); eq(Core.sqrtTex(8), '\\sqrt{8}'); });
test('decompTex', function () { eq(Core.decompTex(2, 3), '13=2^2+3^2'); });
test('4단계 계산', function () { eq(Core.stackSq(5, 1), 6); eq(Core.similaritySq(2, 3), 6); });
test('4단계 목표는 모두 대각선으로 안 되는 수', function () {
  var u = Core.unreachable(50);
  ok(Core.S4_TARGETS.length > 0 && Core.S4_TARGETS.every(function (n) { return u.indexOf(n) >= 0; }));
});
