// Core: 문제 생성, 채점, 탐구 계산 (화면과 무관한 순수 함수)
(function (global) {
  'use strict';

  var N_POOL = [2, 5, 8, 10, 13, 17, 18, 20];
  var LINE_LIMIT = 5;

  // mulberry32: 같은 seed면 같은 수열
  function makeRng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function randInt(rng, lo, hi) { return lo + Math.floor(rng() * (hi - lo + 1)); }

  function shuffle(rng, arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function arrival(p) { return p.start + p.sign * Math.sqrt(p.n); }

  // 출발점 부호 sg, 방향 sign, n일 때 도착점이 -LINE_LIMIT~LINE_LIMIT 안에 드는 출발점 목록
  function feasibleStarts(sg, sign, n) {
    var out = [];
    for (var a = 1; a <= 5; a++) {
      if (Math.abs(sg * a + sign * Math.sqrt(n)) <= LINE_LIMIT) out.push(sg * a);
    }
    return out;
  }

  function generateProblems(rng) {
    var pool = shuffle(rng, N_POOL);
    var kinds = shuffle(rng, [[1, 1], [1, -1], [-1, 1], [-1, -1]]); // [출발점 부호, 방향]
    // 바깥쪽으로 가는 유형(양수→오른쪽, 음수→왼쪽)은 고를 수 있는 n이 적으니 먼저 배정
    var order = [0, 1, 2, 3].sort(function (i, j) {
      return (kinds[j][0] === kinds[j][1] ? 1 : 0) - (kinds[i][0] === kinds[i][1] ? 1 : 0);
    });
    var stage2 = [];
    order.forEach(function (i) {
      var k = kinds[i];
      for (var t = 0; t < pool.length; t++) {
        var starts = feasibleStarts(k[0], k[1], pool[t]);
        if (starts.length) {
          stage2[i] = { id: '2-' + (i + 1), stage: 2, start: starts[randInt(rng, 0, starts.length - 1)], n: pool[t], sign: k[1] };
          pool.splice(t, 1);
          return;
        }
      }
    });
    var list = [];
    shuffle(rng, [1, -1]).forEach(function (sign, i) {
      list.push({ id: '1-' + (i + 1), stage: 1, start: 0, n: pool[i], sign: sign });
    });
    return list.concat(stage2);
  }

  function scoreAnswer(p, a) {
    return {
      start: a.start === p.start,
      diag: a.dx * a.dx + a.dy * a.dy === p.n,
      dir: a.dir === p.sign
    };
  }

  function summarize(results) {
    var cells = 0, perfect = 0;
    results.forEach(function (r) {
      var c = (r.start ? 1 : 0) + (r.diag ? 1 : 0) + (r.dir ? 1 : 0);
      cells += c;
      if (c === 3) perfect++;
    });
    return { cells: cells, total: 18, perfect: perfect };
  }

  function problemTex(p) {
    var root = '\\sqrt{' + p.n + '}';
    if (p.start === 0) return (p.sign < 0 ? '-' : '') + root;
    return p.start + (p.sign < 0 ? '-' : '+') + root;
  }

  // ---- 3·4단계 탐구 계산 ----
  var S4_TARGETS = [3, 6, 7, 11, 12, 14, 15];

  function isSquare(n) { var r = Math.round(Math.sqrt(n)); return r * r === n; }

  function twoSquares(n, max) {
    if (max === undefined) max = 10;
    var out = [];
    for (var a = 0; a <= max; a++) {
      for (var b = a; b <= max; b++) if (a * a + b * b === n) out.push([a, b]);
    }
    return out;
  }

  function unreachable(limit, max) {
    var out = [];
    for (var n = 1; n <= limit; n++) if (twoSquares(n, max).length === 0) out.push(n);
    return out;
  }

  function sqrtTex(n) { return isSquare(n) ? String(Math.round(Math.sqrt(n))) : '\\sqrt{' + n + '}'; }

  function decompTex(a, b) { return (a * a + b * b) + '=' + a + '^2+' + b + '^2'; }

  function stackSq(m, k) { return m + k * k; }

  function similaritySq(p, q) { return p * q; }

  global.Core = {
    S4_TARGETS: S4_TARGETS,
    isSquare: isSquare,
    twoSquares: twoSquares,
    unreachable: unreachable,
    sqrtTex: sqrtTex,
    decompTex: decompTex,
    stackSq: stackSq,
    similaritySq: similaritySq,
    N_POOL: N_POOL,
    makeRng: makeRng,
    generateProblems: generateProblems,
    arrival: arrival,
    scoreAnswer: scoreAnswer,
    summarize: summarize,
    problemTex: problemTex
  };
})(window);
