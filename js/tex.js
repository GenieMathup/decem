// Tex: KaTeX 래퍼
(function (global) {
  'use strict';
  var opts = { throwOnError: false };
  global.Tex = {
    render: function (el, tex) { global.katex.render(tex, el, opts); },
    html: function (tex) { return global.katex.renderToString(tex, opts); },
    // 'abc $\\sqrt{2}$ def' 처럼 $…$ 안만 수식으로 바꾼 HTML (글자 부분은 이스케이프)
    mixed: function (text) {
      return String(text).split('$').map(function (part, i) {
        if (i % 2) return global.katex.renderToString(part, opts);
        return part.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      }).join('');
    }
  };
})(window);
