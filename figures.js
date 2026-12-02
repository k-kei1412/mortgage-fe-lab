/*
 * 図の部品ライブラリ（window.FIG）
 * - 問題・解説・学ぶの図を SVG 文字列として作る。app.js は <img> として表示するため、図の中のスクリプトは実行されない（安全）
 * - 座標はすべて px。日本語の文字幅は 1文字 ≒ フォントサイズ、英数字 ≒ 0.58 倍で概算している
 */
(function () {
  'use strict';
  const FONT = "'Hiragino Sans','Hiragino Kaku Gothic ProN','Yu Gothic UI','Yu Gothic','Meiryo','Noto Sans JP',sans-serif";
  const MONO = "Consolas,Menlo,'Courier New',monospace";
  const C = {
    line: '#334155', text: '#1e293b', muted: '#64748b', grid: '#cbd5e1',
    fill: '#f1f5f9', white: '#ffffff',
    blue: '#dbeafe', blueS: '#2563eb', green: '#dcfce7', greenS: '#16a34a',
    amber: '#fef3c7', amberS: '#d97706', red: '#fee2e2', redS: '#dc2626',
    purple: '#ede9fe', purpleS: '#7c3aed'
  };
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  /** 文字列の表示幅の概算 */
  const tw = (s, size) => { let w = 0; for (const ch of String(s)) w += /[\u0000-ÿ]/.test(ch) ? 0.58 : 1; return w * (size || 13); };
  const r1 = (n) => Math.round(n * 10) / 10;

  function svg(w, h, body) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="${FONT}" font-size="13">`
      + '<defs>'
      + `<marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${C.line}"/></marker>`
      + `<marker id="ahs" viewBox="0 0 10 10" refX="1" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M10,0 L0,5 L10,10 z" fill="${C.line}"/></marker>`
      + `<marker id="ahr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${C.redS}"/></marker>`
      + '</defs>'
      + `<rect width="${w}" height="${h}" fill="#fff"/>` + body + '</svg>';
  }

  /** 文字（\n で複数行。y は1行目ではなく全体の中心） */
  function text(x, y, s, o) {
    o = o || {};
    const size = o.size || 13;
    const lines = String(s).split('\n');
    const lh = size * 1.3;
    const y0 = y - ((lines.length - 1) * lh) / 2;
    const attrs = `x="${r1(x)}" font-size="${size}" text-anchor="${o.anchor || 'middle'}" dominant-baseline="central" fill="${o.fill || C.text}"`
      + (o.weight ? ` font-weight="${o.weight}"` : '') + (o.mono ? ` font-family="${MONO}"` : '') + (o.italic ? ' font-style="italic"' : '');
    return lines.map((ln, i) => `<text ${attrs} y="${r1(y0 + i * lh)}">${esc(ln)}</text>`).join('');
  }

  function rect(x, y, w, h, o) {
    o = o || {};
    return `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${o.rx == null ? 6 : o.rx}" fill="${o.fill || C.white}" stroke="${o.stroke || C.line}" stroke-width="${o.sw || 1.4}"${o.dashed ? ' stroke-dasharray="5 4"' : ''}/>`;
  }

  function box(x, y, w, h, label, o) {
    o = o || {};
    return rect(x, y, w, h, o) + (label != null && label !== '' ? text(x + w / 2, y + h / 2, label, { size: o.size, weight: o.weight, fill: o.textFill, mono: o.mono }) : '');
  }

  function line(x1, y1, x2, y2, o) {
    o = o || {};
    const head = o.head === false ? '' : (o.red ? ' marker-end="url(#ahr)"' : ' marker-end="url(#ah)"');
    const tail = o.both ? ' marker-start="url(#ahs)"' : '';
    return `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" stroke="${o.red ? C.redS : (o.stroke || C.line)}" stroke-width="${o.sw || 1.4}"${o.dashed ? ' stroke-dasharray="5 4"' : ''}${head}${tail}/>`;
  }

  /** 折れ線（矢印付きにもできる） */
  function poly(points, o) {
    o = o || {};
    const head = o.head ? ' marker-end="url(#ah)"' : '';
    return `<polyline points="${points.map(p => p.map(r1).join(',')).join(' ')}" fill="none" stroke="${o.stroke || C.line}" stroke-width="${o.sw || 1.4}"${o.dashed ? ' stroke-dasharray="5 4"' : ''}${head}/>`;
  }

  /** 背景つきのラベル（線の上に置く文字） */
  function tag(x, y, s, o) {
    o = o || {};
    const size = o.size || 12;
    const lines = String(s).split('\n');
    const w = Math.max(...lines.map(l => tw(l, size))) + 8;
    const h = lines.length * size * 1.3 + 4;
    return `<rect x="${r1(x - w / 2)}" y="${r1(y - h / 2)}" width="${r1(w)}" height="${r1(h)}" rx="3" fill="${o.bg || '#fff'}" opacity="0.95"/>` + text(x, y, s, { size, fill: o.fill || C.text, weight: o.weight });
  }

  /* ---------------------------------------------------------------
   * graph：ノード（四角・丸・ひし形）と矢印。フロー図・状態遷移図・ネットワーク構成図などに使う
   *   nodes: [{ id, x, y（中心）, w, h, label, shape: 'rect'|'circle'|'diamond'|'plain', fill, stroke, r, size, double }]
   *   edges: [{ from, to, label, dashed, both, curve（曲げ量px）, nohead, red, lo（ラベル位置のずれ） }]
   * --------------------------------------------------------------- */
  function graph(spec) {
    const nodes = new Map();
    let body = '';
    for (const n of spec.nodes) {
      const size = n.size || 13;
      const shape = n.shape || 'rect';
      const lines = String(n.label == null ? '' : n.label).split('\n');
      const autoW = Math.max(...lines.map(l => tw(l, size))) + 20;
      const nn = Object.assign({ shape, size }, n);
      if (shape === 'circle') nn.r = n.r || Math.max(18, autoW / 2);
      else { nn.w = n.w || Math.max(autoW, 40); nn.h = n.h || Math.max(lines.length * size * 1.3 + 14, 30); }
      nodes.set(n.id, nn);
    }
    const boundary = (n, dx, dy) => {
      if (dx === 0 && dy === 0) return [n.x, n.y];
      if (n.shape === 'circle') { const L = Math.hypot(dx, dy); return [n.x + dx / L * n.r, n.y + dy / L * n.r]; }
      const hw = n.w / 2, hh = n.h / 2;
      if (n.shape === 'diamond') { const t = 1 / (Math.abs(dx) / hw + Math.abs(dy) / hh); return [n.x + dx * t, n.y + dy * t]; }
      if (n.shape === 'plain') { const t = Math.min(Math.abs(dx) > 0 ? hw / Math.abs(dx) : Infinity, Math.abs(dy) > 0 ? (hh * 0.7) / Math.abs(dy) : Infinity); return [n.x + dx * t, n.y + dy * t]; }
      const t = Math.min(Math.abs(dx) > 0 ? hw / Math.abs(dx) : Infinity, Math.abs(dy) > 0 ? hh / Math.abs(dy) : Infinity);
      return [n.x + dx * t, n.y + dy * t];
    };
    let edgeSvg = '', labelSvg = '';
    for (const e of spec.edges || []) {
      const a = nodes.get(e.from), b = nodes.get(e.to);
      if (!a || !b) continue;
      const stroke = e.red ? C.redS : C.line;
      const marker = e.nohead ? '' : (e.red ? ' marker-end="url(#ahr)"' : ' marker-end="url(#ah)"');
      const mstart = e.both ? ' marker-start="url(#ahs)"' : '';
      const dash = e.dashed ? ' stroke-dasharray="5 4"' : '';
      if (a === b) { // 自己ループ（上側）
        const top = a.shape === 'circle' ? a.y - a.r : a.y - a.h / 2;
        edgeSvg += `<path d="M${r1(a.x - 10)},${r1(top + 2)} C${r1(a.x - 30)},${r1(top - 34)} ${r1(a.x + 30)},${r1(top - 34)} ${r1(a.x + 10)},${r1(top + 2)}" fill="none" stroke="${stroke}" stroke-width="1.4"${dash}${marker}/>`;
        if (e.label) labelSvg += tag(a.x, top - 30, e.label, { size: e.size || 11 });
        continue;
      }
      const curve = e.curve || 0;
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const L = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const nx = -(b.y - a.y) / L, ny = (b.x - a.x) / L; // 法線
      const cx = mx + nx * curve, cy = my + ny * curve;
      const p1 = boundary(a, (curve ? cx : b.x) - a.x, (curve ? cy : b.y) - a.y);
      const p2 = boundary(b, (curve ? cx : a.x) - b.x, (curve ? cy : a.y) - b.y);
      if (curve) edgeSvg += `<path d="M${r1(p1[0])},${r1(p1[1])} Q${r1(cx)},${r1(cy)} ${r1(p2[0])},${r1(p2[1])}" fill="none" stroke="${stroke}" stroke-width="1.4"${dash}${marker}${mstart}/>`;
      else edgeSvg += `<line x1="${r1(p1[0])}" y1="${r1(p1[1])}" x2="${r1(p2[0])}" y2="${r1(p2[1])}" stroke="${stroke}" stroke-width="1.4"${dash}${marker}${mstart}/>`;
      if (e.label != null && e.label !== '') {
        const lx = curve ? (p1[0] + 2 * cx + p2[0]) / 4 : (p1[0] + p2[0]) / 2;
        const ly = curve ? (p1[1] + 2 * cy + p2[1]) / 4 : (p1[1] + p2[1]) / 2;
        const lo = e.lo || [0, 0];
        labelSvg += tag(lx + lo[0], ly + lo[1], e.label, { size: e.size || 11, fill: e.red ? C.redS : C.text });
      }
    }
    for (const n of nodes.values()) {
      const fill = n.fill || C.white, stroke = n.stroke || C.line;
      if (n.shape === 'circle') {
        body += `<circle cx="${r1(n.x)}" cy="${r1(n.y)}" r="${r1(n.r)}" fill="${fill}" stroke="${stroke}" stroke-width="1.4"/>`;
        if (n.double) body += `<circle cx="${r1(n.x)}" cy="${r1(n.y)}" r="${r1(n.r - 4)}" fill="none" stroke="${stroke}" stroke-width="1.2"/>`;
      } else if (n.shape === 'diamond') {
        body += `<polygon points="${r1(n.x)},${r1(n.y - n.h / 2)} ${r1(n.x + n.w / 2)},${r1(n.y)} ${r1(n.x)},${r1(n.y + n.h / 2)} ${r1(n.x - n.w / 2)},${r1(n.y)}" fill="${fill}" stroke="${stroke}" stroke-width="1.4"/>`;
      } else if (n.shape !== 'plain') {
        body += rect(n.x - n.w / 2, n.y - n.h / 2, n.w, n.h, { fill, stroke, rx: n.rx == null ? 6 : n.rx, dashed: n.dashed });
      }
      body += text(n.x, n.y, n.label == null ? '' : n.label, { size: n.size, weight: n.weight, fill: n.textFill, mono: n.mono });
    }
    const extra = spec.extra || '';
    return svg(spec.w, spec.h, (spec.before || '') + edgeSvg + body + labelSvg + extra);
  }

  /* ---------------------------------------------------------------
   * table：表。cols（見出し）、rows（行）、hl（強調するセル {r,c} または行 {r}）
   * --------------------------------------------------------------- */
  function table(spec) {
    const size = spec.size || 13;
    const rowH = spec.rowH || 28;
    const pad = 14;
    const cols = spec.cols || null;
    const rows = spec.rows;
    const ncol = Math.max(cols ? cols.length : 0, ...rows.map(r => r.length));
    const colW = [];
    for (let c = 0; c < ncol; c++) {
      let w = cols && cols[c] != null ? tw(cols[c], size) : 0;
      for (const r of rows) if (r[c] != null) w = Math.max(w, ...String(r[c]).split('\n').map(l => tw(l, size)));
      colW.push((spec.colW && spec.colW[c]) || Math.ceil(w + pad * 2));
    }
    const tableW = colW.reduce((a, b) => a + b, 0);
    // タイトル・注記が表より長い場合は、図全体の幅を広げる（表は左寄せのまま）
    const W = Math.max(tableW, spec.title ? tw(spec.title, size) + 24 : 0, spec.note ? tw(spec.note, 11.5) + 24 : 0);
    const titleH = spec.title ? 26 : 0;
    const lineCount = (r) => Math.max(1, ...r.map(v => String(v == null ? '' : v).split('\n').length));
    const heights = rows.map(r => rowH + (lineCount(r) - 1) * size * 1.3);
    const H = titleH + (cols ? rowH : 0) + heights.reduce((a, b) => a + b, 0);
    const x0 = 1 + (W - tableW) / 2, y0 = 1;
    let b = '';
    if (spec.title) b += text(1 + W / 2, y0 + 12, spec.title, { size: size, weight: 700 });
    let y = y0 + titleH;
    const hl = spec.hl || [];
    const isHl = (r, c) => hl.some(h => h.r === r && (h.c == null || h.c === c));
    const hlFill = (r, c) => { const h = hl.find(h => h.r === r && (h.c == null || h.c === c)); return (h && h.fill) || C.amber; };
    if (cols) {
      let x = x0;
      cols.forEach((v, c) => { b += `<rect x="${x}" y="${y}" width="${colW[c]}" height="${rowH}" fill="${C.blue}" stroke="${C.line}" stroke-width="1"/>` + text(x + colW[c] / 2, y + rowH / 2, v, { size, weight: 700 }); x += colW[c]; });
      y += rowH;
    }
    rows.forEach((r, ri) => {
      let x = x0;
      for (let c = 0; c < ncol; c++) {
        const v = r[c] == null ? '' : r[c];
        const fill = isHl(ri, c) ? hlFill(ri, c) : (spec.firstColHead && c === 0 ? C.fill : C.white);
        b += `<rect x="${x}" y="${y}" width="${colW[c]}" height="${heights[ri]}" fill="${fill}" stroke="${C.line}" stroke-width="1"/>`;
        const align = spec.align && spec.align[c];
        if (align === 'left') b += text(x + 8, y + heights[ri] / 2, v, { size, anchor: 'start', mono: spec.mono });
        else b += text(x + colW[c] / 2, y + heights[ri] / 2, v, { size, mono: spec.mono, weight: spec.firstColHead && c === 0 ? 700 : null });
        x += colW[c];
      }
      y += heights[ri];
    });
    const note = spec.note ? text(1 + W / 2, H + 14, spec.note, { size: 11.5, fill: C.muted }) : '';
    return svg(W + 2, H + 2 + (spec.note ? 24 : 0), b + note);
  }

  /* ---------------------------------------------------------------
   * cells：配列・メモリ・スタックなどのマス目（横一列 or 縦一列）
   *   values, start（要素番号の開始、既定1）, hl（強調する位置の配列：0始まり）, label, vertical, pointers [{i, text}]
   * --------------------------------------------------------------- */
  function cells(spec) {
    const vals = spec.values;
    const cw = spec.cw || 46, ch = spec.ch || 34;
    const start = spec.start == null ? 1 : spec.start;
    const hl = new Set(spec.hl || []);
    const labelW = spec.label ? tw(spec.label, 13) + 16 : 0;
    let b = '';
    if (spec.vertical) {
      const ptrW = Math.max(0, ...(spec.pointers || []).map(p => tw(p.text, 12)));
      const W = labelW + cw + 80 + Math.max(0, ptrW - 50), H = vals.length * ch + 40;
      if (spec.label) b += text(labelW / 2, 20, spec.label, { weight: 700 });
      vals.forEach((v, i) => {
        const y = 20 + (vals.length - 1 - i) * ch; // 下が先頭（スタックの底）
        b += box(labelW + 10, y, cw + 20, ch, v, { rx: 0, fill: hl.has(i) ? C.amber : C.white });
      });
      (spec.pointers || []).forEach(p => {
        const y = 20 + (vals.length - 1 - p.i) * ch + ch / 2;
        b += line(labelW + cw + 76, y, labelW + cw + 34, y) + text(labelW + cw + 78, y, p.text, { anchor: 'start', size: 12 });
      });
      return svg(W + 60, H, b);
    }
    const top = spec.pointers && spec.pointers.length ? 34 : 8;
    const W = labelW + vals.length * cw + 12, H = top + ch + (spec.noIndex ? 10 : 30);
    if (spec.label) b += text(labelW / 2 + 2, top + ch / 2, spec.label, { weight: 700 });
    vals.forEach((v, i) => {
      const x = labelW + 6 + i * cw;
      b += box(x, top, cw, ch, v, { rx: 0, fill: hl.has(i) ? C.amber : C.white, mono: true });
      if (!spec.noIndex) b += text(x + cw / 2, top + ch + 13, `[${i + start}]`, { size: 11, fill: C.muted });
    });
    (spec.pointers || []).forEach(p => {
      const x = labelW + 6 + p.i * cw + cw / 2;
      b += text(x, 10, p.text, { size: 11.5, fill: C.blueS, weight: 700 }) + line(x, 18, x, top - 2, { stroke: C.blueS });
    });
    return svg(W, H, b);
  }

  /* ---------------------------------------------------------------
   * tree：木（{ label, children:[…], fill }。2分木で片側だけの子は null で場所を空ける）
   * --------------------------------------------------------------- */
  function tree(root, o) {
    o = o || {};
    const R = o.r || 17, dx = o.dx || 52, dy = o.dy || 62;
    let leaf = 0;
    const nodes = [], edges = [];
    let id = 0;
    // null の子は「空きの枠」として幅だけ確保する（2分木の左右を区別するため）
    const lay = (n, d) => {
      if (n == null) { const slot = { xi: leaf, empty: true }; leaf += 1; return slot; }
      const me = { id: 'n' + (id++), label: n.label, fill: n.fill, d };
      const kids = (n.children || []);
      if (!kids.length) { me.xi = leaf; leaf += 1; }
      else {
        const xs = kids.map(k => lay(k, d + 1));
        me.xi = (xs[0].xi + xs[xs.length - 1].xi) / 2;
        xs.filter(r => !r.empty).forEach(r => edges.push({ from: me.id, to: r.id, nohead: true, label: null }));
      }
      nodes.push(me);
      return me;
    };
    lay(root, 0);
    const minX = Math.min(...nodes.map(n => n.xi));
    const maxX = Math.max(...nodes.map(n => n.xi));
    const maxD = Math.max(...nodes.map(n => n.d));
    const treeW = (maxX - minX) * dx + 2 * R + 40;
    const W = Math.max(treeW, o.caption ? tw(o.caption, 11.5) + 24 : 0), H = maxD * dy + 2 * R + 30 + (o.caption ? 22 : 0);
    const off = (W - treeW) / 2;
    const gn = nodes.map(n => ({ id: n.id, x: off + 20 + R + (n.xi - minX) * dx, y: 15 + R + n.d * dy, shape: o.square ? 'rect' : 'circle', r: R, w: o.square ? 2 * R + 10 : undefined, h: o.square ? 2 * R : undefined, label: n.label, fill: n.fill || C.white, size: o.size || 13 }));
    const extra = o.caption ? text(W / 2, H - 12, o.caption, { size: 11.5, fill: C.muted }) : '';
    return graph({ w: W, h: H, nodes: gn, edges, extra });
  }

  /* ---------------------------------------------------------------
   * quadrant：2×2 のマトリクス（PPM・SWOT など）
   *   cells: [[左上, 右上], [左下, 右下]], fills 同形, xLabel, yLabel, xAxis:[低,高], yAxis:[低,高]
   * --------------------------------------------------------------- */
  function quadrant(spec) {
    const cw = spec.cw || 170, ch = spec.ch || 84, L = spec.yLabel ? 64 : 10, T = spec.title ? 30 : 10;
    const W = L + cw * 2 + 14, H = T + ch * 2 + (spec.xLabel ? 46 : 12);
    let b = spec.title ? text(W / 2, 15, spec.title, { weight: 700 }) : '';
    const fills = spec.fills || [[C.blue, C.green], [C.amber, C.red]];
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) b += box(L + c * cw, T + r * ch, cw, ch, spec.cells[r][c], { rx: 0, fill: fills[r][c], size: spec.size || 13 });
    if (spec.yLabel) {
      b += text(14, T + ch, spec.yLabel.split('').join('\n'), { size: 12, weight: 700 });
      if (spec.yAxis) { b += text(L - 14, T + 14, spec.yAxis[1], { size: 11, fill: C.muted }) + text(L - 14, T + 2 * ch - 14, spec.yAxis[0], { size: 11, fill: C.muted }); }
    }
    if (spec.xLabel) {
      b += text(L + cw, T + 2 * ch + 32, spec.xLabel, { size: 12, weight: 700 });
      if (spec.xAxis) { b += text(L + 20, T + 2 * ch + 12, spec.xAxis[0], { size: 11, fill: C.muted }) + text(L + 2 * cw - 20, T + 2 * ch + 12, spec.xAxis[1], { size: 11, fill: C.muted }); }
    }
    return svg(W, H, b);
  }

  /* ---------------------------------------------------------------
   * chart：棒グラフ＋折れ線（パレート図・管理図・EVM など）
   *   labels, bars（棒の値）, lines: [{ values, color, label, dashed, axis:'right' }], hlines: [{ y, label, color, dashed }], yMax, yMin, y2Max（右軸）
   * --------------------------------------------------------------- */
  function chart(spec) {
    const W = spec.w || 520, H = spec.h || 260;
    const hlW = Math.max(0, ...(spec.hlines || []).map(h => tw(h.label || '', 11)));
    const L = 46, R = spec.y2Max ? 46 : (hlW ? hlW + 16 : 16), T = spec.title ? 30 : 14, B = 40;
    const pw = W - L - R, ph = H - T - B;
    const n = spec.labels.length;
    const yMin = spec.yMin || 0, yMax = spec.yMax;
    const Y = (v) => T + ph - ((v - yMin) / (yMax - yMin)) * ph;
    const Y2 = (v) => T + ph - (v / spec.y2Max) * ph;
    const X = (i) => L + (i + 0.5) * (pw / n);
    let b = spec.title ? text(W / 2, 14, spec.title, { weight: 700 }) : '';
    const ticks = spec.ticks || 5;
    for (let k = 0; k <= ticks; k++) {
      const v = yMin + (yMax - yMin) * k / ticks, y = Y(v);
      b += `<line x1="${L}" y1="${r1(y)}" x2="${L + pw}" y2="${r1(y)}" stroke="${C.grid}" stroke-width="1"/>` + text(L - 6, y, String(Math.round(v * 100) / 100), { size: 10.5, anchor: 'end', fill: C.muted });
      if (spec.y2Max) b += text(L + pw + 6, y, `${Math.round(spec.y2Max * k / ticks)}${spec.y2Unit || ''}`, { size: 10.5, anchor: 'start', fill: C.muted });
    }
    b += line(L, T + ph, L + pw, T + ph, { head: false }) + line(L, T, L, T + ph, { head: false });
    if (spec.bars) {
      const bw = (pw / n) * 0.62;
      spec.bars.forEach((v, i) => { b += `<rect x="${r1(X(i) - bw / 2)}" y="${r1(Y(v))}" width="${r1(bw)}" height="${r1(T + ph - Y(v))}" fill="${(spec.barFills && spec.barFills[i]) || C.blue}" stroke="${C.blueS}" stroke-width="1"/>`; if (spec.barValues) b += text(X(i), Y(v) - 9, String(v), { size: 10.5 }); });
    }
    for (const h of spec.hlines || []) {
      const y = Y(h.y);
      b += `<line x1="${L}" y1="${r1(y)}" x2="${L + pw}" y2="${r1(y)}" stroke="${h.color || C.redS}" stroke-width="1.4"${h.dashed === false ? '' : ' stroke-dasharray="6 4"'}/>`
        + (spec.y2Max ? text(L + pw - 4, y - 9, h.label || '', { size: 11, anchor: 'end', fill: h.color || C.redS, weight: 700 })
          : text(L + pw + 6, y, h.label || '', { size: 11, anchor: 'start', fill: h.color || C.redS, weight: 700 }));
    }
    for (const ln of spec.lines || []) {
      const yy = ln.axis === 'right' ? Y2 : Y;
      const pts = ln.values.map((v, i) => v == null ? null : [X(i), yy(v)]).filter(Boolean);
      b += `<polyline points="${pts.map(p => p.map(r1).join(',')).join(' ')}" fill="none" stroke="${ln.color || C.amberS}" stroke-width="2"${ln.dashed ? ' stroke-dasharray="6 4"' : ''}/>`;
      pts.forEach((p, k) => { const out = ln.outIdx && ln.outIdx.includes(k); b += `<circle cx="${r1(p[0])}" cy="${r1(p[1])}" r="${out ? 5 : 3.2}" fill="${out ? C.redS : (ln.color || C.amberS)}"/>`; });
      if (ln.label) {
        // labelAt：ラベルを付ける点の番号（省略時は最後の点）。labelAnchor：'start' で点の右側に置く
        const p = pts[ln.labelAt != null ? Math.min(ln.labelAt, pts.length - 1) : pts.length - 1];
        b += text(p[0] + (ln.labelDx || -4), p[1] + (ln.labelDy || -12), ln.label, { size: 11, anchor: ln.labelAnchor || 'end', fill: ln.color || C.amberS, weight: 700 });
      }
    }
    spec.labels.forEach((s, i) => { b += text(X(i), T + ph + 14, s, { size: 11 }); });
    if (spec.xTitle) b += text(L + pw / 2, H - 9, spec.xTitle, { size: 11, fill: C.muted });
    if (spec.yTitle) b += text(L - 4, T - 8, spec.yTitle, { size: 10.5, fill: C.muted, anchor: 'start' });
    return svg(W, H, b);
  }

  /* ---------------------------------------------------------------
   * gantt：横棒の日程表（start は0始まり、len は長さ）
   * --------------------------------------------------------------- */
  function gantt(spec) {
    const unit = spec.unit || 28, rowH = 30;
    const LW = Math.max(...spec.tasks.map(t => tw(t.label, 13))) + 24;
    const maxT = spec.maxT;
    const W = LW + maxT * unit + 20, H = 30 + spec.tasks.length * rowH + 10;
    let b = '';
    for (let t = 0; t <= maxT; t++) {
      const x = LW + t * unit;
      b += `<line x1="${x}" y1="22" x2="${x}" y2="${H - 8}" stroke="${C.grid}" stroke-width="1"/>`;
      if (t < maxT || spec.lastTick) b += text(x + (spec.tickCenter ? unit / 2 : 0), 12, String(t + (spec.tickStart || 0)), { size: 10.5, fill: C.muted });
    }
    spec.tasks.forEach((tk, i) => {
      const y = 28 + i * rowH;
      b += text(LW - 10, y + rowH / 2 - 2, tk.label, { anchor: 'end' });
      b += rect(LW + tk.start * unit, y + 4, tk.len * unit, rowH - 12, { rx: 3, fill: tk.fill || C.blue, stroke: tk.stroke || C.blueS });
      if (tk.text) b += text(LW + tk.start * unit + tk.len * unit / 2, y + rowH / 2 - 2, tk.text, { size: 11 });
    });
    return svg(W, H, b);
  }

  /* ---------------------------------------------------------------
   * 論理回路：gate(type, x, y) は幅60・高さ40の枠に描く。入力は左端、出力は右端
   *   type: AND / OR / NOT / NAND / NOR / XOR
   * --------------------------------------------------------------- */
  function gate(type, x, y, label) {
    const s = `fill="#fff" stroke="${C.line}" stroke-width="1.6"`;
    let g = '', out = [x + 60, y + 20], ins = [[x, y + 10], [x, y + 30]];
    const bubble = (cx) => `<circle cx="${cx}" cy="${y + 20}" r="4" ${s}/>`;
    if (type === 'NOT') {
      g = `<path d="M${x + 6},${y + 4} L${x + 44},${y + 20} L${x + 6},${y + 36} Z" ${s}/>` + bubble(x + 48) + poly([[x, y + 20], [x + 6, y + 20]]) + poly([[x + 52, y + 20], [x + 60, y + 20]]);
      ins = [[x, y + 20]];
    } else {
      const neg = type === 'NAND' || type === 'NOR';
      const tip = neg ? 48 : 52;
      if (type === 'AND' || type === 'NAND') g = `<path d="M${x + 8},${y} H${x + tip - 20} A20 20 0 0 1 ${x + tip - 20},${y + 40} H${x + 8} Z" ${s}/>`;
      else g = `<path d="M${x + 8},${y} Q${x + 30},${y} ${x + tip},${y + 20} Q${x + 30},${y + 40} ${x + 8},${y + 40} Q${x + 18},${y + 20} ${x + 8},${y} Z" ${s}/>`;
      if (type === 'XOR') g += `<path d="M${x + 2},${y} Q${x + 12},${y + 20} ${x + 2},${y + 40}" fill="none" stroke="${C.line}" stroke-width="1.6"/>`;
      if (neg) g += bubble(tip + x + 4);
      const inX = type === 'AND' || type === 'NAND' ? x + 8 : x + 12;
      g += poly([[x, y + 10], [inX, y + 10]]) + poly([[x, y + 30], [inX, y + 30]]) + poly([[x + (neg ? tip + 8 : tip), y + 20], [x + 60, y + 20]]);
    }
    if (label) g += text(x + 30, y - 8, label, { size: 11, fill: C.muted });
    return { svg: g, out, ins };
  }

  /** 論理回路の図。gates: [{ type, x, y, label }]、wires: [[ [x,y], … ]]、texts: [{ x, y, s, anchor }]、dots: [[x,y]] */
  function circuit(spec) {
    let b = '';
    for (const w of spec.wires || []) b += poly(w);
    for (const d of spec.dots || []) b += `<circle cx="${d[0]}" cy="${d[1]}" r="3" fill="${C.line}"/>`;
    for (const g of spec.gates) b += gate(g.type, g.x, g.y, g.label).svg;
    for (const t of spec.texts || []) b += text(t.x, t.y, t.s, { anchor: t.anchor || 'middle', size: t.size || 13, weight: t.weight, fill: t.fill });
    return svg(spec.w, spec.h, b);
  }

  /** 複数の図を横（または縦）に並べて1枚にする。items: [svg文字列 | { svg, label }] */
  function combine(items, o) {
    o = o || {};
    const gap = o.gap == null ? 24 : o.gap;
    const parts = items.map(it => (typeof it === 'string' ? { svg: it } : it)).map(it => {
      const m = it.svg.match(/width="([\d.]+)" height="([\d.]+)"/);
      return { svg: it.svg, label: it.label, w: m ? Number(m[1]) : 200, h: m ? Number(m[2]) : 100 };
    });
    const lh = parts.some(p => p.label) ? 22 : 0;
    let x = 0, y = 0, W = 0, H = 0, b = '';
    for (const p of parts) {
      if (p.label) b += text(x + p.w / 2, y + 10, p.label, { weight: 700, size: 12.5 });
      b += p.svg.replace(/^<svg /, `<svg x="${x}" y="${y + lh}" `);
      if (o.col) { W = Math.max(W, p.w); y += p.h + lh + gap; H = y - gap; }
      else { x += p.w + gap; W = x - gap; H = Math.max(H, p.h + lh); }
    }
    return svg(Math.ceil(W), Math.ceil(H), b);
  }

  /** 自由に組み立てるための素の部品 */
  window.FIG = { C, svg, text, rect, box, line, poly, tag, graph, table, cells, tree, quadrant, chart, gantt, gate, circuit, combine, tw, esc };
})();
