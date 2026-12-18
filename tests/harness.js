// 아주 작은 브라우저 테스트 도구
(function () {
  var tests = [];
  window.test = function (name, fn) { tests.push({ name: name, fn: fn }); };
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  window.eq = function (actual, expected, msg) {
    if (!same(actual, expected)) {
      throw new Error((msg ? msg + ': ' : '') + '기대 ' + JSON.stringify(expected) + ' / 실제 ' + JSON.stringify(actual));
    }
  };
  window.ok = function (cond, msg) { if (!cond) throw new Error(msg || '조건 거짓'); };
  window.runAll = function () {
    var out = document.getElementById('out'), lines = [], pass = 0, fail = 0;
    tests.forEach(function (t) {
      try { t.fn(); pass++; lines.push('PASS ' + t.name); }
      catch (e) { fail++; lines.push('FAIL ' + t.name + ' — ' + (e && e.message)); }
    });
    lines.push('통과 ' + pass + ' / 실패 ' + fail);
    out.textContent = lines.join('\n');
  };
  window.addEventListener('error', function (e) {
    var out = document.getElementById('out');
    out.textContent += '\nERROR ' + e.message + '\n통과 0 / 실패 1';
  });
})();
