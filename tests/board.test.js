function fixedDiv(w, h) {
  var d = document.createElement('div');
  d.style.cssText = 'position:relative;width:' + w + 'px;height:' + h + 'px';
  document.getElementById('fixtures').appendChild(d);
  return d;
}
test('toPx: 가로·세로 단위가 같고 가운데 정렬', function () {
  var b = Board.create(fixedDiv(800, 400), { xMin: -10, xMax: 10, yMin: -1, yMax: 4 });
  var o = b.toPx(0, 0), r = b.toPx(1, 0), u = b.toPx(0, 1);
  ok(Math.abs((r.x - o.x) - (o.y - u.y)) < 1e-9, '가로·세로 단위 같음');
  ok(Math.abs(o.x - 400) < 1e-9, '0이 가로 가운데');
  eq(r.x - o.x, 40);
});
test('resize 후 좌표 다시 계산', function () {
  var d = fixedDiv(800, 400);
  var b = Board.create(d, { xMin: -10, xMax: 10, yMin: -1, yMax: 4 });
  d.style.width = '400px'; b.resize();
  eq(b.toPx(1, 0).x - b.toPx(0, 0).x, 20);
});
test('라벨이 KaTeX로 그려지고 resize 때 따라감', function () {
  var d = fixedDiv(800, 400);
  var b = Board.create(d, { xMin: -10, xMax: 10, yMin: -1, yMax: 4 });
  b.label('t', 2, 0, '\\sqrt{5}');
  var el = d.querySelector('.lbl');
  ok(el && el.querySelector('.katex'), 'katex 렌더');
  eq(parseFloat(el.style.left), b.toPx(2, 0).x);
  d.style.width = '400px'; b.resize();
  eq(parseFloat(d.querySelector('.lbl').style.left), b.toPx(2, 0).x);
});
test('clear는 그 층의 도형과 라벨만 지움', function () {
  var d = fixedDiv(800, 400);
  var b = Board.create(d, { xMin: -10, xMax: 10, yMin: -1, yMax: 4 });
  b.point('a', 0, 0, 'red'); b.label('a', 0, 0, '0'); b.point('b', 1, 0, 'blue');
  b.clear('a');
  eq(b.layer('a').childNodes.length, 0);
  eq(b.layer('b').childNodes.length, 1);
  eq(d.querySelectorAll('.lbl').length, 0);
});
test('격자점 클릭이 좌표를 넘김', function () {
  var d = fixedDiv(800, 400), got = null;
  var b = Board.create(d, { xMin: -10, xMax: 10, yMin: -1, yMax: 4 });
  b.drawGrid({ latticeXMin: -10, latticeXMax: 10, latticeYMin: 1, latticeYMax: 4, lineMin: -10, lineMax: 10 });
  b.onLattice(function (x, y) { got = [x, y]; });
  b.setClickable({ lattice: true, line: false });
  var hit = d.querySelector('[data-lattice="2,3"]');
  ok(hit, '격자점 요소');
  hit.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  eq(got, [2, 3]);
});
test('클릭 꺼져 있으면 무시', function () {
  var d = fixedDiv(800, 400), got = null;
  var b = Board.create(d, { xMin: -10, xMax: 10, yMin: -1, yMax: 4 });
  b.drawGrid({ latticeXMin: -10, latticeXMax: 10, latticeYMin: 1, latticeYMax: 4, lineMin: -10, lineMax: 10 });
  b.onLinePoint(function (x) { got = x; });
  b.setClickable({ lattice: false, line: false });
  d.querySelector('[data-line="3"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
  eq(got, null);
});
test('arc ms=0은 즉시 끝', function () {
  var d = fixedDiv(800, 400);
  var b = Board.create(d, { xMin: -10, xMax: 10, yMin: -1, yMax: 4 });
  var pr = b.arc('a', 0, 0, 2, Math.PI / 2, 0, 'orange', { ms: 0 });
  ok(pr && typeof pr.then === 'function');
  eq(b.layer('a').querySelectorAll('path').length, 1);
});
test('컴퍼스 경첩: 두 다리 길이가 같고 위쪽에 있음', function () {
  [[[100, 200], [180, 200]], [[100, 200], [100, 120]], [[300, 300], [120, 260]], [[50, 50], [52, 50]]].forEach(function (c) {
    var N = { x: c[0][0], y: c[0][1] }, P = { x: c[1][0], y: c[1][1] };
    var g = Board.compassGeom(N, P);
    var dn = Math.hypot(g.hinge.x - N.x, g.hinge.y - N.y), dp = Math.hypot(g.hinge.x - P.x, g.hinge.y - P.y);
    ok(Math.abs(dn - dp) < 1e-6, '두 다리 길이 같음');
    ok(Math.abs(dn - g.leg) < 1e-6, '다리 길이');
    ok(g.hinge.y < Math.max(N.y, P.y), '경첩이 위쪽');
  });
});
test('컴퍼스: 바늘·연필 위치와 호를 따라 이동', function () {
  var d = fixedDiv(800, 400);
  var b = Board.create(d, { xMin: -10, xMax: 10, yMin: -1, yMax: 4 });
  b.compass.place(1, 0, 3, 1);
  var st = b.compass.state();
  eq([st.nx, st.ny, st.px, st.py], [1, 0, 3, 1]);
  ok(d.querySelector('.compass .needle') && d.querySelector('.compass .pencil-tip'), '바늘·연필 모양');
  b.arc('a', 1, 0, Math.sqrt(5), Math.atan2(1, 2), 0, 'orange', { ms: 0, compass: true });
  st = b.compass.state();
  ok(Math.abs(st.px - (1 + Math.sqrt(5))) < 1e-9 && Math.abs(st.py) < 1e-9, '연필이 호 끝으로');
  b.compass.hide();
  ok(!d.querySelector('.compass') || d.querySelector('.compass').style.display === 'none', '숨김');
});
