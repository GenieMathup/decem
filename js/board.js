// Board: 모눈·수직선을 SVG로 그리고, 그 위에 KaTeX 라벨 층을 겹친다.
(function (global) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var LAYER_ORDER = ['grid', 'fill', 'answer', 'shapes', 'marks', 'hit', 'tool'];

  function el(name, attrs) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
    return e;
  }

  function create(container, view) {
    container.classList.add('board');
    var svg = el('svg', { 'class': 'board-svg' });
    var labels = document.createElement('div');
    labels.className = 'labels';
    container.appendChild(svg);
    container.appendChild(labels);

    var layers = {};
    var shapes = [];   // {layer, draw: () => Element[]}
    var labelList = []; // {layer, x, y, dx, dy, node}
    var handlers = { lattice: null, line: null };
    var unit = 1, ox = 0, oy = 0, W = 0, H = 0;

    function layer(name) {
      if (!layers[name]) {
        var g = el('g', { 'data-layer': name });
        layers[name] = g;
        // 정해진 순서대로 끼워 넣기 (모르는 층은 'hit' 바로 앞)
        var idx = LAYER_ORDER.indexOf(name);
        if (idx < 0) idx = LAYER_ORDER.length - 1.5;
        var before = null;
        Array.prototype.forEach.call(svg.childNodes, function (c) {
          var ci = LAYER_ORDER.indexOf(c.getAttribute('data-layer'));
          if (ci < 0) ci = LAYER_ORDER.length - 1.5;
          if (!before && ci > idx) before = c;
        });
        svg.insertBefore(g, before);
      }
      return layers[name];
    }

    function measure() {
      W = container.clientWidth; H = container.clientHeight;
      unit = Math.min(W / (view.xMax - view.xMin), H / (view.yMax - view.yMin));
      ox = (W - unit * (view.xMax - view.xMin)) / 2;
      oy = (H - unit * (view.yMax - view.yMin)) / 2;
      svg.setAttribute('width', W); svg.setAttribute('height', H);
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    }

    function toPx(x, y) {
      return { x: ox + (x - view.xMin) * unit, y: oy + (view.yMax - y) * unit };
    }

    function add(layerName, draw) {
      var rec = { layer: layerName, draw: draw, nodes: [] };
      shapes.push(rec);
      paint(rec);
      return rec;
    }
    function paint(rec) {
      var g = layer(rec.layer);
      rec.nodes = [].concat(rec.draw());
      rec.nodes.forEach(function (n) { g.appendChild(n); });
    }
    function placeLabel(l) {
      var p = toPx(l.x, l.y);
      l.node.style.left = (p.x + l.dx) + 'px';
      l.node.style.top = (p.y + l.dy) + 'px';
    }

    function resize() {
      measure();
      shapes.forEach(function (rec) {
        rec.nodes.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
        paint(rec);
      });
      labelList.forEach(placeLabel);
      compass.render();
    }

    function clear(name) {
      shapes = shapes.filter(function (rec) {
        if (rec.layer !== name) return true;
        rec.nodes.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
        return false;
      });
      labelList = labelList.filter(function (l) {
        if (l.layer !== name) return true;
        labels.removeChild(l.node);
        return false;
      });
      if (layers[name]) while (layers[name].firstChild) layers[name].removeChild(layers[name].firstChild);
    }

    function point(layerName, x, y, color, r) {
      return add(layerName, function () {
        var p = toPx(x, y);
        return el('circle', { cx: p.x, cy: p.y, r: r || 6, fill: color, stroke: '#fff', 'stroke-width': 1.5 });
      });
    }

    function segment(layerName, x1, y1, x2, y2, color, o) {
      o = o || {};
      return add(layerName, function () {
        var a = toPx(x1, y1), b = toPx(x2, y2);
        return el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: color, 'stroke-width': o.width || 2.5,
          'stroke-dasharray': o.dash ? '7 5' : null, 'stroke-linecap': 'round' });
      });
    }

    function rect(layerName, x1, y1, x2, y2, color, o) {
      o = o || {};
      return add(layerName, function () {
        var a = toPx(Math.min(x1, x2), Math.max(y1, y2)), b = toPx(Math.max(x1, x2), Math.min(y1, y2));
        return el('rect', { x: a.x, y: a.y, width: b.x - a.x, height: b.y - a.y, fill: o.fill || 'none',
          stroke: color, 'stroke-width': o.width || 2, 'stroke-dasharray': o.dash ? '7 5' : null });
      });
    }

    function polygon(layerName, pts, color, fill, o) {
      o = o || {};
      return add(layerName, function () {
        var s = pts.map(function (q) { var p = toPx(q[0], q[1]); return p.x + ',' + p.y; }).join(' ');
        return el('polygon', { points: s, stroke: color, fill: fill || 'none', 'stroke-width': o.width || 1.5,
          'stroke-dasharray': o.dash ? '6 4' : null });
      });
    }

    function arcPath(cx, cy, r, a0, a) {
      var c = toPx(cx, cy), R = r * unit;
      var sx = c.x + R * Math.cos(a0), sy = c.y - R * Math.sin(a0);
      var ex = c.x + R * Math.cos(a), ey = c.y - R * Math.sin(a);
      var large = Math.abs(a - a0) > Math.PI ? 1 : 0;
      var sweep = a > a0 ? 0 : 1; // 수학 각 증가 = 화면 반시계
      return 'M' + sx + ' ' + sy + ' A' + R + ' ' + R + ' 0 ' + large + ' ' + sweep + ' ' + ex + ' ' + ey;
    }

    // 중심 (cx,cy), 반지름 r, 각 a0 → a1 (라디안) 호. 애니메이션이 끝나면 resolve.
    function arc(layerName, cx, cy, r, a0, a1, color, o) {
      o = o || {};
      var ms = o.ms === undefined ? 700 : o.ms;
      var cur = ms > 0 ? a0 : a1;
      var path;
      add(layerName, function () {
        path = el('path', { d: arcPath(cx, cy, r, a0, cur), fill: 'none', stroke: color,
          'stroke-width': o.width || 2.5, 'stroke-dasharray': o.dash ? '7 5' : null });
        return path;
      });
      var follow = function (a) { if (o.compass) compass.place(cx, cy, cx + r * Math.cos(a), cy + r * Math.sin(a)); };
      follow(cur);
      if (ms <= 0) return Promise.resolve();
      return new Promise(function (resolve) {
        var t0 = null;
        function step(t) {
          if (t0 === null) t0 = t;
          var k = Math.min(1, (t - t0) / ms);
          cur = a0 + (a1 - a0) * k;
          path.setAttribute('d', arcPath(cx, cy, r, a0, cur));
          follow(cur);
          if (k < 1) requestAnimationFrame(step); else resolve();
        }
        requestAnimationFrame(step);
      });
    }

    function label(layerName, x, y, tex, o) {
      o = o || {};
      var node = document.createElement('div');
      node.className = 'lbl' + (o.cls ? ' ' + o.cls : '');
      if (o.color) node.style.color = o.color;
      global.Tex.render(node, tex);
      labels.appendChild(node);
      var l = { layer: layerName, x: x, y: y, dx: o.dx || 0, dy: o.dy || 0, node: node };
      labelList.push(l);
      placeLabel(l);
      return node;
    }

    // 클릭 영역 (반지름은 단위의 0.32배, 최소 10px)
    function hotspot(layerName, x, y, onClick, o) {
      o = o || {};
      return add(layerName, function () {
        var p = toPx(x, y);
        var g = el('g', { 'class': 'hot ' + (o.cls || '') });
        if (o.data) g.setAttribute(o.data[0], o.data[1]);
        g.appendChild(el('circle', { cx: p.x, cy: p.y, r: o.dot === undefined ? 3 : o.dot, 'class': 'hot-dot' }));
        g.appendChild(el('circle', { cx: p.x, cy: p.y, r: Math.max(10, unit * 0.32), 'class': 'hot-area' }));
        g.addEventListener('click', function (e) { e.stopPropagation(); onClick(x, y); });
        return g;
      });
    }

    function tickLabels(o) {
      for (var x = o.lineMin; x <= o.lineMax; x++) {
        label('grid', x, 0, String(x), { dy: Math.max(14, unit * 0.42), cls: 'tick' });
      }
    }

    function drawGrid(o) {
      clear('grid'); clear('hit');
      var gx0 = Math.ceil(view.xMin), gx1 = Math.floor(view.xMax);
      var gy0 = Math.ceil(Math.max(view.yMin, o.gridYMin === undefined ? view.yMin : o.gridYMin));
      var gy1 = Math.floor(view.yMax);
      add('grid', function () {
        var out = [];
        for (var x = gx0; x <= gx1; x++) {
          var a = toPx(x, gy0), b = toPx(x, gy1);
          out.push(el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, 'class': 'grid-line' }));
        }
        for (var y = gy0; y <= gy1; y++) {
          var c = toPx(gx0, y), d = toPx(gx1, y);
          out.push(el('line', { x1: c.x, y1: c.y, x2: d.x, y2: d.y, 'class': 'grid-line' }));
        }
        // 수직선 (화살표 포함)
        var L = toPx(view.xMin + 0.1, 0), R = toPx(view.xMax - 0.1, 0);
        out.push(el('line', { x1: L.x, y1: L.y, x2: R.x, y2: R.y, 'class': 'axis' }));
        out.push(el('polygon', { points: (R.x + 4) + ',' + R.y + ' ' + (R.x - 8) + ',' + (R.y - 5) + ' ' + (R.x - 8) + ',' + (R.y + 5), 'class': 'axis-head' }));
        for (var t = o.lineMin; t <= o.lineMax; t++) {
          var p = toPx(t, 0);
          out.push(el('line', { x1: p.x, y1: p.y - 6, x2: p.x, y2: p.y + 6, 'class': 'tick-line' }));
        }
        return out;
      });
      tickLabels(o);
      var skip = o.skip || function () { return false; };
      for (var lx = o.latticeXMin; lx <= o.latticeXMax; lx++) {
        for (var ly = o.latticeYMin; ly <= o.latticeYMax; ly++) {
          if (skip(lx, ly)) continue;
          hotspot('hit', lx, ly, function (x, y) { if (handlers.lattice) handlers.lattice(x, y); },
            { cls: 'lattice', data: ['data-lattice', lx + ',' + ly] });
        }
      }
      if (!o.noLineHits) {
        for (var nx = o.lineMin; nx <= o.lineMax; nx++) {
          hotspot('hit', nx, 0, function (x) { if (handlers.line) handlers.line(x); },
            { cls: 'linept', dot: 0, data: ['data-line', String(nx)] });
        }
      }
    }

    function setClickable(o) {
      svg.classList.toggle('no-lattice', !o.lattice);
      svg.classList.toggle('no-line', !o.line);
    }

    // 클릭 꺼진 상태에서는 이벤트도 막는다 (CSS pointer-events + 이중 확인)
    var origLattice = function (fn) { handlers.lattice = function (x, y) { if (!svg.classList.contains('no-lattice')) fn(x, y); }; };
    var origLine = function (fn) { handlers.line = function (x) { if (!svg.classList.contains('no-line')) fn(x); }; };

    // ---- 컴퍼스 (바늘 다리 + 연필 다리) ----
    var compass = (function () {
      var st = null, g = null;
      function poly(parent, S, E, w0, w1, attrs) {
        var dx = E.x - S.x, dy = E.y - S.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
        var pts = [[S.x + nx * w0 / 2, S.y + ny * w0 / 2], [E.x + nx * w1 / 2, E.y + ny * w1 / 2],
          [E.x - nx * w1 / 2, E.y - ny * w1 / 2], [S.x - nx * w0 / 2, S.y - ny * w0 / 2]];
        attrs.points = pts.map(function (p) { return p[0] + ',' + p[1]; }).join(' ');
        parent.appendChild(el('polygon', attrs));
      }
      function along(A, B, dist) { // A에서 B 쪽으로 dist 픽셀
        var L = Math.hypot(B.x - A.x, B.y - A.y) || 1;
        return { x: A.x + (B.x - A.x) * dist / L, y: A.y + (B.y - A.y) * dist / L };
      }
      function render() {
        if (!g) { g = el('g', { 'class': 'compass' }); layer('tool').appendChild(g); }
        if (!st) { g.style.display = 'none'; return; }
        g.style.display = '';
        while (g.firstChild) g.removeChild(g.firstChild);
        var N = toPx(st.nx, st.ny), P = toPx(st.px, st.py);
        var geo = compassGeom(N, P), H = geo.hinge;
        // 손잡이: 경첩에서 두 다리 반대쪽으로
        var mid = { x: (N.x + P.x) / 2, y: (N.y + P.y) / 2 };
        var up = along(H, { x: 2 * H.x - mid.x, y: 2 * H.y - mid.y }, 22);
        poly(g, H, up, 7, 7, { fill: '#555', 'class': 'handle' });
        // 바늘 다리: 금속 다리 + 가는 바늘
        var nTop = along(N, H, 16);
        poly(g, H, nTop, 8, 6, { fill: '#9aa3ad', stroke: '#6b7380', 'stroke-width': 1 });
        g.appendChild(el('circle', { cx: nTop.x, cy: nTop.y, r: 4, fill: '#6b7380' }));
        poly(g, nTop, N, 2.6, 0.6, { fill: '#222', 'class': 'needle' });
        // 연필 다리: 금속 다리 + 노란 연필(몸통·나무·심)
        var body0 = along(P, H, 46), body1 = along(P, H, 16), wood1 = along(P, H, 5);
        poly(g, H, body0, 8, 6, { fill: '#9aa3ad', stroke: '#6b7380', 'stroke-width': 1 });
        poly(g, body0, body1, 11, 11, { fill: '#f2c230', stroke: '#b8901a', 'stroke-width': 1, 'class': 'pencil' });
        poly(g, body1, wood1, 11, 3.5, { fill: '#e9c79a', stroke: '#b98d5a', 'stroke-width': 1 });
        poly(g, wood1, P, 3.5, 0.6, { fill: '#333', 'class': 'pencil-tip' });
        g.appendChild(el('circle', { cx: H.x, cy: H.y, r: 7, fill: '#6b7380', stroke: '#444', 'stroke-width': 1 }));
      }
      return {
        place: function (nx, ny, px, py) { st = { nx: nx, ny: ny, px: px, py: py }; render(); },
        show: function (nx, ny) { st = { nx: nx, ny: ny, px: nx + 0.7, py: ny + 0.9 }; render(); },
        hide: function () { st = null; render(); },
        state: function () { return st; },
        render: render
      };
    })();

    measure();
    if (global.ResizeObserver) {
      var ro = new ResizeObserver(function () {
        if (container.clientWidth !== W || container.clientHeight !== H) resize();
      });
      ro.observe(container);
    }

    return {
      view: view,
      toPx: toPx,
      unit: function () { return unit; },
      resize: resize,
      layer: layer,
      clear: clear,
      point: point,
      segment: segment,
      rect: rect,
      polygon: polygon,
      arc: arc,
      label: label,
      hotspot: hotspot,
      drawGrid: drawGrid,
      onLattice: origLattice,
      onLinePoint: origLine,
      setClickable: setClickable,
      compass: compass
    };
  }

  // 바늘 N, 연필 P(픽셀)에 대해 경첩 위치: 두 다리 길이 같고, 화면 위쪽으로
  function compassGeom(N, P) {
    var dx = P.x - N.x, dy = P.y - N.y, d = Math.hypot(dx, dy);
    var ux = d > 1e-9 ? dx / d : 1, uy = d > 1e-9 ? dy / d : 0;
    var leg = Math.max(80, d / 2 + 40, d * 0.62);
    var h = Math.sqrt(leg * leg - (d / 2) * (d / 2));
    var c1 = { x: -uy, y: ux }, c2 = { x: uy, y: -ux };
    var pick = c1.y < c2.y - 1e-9 ? c1 : (c2.y < c1.y - 1e-9 ? c2 : (c1.x < 0 ? c1 : c2));
    return { hinge: { x: (N.x + P.x) / 2 + pick.x * h, y: (N.y + P.y) / 2 + pick.y * h }, leg: leg };
  }

  global.Board = { create: create, compassGeom: compassGeom };
})(window);
