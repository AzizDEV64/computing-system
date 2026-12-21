/* Ders 10: Sıralı devre örnekleri. State diagram, tasarım (JK, T) ve analiz */
(function () {
  'use strict';
  const { $, esc, B, onEnter } = window.UI;
  const K = window.KMap;
  const SUBD = '₀₁₂₃₄₅₆₇₈₉';
  const OV = t => `<tspan style="text-decoration:overline">${t}</tspan>`;
  const not = x => x ^ 1;
  const bin = (x, n) => x.toString(2).padStart(n, '0');
  const bitsOf = (x, n) => [...bin(x, n)].map(Number);

  /* "A'x + Q1" → Āx + Q₁ (HTML), SVG için sx */
  const fx = s => String(s)
    .replace(/([A-Za-z])(\d?)'/g, (_, a, d) => `<span class="ov">${a}${d ? SUBD[+d] : ''}</span>`)
    .replace(/([A-Z])(\d)/g, (_, a, d) => a + SUBD[+d])
    .replace(/\^/g, '<sup>+</sup>');
  const M = s => `<span class="m">${fx(s)}</span>`;
  const sx = s => String(s)
    .replace(/([A-Za-z])(\d?)'/g, (_, a, d) => OV(a + (d ? SUBD[+d] : '')))
    .replace(/([A-Z])(\d)/g, (_, a, d) => a + SUBD[+d]);

  /* ================= Flip-flop kuralları ================= */
  const JK = (q, j, k) => (j && k ? not(q) : j ? 1 : k ? 0 : q);
  const ACT = (j, k) => (j && k ? 'toggle' : j ? 'set' : k ? 'reset' : 'koru');
  const needJK = (q, qn) => (q ? ['X', String(not(qn))] : [String(qn), 'X']);

  /* ================= SVG çizim yardımcısı ================= */
  function Sketch() {
    const parts = [], rails = [];
    const n = k => (k !== undefined && k !== null ? `data-n="${k}"` : '');
    return {
      vline(x, y0, y1, k, reg = true) { if (reg) rails.push({ x, y0: Math.min(y0, y1), y1: Math.max(y0, y1) }); parts.push(`<path class="w" ${n(k)} d="M${x} ${y0}V${y1}"/>`); },
      reg(x, y0, y1) { rails.push({ x, y0: Math.min(y0, y1), y1: Math.max(y0, y1) }); },
      hline(y, x0, x1, k) {
        const hops = rails.filter(r => r.x > x0 + 1 && r.x < x1 - 1 && y > r.y0 && y < r.y1).map(r => r.x).sort((a, b) => a - b);
        let d = `M${x0} ${y}`;
        hops.forEach(x => { d += `H${x - 6}A6 6 0 0 1 ${x + 6} ${y}`; });
        parts.push(`<path class="w" ${n(k)} d="${d}H${x1}"/>`);
      },
      path(d, k) { parts.push(`<path class="w" ${n(k)} d="${d}"/>`); },
      dot(x, y) { parts.push(`<circle class="dot" cx="${x}" cy="${y}" r="3.6"/>`); },
      and(x, cy, h = 36) { const r = h / 2; parts.push(`<path class="g" d="M${x} ${cy - r}H${x + 18}A${r} ${r} 0 0 1 ${x + 18} ${cy + r}H${x}Z"/>`); return x + 18 + r; },
      or(x, cy, h = 40) { const r = h / 2; parts.push(`<path class="g" d="M${x} ${cy - r}Q${x + 38} ${cy - r} ${x + 60} ${cy}Q${x + 38} ${cy + r} ${x} ${cy + r}Q${x + 13} ${cy} ${x} ${cy - r}Z"/>`); return x + 60; },
      xnor(x, cy, h = 40) {
        const r = h / 2, a = x + 8;
        parts.push(`<path class="g-line" d="M${x} ${cy - r}Q${x + 13} ${cy} ${x} ${cy + r}"/><path class="g" d="M${a} ${cy - r}Q${a + 36} ${cy - r} ${a + 56} ${cy}Q${a + 36} ${cy + r} ${a} ${cy + r}Q${a + 13} ${cy} ${a} ${cy - r}Z"/><circle class="g" cx="${a + 61}" cy="${cy}" r="5"/>`);
        return a + 66;
      },
      notDown(cx, y) { parts.push(`<path class="g" d="M${cx - 9} ${y}H${cx + 9}L${cx} ${y + 18}Z"/><circle class="g" cx="${cx}" cy="${y + 22}" r="4"/>`); return y + 26; },
      rect(x, y, w, h, cls = 'g') { parts.push(`<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/>`); },
      raw(s) { parts.push(s); },
      text(x, y, t, cls = 'lbl', attrs = '') { parts.push(`<text class="${cls}" x="${x}" y="${y}" ${attrs}>${t}</text>`); },
      val(x, y, key, attrs = '') { parts.push(`<text class="val" x="${x}" y="${y}" data-v="${key}" ${attrs}></text>`); },
      html() { return parts.join(''); }
    };
  }

  /* ================= Devre tanımı → çizim + hesap =================
     spec: { inputs: ['x'], ffs: [{ q: 'A', type: 'JK'|'T', pins: { J: terim, K: terim }, clk: 'Q1' (yoksa ortak CLK) }], seg7 }
     terim: "x", "A'", "1", { and: [...] }, { or: [...] }, { xnor: [...] } */
  function compileNet(spec) {
    let gid = 0;
    const comp = t => {
      if (typeof t === 'string') return { lit: t };
      const op = Object.keys(t)[0];
      return { op, ins: t[op].map(comp), id: 'g' + gid++ };
    };
    spec.ffs.forEach(f => { f.c = {}; Object.keys(f.pins).forEach(p => { f.c[p] = comp(f.pins[p]); }); });
    return spec;
  }
  const OPS = { and: a => (a.every(Boolean) ? 1 : 0), or: a => (a.some(Boolean) ? 1 : 0), xnor: a => (a[0] === a[1] ? 1 : 0) };
  function evalNet(spec, env, st) {
    const v = { 1: 1, one: 1 };
    spec.inputs.forEach(k => { v[k] = env[k]; v[k + "'"] = not(env[k]); });
    spec.ffs.forEach(f => { v[f.q] = st[f.q]; v[f.q + "'"] = not(st[f.q]); });
    const ev = c => (c.lit ? v[c.lit] : (v[c.id] = OPS[c.op](c.ins.map(ev))));
    spec.ffs.forEach(f => Object.keys(f.c).forEach(p => { v[f.q + '.' + p] = ev(f.c[p]); }));
    return v;
  }
  const FFN = { JK: (q, v, k) => JK(q, v[k + '.J'], v[k + '.K']), T: (q, v, k) => q ^ v[k + '.T'] };
  function stepNet(spec, env, st) {
    const v = evalNet(spec, env, st), nx = Object.assign({}, st);
    spec.ffs.forEach(f => { if (!f.clk) nx[f.q] = FFN[f.type](st[f.q], v, f.q); });
    spec.ffs.forEach(f => {
      if (f.clk && !st[f.clk] && nx[f.clk]) nx[f.q] = FFN[f.type](nx[f.q], evalNet(spec, env, nx), f.q);
    });
    return nx;
  }
  const exprOf = c => (c.lit ? c.lit : c.op === 'and' ? c.ins.map(exprOf).join('') : c.op === 'xnor' ? c.ins.map(exprOf).join(' ⊙ ') : c.ins.map(exprOf).join(' + '));

  function drawNet(spec) {
    const s = Sketch(), used = new Set();
    const walk = c => { if (c.lit) used.add(c.lit); else c.ins.forEach(walk); };
    spec.ffs.forEach(f => Object.values(f.c).forEach(walk));
    const rails = [];
    spec.inputs.forEach(v => { if (used.has(v) || used.has(v + "'")) rails.push(v); if (used.has(v + "'")) rails.push(v + "'"); });
    spec.ffs.forEach(f => [f.q, f.q + "'"].forEach(k => { if (used.has(k)) rails.push(k); }));
    const RX = {}; rails.forEach((k, i) => { RX[k] = 40 + i * 24; });
    const fb = rails.filter(k => !spec.inputs.includes(k.replace("'", '')));
    const loopY = j => 16 + j * 13;
    const yIn = k => 16 + fb.length * 13 + 30 + k * 48;
    const railR = 40 + (rails.length - 1) * 24;
    const anyOr = spec.ffs.some(f => Object.values(f.c).some(c => c.op === 'or'));
    const G1 = railR + 36, G2 = G1 + 108, FX = anyOr ? G2 + 100 : G1 + 116, FW = 80;

    /* yerleşim */
    const hOf = c => (c.lit ? 40 : c.op === 'or' ? c.ins.reduce((a, d) => a + (d.lit ? 28 : Math.max(42, d.ins.length * 12 + 16)), 0) + 8 : Math.max(46, c.ins.length * 12 + 20));
    let y = yIn(spec.inputs.length - 1) + 64;
    spec.ffs.forEach(f => {
      const keys = Object.keys(f.c);
      f.pinY = {};
      if (f.clk) y += 36;
      const top = y;
      if (keys.length === 1) {
        const h = Math.max(hOf(f.c[keys[0]]), 50);
        f.pinY[keys[0]] = y + h / 2; f.qY = f.pinY[keys[0]]; f.nqY = f.qY + 46; f.clkY = f.qY + 23;
        f.top = f.qY - 26; f.bot = f.nqY + 24; y = Math.max(y + h, f.bot) + 26;
      } else {
        keys.forEach(p => { const h = Math.max(hOf(f.c[p]), 62); f.pinY[p] = y + h / 2; y += h; });
        f.qY = f.pinY[keys[0]]; f.nqY = f.pinY[keys[1]]; f.clkY = (f.qY + f.nqY) / 2;
        f.top = f.qY - 26; f.bot = f.nqY + 26; y = Math.max(y, f.bot) + 26;
      }
      f.slotTop = top;
    });
    const yB = y + 4, clkY = yB + 34, X = FX - 26;
    const byQ = {}; spec.ffs.forEach(f => { byQ[f.q] = f; });

    /* önce dikey hatları kaydet: clock, asenkron clock, geri besleme */
    const sync = spec.ffs.filter(f => !f.clk), direct = sync.length === 1 && sync.length < spec.ffs.length;
    if (direct) fb.forEach((k, j) => s.reg(RX[k], loopY(j), yB)); else s.reg(X, Math.min(...sync.map(f => f.clkY)), clkY);
    spec.ffs.filter(f => f.clk).forEach(f => {
      const src = byQ[f.clk], ym = (src.bot + f.top) / 2;
      s.reg(FX + FW + 12, src.qY, ym); s.reg(FX - 12, ym, f.clkY);
    });
    const loopX = j => FX + FW + 44 + (fb.length - 1 - j) * 14;
    const srcY = k => { const f = byQ[k.replace("'", '')]; return k.endsWith("'") ? f.nqY : f.qY; };
    fb.forEach((k, j) => s.reg(loopX(j), loopY(j), srcY(k)));

    /* girişler */
    spec.inputs.forEach((v, i) => {
      if (RX[v] === undefined) return;
      const yi = yIn(i);
      s.vline(RX[v], yi, yB, v);
      s.hline(yi, 8, RX[v], v); s.text(2, yi - 7, v);
      if (RX[v + "'"] !== undefined) {
        s.path(`M${RX[v]} ${yi}H${RX[v + "'"]}V${yi + 8}`, v); s.dot(RX[v], yi);
        const ny = s.notDown(RX[v + "'"], yi + 8); s.vline(RX[v + "'"], ny, yB, v + "'");
      }
    });
    /* geri besleme rayları */
    fb.forEach((k, j) => {
      s.path(`M${loopX(j)} ${srcY(k)}V${loopY(j)}H${RX[k]}V${yB}`, k);
    });
    rails.forEach(k => s.text(RX[k], yB + 16, sx(k), 'rail', 'text-anchor="middle"'));

    /* clock */
    if (direct) { s.hline(sync[0].clkY, 8, FX, 'clk'); s.text(2, sync[0].clkY - 7, 'CLK', 'tag'); }
    else {
      s.path(`M8 ${clkY}H${X}V${Math.min(...sync.map(f => f.clkY))}`, 'clk');
      s.text(2, clkY - 7, 'CLK', 'tag');
      sync.forEach(f => { s.hline(f.clkY, X, FX, 'clk'); if (f.clkY !== Math.min(...sync.map(g => g.clkY))) s.dot(X, f.clkY); });
    }
    spec.ffs.filter(f => f.clk).forEach(f => {
      const src = byQ[f.clk], ym = (src.bot + f.top) / 2;
      s.path(`M${FX + FW + 12} ${src.qY}V${ym}H${FX - 12}V${f.clkY}H${FX}`, f.clk); s.dot(FX + FW + 12, src.qY);
      s.text(FX - 16, ym + 4, `${sx(f.clk)}, FF ${sx(f.q)}'nin clock'u`, 'tag', 'text-anchor="end"');
    });

    /* kapılar */
    const gate = (c, x, cy) => {
      const n = c.ins.length, gap = n === 2 ? 16 : n === 3 ? 12 : 10;
      c.ins.forEach((d, k) => { const yy = cy + (k - (n - 1) / 2) * gap; s.path(`M${RX[d.lit]} ${yy}H${x + (c.op === 'xnor' ? 4 : 0)}`, d.lit); s.dot(RX[d.lit], yy); });
      const tip = c.op === 'xnor' ? s.xnor(x, cy, Math.max(36, n * 12 + 12)) : s.and(x, cy, Math.max(34, n * 12 + 12));
      s.text(tip + 5, cy - 7, sx(exprOf(c)), 'tag');
      return tip;
    };
    spec.ffs.forEach(f => Object.keys(f.c).forEach(p => {
      const c = f.c[p], cy = f.pinY[p], key = f.q + '.' + p;
      if (c.lit === '1') { s.path(`M${FX - 46} ${cy}H${FX}`, 'one'); s.text(FX - 62, cy + 5, '1'); s.text(FX - 70, cy + 20, '(+Vcc)', 'tag'); }
      else if (c.lit) { s.dot(RX[c.lit], cy); s.hline(cy, RX[c.lit], FX, c.lit); }
      else if (c.op !== 'or') { const tip = gate(c, G1, cy); s.hline(cy, tip, FX, c.id); }
      else {
        const n = c.ins.length, orH = Math.max(40, n * 12 + 14);
        let yy = cy - hOf(c) / 2 + 4;
        c.ins.forEach((d, k) => {
          const h = d.lit ? 28 : Math.max(42, d.ins.length * 12 + 16), sy = yy + h / 2, oy = cy + (k - (n - 1) / 2) * 12, jx = G2 - 14 - k * 8;
          if (d.lit) { s.path(`M${RX[d.lit]} ${sy}H${jx}V${oy}H${G2 + 8}`, d.lit); s.dot(RX[d.lit], sy); }
          else { const tip = gate(d, G1, sy); s.path(`M${tip} ${sy}H${jx}V${oy}H${G2 + 8}`, d.id); }
          yy += h;
        });
        const tipO = s.or(G2, cy, orH);
        s.hline(cy, tipO, FX, c.id);
      }
      s.val(FX - 10, cy - 7, key, 'text-anchor="end"');
    }));

    /* flip-floplar, çıkışlar, LED'ler */
    spec.ffs.forEach(f => {
      s.rect(FX, f.top, FW, f.bot - f.top);
      Object.keys(f.c).forEach(p => s.text(FX + 8, f.pinY[p] + 5, p, 'pinl'));
      s.raw(`<path class="g-line" d="M${FX} ${f.clkY - 8}L${FX + 11} ${f.clkY}L${FX} ${f.clkY + 8}"/>`);
      s.text(FX + FW - 8, f.qY + 5, sx(f.q), 'pinl', 'text-anchor="end"'); s.text(FX + FW - 8, f.nqY + 5, sx(f.q + "'"), 'pinl', 'text-anchor="end"');
      s.text(FX + FW / 2, f.top - 7, 'FF ' + sx(f.q), 'tag', 'text-anchor="middle"');
      const qOut = fb.includes(f.q) ? loopX(fb.indexOf(f.q)) : FX + FW + 34;
      s.hline(f.qY, FX + FW, Math.max(qOut, FX + FW + 34), f.q);
      if (fb.includes(f.q + "'")) s.hline(f.nqY, FX + FW, loopX(fb.indexOf(f.q + "'")), f.q + "'");
      const lx = FX + FW + 26;
      s.path(`M${lx} ${f.qY}V${f.qY - 15}`, f.q); s.dot(lx, f.qY);
      s.raw(`<circle class="lamp red" data-n="${f.q}" cx="${lx}" cy="${f.qY - 24}" r="9"/>`);
      s.val(FX + FW + 6, f.qY - 7, f.q);
    });
    const W = FX + FW + 44 + fb.length * 14 + 12;
    const cls = W > 640 ? 'wide xl' : W > 480 ? 'wide' : '';
    return `<svg viewBox="0 0 ${W} ${(direct ? yB + 24 : clkY + 14)}" class="${cls}" role="img" aria-label="${esc(spec.aria)}">${s.html()}</svg>`;
  }

  /* ================= State diagram çizimi ================= */
  function drawDiagram(d) {
    const RX = d.rx || 31, RY = 19;
    const rim = (a, toward, pad) => { const ux = toward[0] - a[0], uy = toward[1] - a[1], t = 1 / Math.hypot(ux / (RX + pad), uy / (RY + pad)); return [a[0] + ux * t, a[1] + uy * t]; };
    const head = (e, ang) => [0.45, -0.45].map(o => `${(e[0] - 10 * Math.cos(ang + o)).toFixed(1)} ${(e[1] - 10 * Math.sin(ang + o)).toFixed(1)}`);
    const f = a => a.map(v => v.toFixed(1)).join(' ');
    let edges = '', labels = '', nodes = '';
    d.edges.forEach(e => {
      const keys = (e.keys || []).join(' ');
      const p = d.nodes[e.from];
      if (e.from === e.to) {
        const ang = { top: -90, right: 0, bottom: 90, left: 180 }[e.loop] * Math.PI / 180;
        const r = Math.abs(Math.cos(ang)) > 0.5 ? RX : RY;
        const ux = Math.cos(ang), uy = Math.sin(ang), vx = -uy, vy = ux;
        const s0 = [p[0] + ux * r + vx * 11, p[1] + uy * r + vy * 11], s1 = [p[0] + ux * (r + 2) - vx * 11, p[1] + uy * (r + 2) - vy * 11];
        const c0 = [p[0] + ux * (r + 40) + vx * 30, p[1] + uy * (r + 40) + vy * 30], c1 = [p[0] + ux * (r + 40) - vx * 30, p[1] + uy * (r + 40) - vy * 30];
        const angE = Math.atan2(s1[1] - c1[1], s1[0] - c1[0]), h = head(s1, angE);
        edges += `<path class="sd-edge" data-e="${keys}" d="M${f(s0)}C${f(c0)} ${f(c1)} ${f(s1)}M${h[0]}L${f(s1)}L${h[1]}"/>`;
        if (e.label) labels += `<text class="sd-lab" x="${(p[0] + ux * (r + 42)).toFixed(1)}" y="${(p[1] + uy * (r + 42) + 5 + (uy < -0.5 ? -4 : uy > 0.5 ? 6 : 0)).toFixed(1)}" text-anchor="${ux > 0.5 ? 'start' : ux < -0.5 ? 'end' : 'middle'}">${e.label}</text>`;
        return;
      }
      const q = d.nodes[e.to], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy), bend = e.bend || 0;
      const nx = -dy / L, ny = dx / L;
      const c = [(p[0] + q[0]) / 2 + nx * bend, (p[1] + q[1]) / 2 + ny * bend];
      const s0 = rim(p, c, 1), e0 = rim(q, c, 3), ang = Math.atan2(e0[1] - c[1], e0[0] - c[0]), h = head(e0, ang);
      edges += `<path class="sd-edge" data-e="${keys}" d="M${f(s0)}Q${f(c)} ${f(e0)}M${h[0]}L${f(e0)}L${h[1]}"/>`;
      if (e.label) {
        const mid = [(s0[0] + 2 * c[0] + e0[0]) / 4, (s0[1] + 2 * c[1] + e0[1]) / 4], side = bend >= 0 ? 1 : -1, off = e.off || 13;
        labels += `<text class="sd-lab" x="${(mid[0] + nx * off * side).toFixed(1)}" y="${(mid[1] + ny * off * side + 5).toFixed(1)}" text-anchor="middle">${e.label}</text>`;
      }
    });
    Object.entries(d.nodes).forEach(([k, [x, y]]) => {
      nodes += `<g class="sd-node" data-s="${k}"><ellipse cx="${x}" cy="${y}" rx="${RX}" ry="${RY}"/><text x="${x}" y="${y + 6}" text-anchor="middle">${(d.names || {})[k] || k}</text></g>`;
    });
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    const grow = (a, b, c, e) => { x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, c); y1 = Math.max(y1, e); };
    Object.values(d.nodes).forEach(([x, y]) => grow(x - RX, y - RY, x + RX, y + RY));
    d.edges.filter(e => e.from === e.to).forEach(e => {
      const [x, y] = d.nodes[e.from], L = (e.label || '').length * 10 + 6;
      if (e.loop === 'top') grow(x - 30, y - RY - 66, x + 30, y);
      if (e.loop === 'bottom') grow(x - 30, y, x + 30, y + RY + 70);
      if (e.loop === 'left') grow(x - RX - 46 - L, y - 30, x, y + 30);
      if (e.loop === 'right') grow(x, y - 30, x + RX + 46 + L, y + 30);
    });
    const vb = `${x0 - 10} ${y0 - 6} ${x1 - x0 + 20} ${y1 - y0 + 12}`;
    return `<svg viewBox="${vb}" class="sd" role="img" aria-label="${esc(d.aria)}">${edges}${nodes}${labels}</svg>`;
  }

  /* ================= Clock'lu etkileşimli kutu ================= */
  function bindSeq(root, o) {
    const env = {}; (o.inputs || []).forEach(v => { env[v] = 0; });
    let st = Object.assign({}, o.init), timer = null;
    const pins = root.querySelector('.pins'), ctl = root.querySelector('.seq-ctl');
    const buttons = (o.inputs || []).map(v => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'pin';
      b.addEventListener('click', () => { env[v] ^= 1; render({ kind: 'input', pin: v }); });
      pins.appendChild(b);
      return [v, b];
    });
    const mk = (cls, text, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text; b.addEventListener('click', fn); ctl.appendChild(b); return b; };
    const tick = () => { const prev = st; st = Object.assign({}, st, o.next(env, st)); render({ kind: 'clock', prev }); };
    mk('btn', 'Clock ver', tick);
    if (o.auto) {
      const stop = () => { clearInterval(timer); timer = null; auto.textContent = 'Otomatik çalıştır'; auto.setAttribute('aria-pressed', 'false'); };
      const auto = mk('btn ghost', 'Otomatik çalıştır', () => { if (timer) { stop(); return; } timer = setInterval(tick, o.auto); auto.textContent = 'Durdur'; auto.setAttribute('aria-pressed', 'true'); });
      auto.setAttribute('aria-pressed', 'false');
    }
    if (o.starts) {
      const lab = document.createElement('label'); lab.className = 'seq-start';
      lab.innerHTML = `<span>Başlangıç</span><select>${o.starts.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('')}</select>`;
      lab.querySelector('select').addEventListener('change', e => { st = o.setState(e.target.value); render({ kind: 'start' }); });
      ctl.appendChild(lab);
    }
    function render(ev) {
      const vals = Object.assign({}, env, st, o.wires ? o.wires(env, st) : {});
      buttons.forEach(([v, b]) => {
        b.setAttribute('aria-pressed', env[v] ? 'true' : 'false');
        b.innerHTML = `<span class="pin-name">${v}</span><span class="pin-val">${env[v]}</span>`;
        b.setAttribute('aria-label', `${v} girişi: ${env[v]}. Değiştirmek için bas.`);
      });
      root.querySelectorAll('[data-n]').forEach(el => el.classList.toggle('hi', vals[el.dataset.n] === 1));
      root.querySelectorAll('[data-v]').forEach(el => { el.textContent = vals[el.dataset.v]; });
      const key = o.key(st), ek = `${key}-${(o.inputs || []).map(v => env[v]).join('')}`;
      root.querySelectorAll('.sd-node').forEach(n => n.classList.toggle('on', n.dataset.s === key));
      root.querySelectorAll('.sd-edge').forEach(n => n.classList.toggle('on', n.dataset.e.split(' ').includes(ek)));
      const note = root.querySelector('.seq-note');
      if (note && o.note) note.innerHTML = o.note(env, st, ev);
      if (o.onRender) o.onRender(env, st, ev);
    }
    render({ kind: 'init' });
  }
  const shell = (title, body, pins, legend = true) => `<div class="circuit-head"><h4>${title}</h4>${pins ? '<div class="pins" aria-label="Girişler"></div>' : ''}</div>${body}<div class="circuit-foot"><div class="seq-ctl"></div><p class="seq-note" aria-live="polite"></p>${legend ? '<p class="wire-legend"><b>Bakır</b> kablo = 1, gri kablo = 0.</p>' : '<p class="wire-legend" hidden></p>'}</div>`;

  /* ================= Örnekler ================= */
  const EX = {
    /* Sayfa 1: girişli state diagram (devre yok, sadece oklar) */
    p1: {
      diagram: {
        vb: '0 0 480 270', aria: 'Beş durumlu state diagram: A, B, C, D, E. Okların üstünde giriş değeri yazıyor.',
        nodes: { A: [240, 40], B: [390, 115], C: [330, 220], D: [140, 220], E: [90, 115] },
        edges: [
          { from: 'A', to: 'B', label: '1', bend: 18, keys: ['A-1'] }, { from: 'A', to: 'E', label: '0', bend: -18, keys: ['A-0'] },
          { from: 'B', to: 'B', loop: 'right', label: '0', keys: ['B-0'] }, { from: 'B', to: 'C', label: '1', bend: 14, keys: ['B-1'] },
          { from: 'C', to: 'B', label: '0', bend: 14, keys: ['C-0'] }, { from: 'C', to: 'C', loop: 'bottom', label: '1', keys: ['C-1'] },
          { from: 'D', to: 'A', label: '1', bend: 12, keys: ['D-1'] }, { from: 'D', to: 'C', label: '0', bend: -6, keys: ['D-0'] },
          { from: 'E', to: 'E', loop: 'left', label: '0', keys: ['E-0'] }, { from: 'E', to: 'D', label: '1', bend: -12, keys: ['E-1'] }
        ]
      },
      next: { A: ['E', 'B'], B: ['B', 'C'], C: ['B', 'C'], D: ['C', 'A'], E: ['E', 'D'] }
    },
    e1: {
      net: { inputs: ['x'], aria: 'İki JK flip-flop. J_A = x, K_A = x değil, J_B = A + x, K_B = A değil çarpı x değil.', ffs: [
        { q: 'A', type: 'JK', pins: { J: 'x', K: "x'" } },
        { q: 'B', type: 'JK', pins: { J: { or: ['A', 'x'] }, K: { and: ["A'", "x'"] } } }] },
      diagram: {
        vb: '0 0 460 260', aria: 'Dört durumlu state diagram: 00, 01, 10, 11 ve giriş x.',
        nodes: { 11: [230, 45], '00': [90, 130], 10: [370, 130], '01': [230, 215] },
        edges: [
          { from: '00', to: '00', loop: 'left', label: '0', keys: ['00-0'] }, { from: '00', to: '11', label: '1', bend: 14, keys: ['00-1'] },
          { from: '11', to: '11', loop: 'top', label: '1', keys: ['11-1'] }, { from: '11', to: '01', label: '0', bend: 14, keys: ['11-0'] },
          { from: '01', to: '11', label: '1', bend: 14, keys: ['01-1'] }, { from: '01', to: '00', label: '0', bend: 14, keys: ['01-0'] },
          { from: '10', to: '11', label: '1', bend: -14, keys: ['10-1'] }, { from: '10', to: '01', label: '0', bend: 14, keys: ['10-0'] }
        ]
      }
    },
    e2: {
      net: { inputs: [], aria: 'Dört T flip-flop. T_A = AD + BCD, T_B = CD, T_C = A değil D, T_D = 1.', ffs: [
        { q: 'A', type: 'T', pins: { T: { or: [{ and: ['A', 'D'] }, { and: ['B', 'C', 'D'] }] } } },
        { q: 'B', type: 'T', pins: { T: { and: ['C', 'D'] } } },
        { q: 'C', type: 'T', pins: { T: { and: ["A'", 'D'] } } },
        { q: 'D', type: 'T', pins: { T: '1' } }] }
    },
    e3: {
      net: { inputs: ['x'], aria: 'Tek JK flip-flop. J = Q ve x, K = Q değil veya x değil.', ffs: [
        { q: 'Q', type: 'JK', pins: { J: { and: ['Q', 'x'] }, K: { or: ["Q'", "x'"] } } }] },
      diagram: {
        vb: '0 0 260 250', aria: 'İki durum: 0 ve 1.',
        nodes: { 0: [130, 70], 1: [130, 185] },
        edges: [
          { from: '0', to: '0', loop: 'top', label: '0,1', keys: ['0-0', '0-1'] }, { from: '1', to: '0', label: '0', bend: 0, keys: ['1-0'] },
          { from: '1', to: '1', loop: 'bottom', label: '1', keys: ['1-1'] }
        ]
      }
    },
    e4: {
      net: { inputs: ['x'], aria: 'İki T flip-flop. T1 = x + Q1 Q2, T2 = x değil çarpı Q1.', ffs: [
        { q: 'Q1', type: 'T', pins: { T: { or: ['x', { and: ['Q1', 'Q2'] }] } } },
        { q: 'Q2', type: 'T', pins: { T: { and: ["x'", 'Q1'] } } }] },
      diagram: {
        vb: '0 0 470 265', aria: 'Dört durum: 00, 10, 11, 01 ve giriş x.',
        nodes: { '00': [235, 55], 10: [90, 140], 11: [235, 220], '01': [380, 140] },
        edges: [
          { from: '00', to: '00', loop: 'top', label: '0', keys: ['00-0'] }, { from: '00', to: '10', label: '1', bend: -14, keys: ['00-1'] },
          { from: '10', to: '00', label: '1', bend: -14, keys: ['10-1'] }, { from: '10', to: '11', label: '0', bend: -12, keys: ['10-0'] },
          { from: '11', to: '00', label: '0', bend: 0, off: 14, keys: ['11-0'] }, { from: '11', to: '01', label: '1', bend: -14, keys: ['11-1'] },
          { from: '01', to: '11', label: '1', bend: -14, keys: ['01-1'] }, { from: '01', to: '01', loop: 'right', label: '0', keys: ['01-0'] }
        ]
      }
    },
    e5: {
      net: { inputs: ['x'], aria: 'İki JK flip-flop. Birincinin J girişine x, K girişine x değil bağlı. İkincinin clock girişine Q1 bağlı, J girişine x, K girişine Q2 değil.', ffs: [
        { q: 'Q1', type: 'JK', pins: { J: 'x', K: "x'" } },
        { q: 'Q2', type: 'JK', pins: { J: 'x', K: "Q2'" }, clk: 'Q1' }] },
      diagram: {
        vb: '0 0 470 250', aria: 'Dört durum: 00, 11, 01, 10 ve giriş x.',
        nodes: { '00': [110, 60], 11: [330, 60], '01': [330, 190], 10: [110, 190] },
        edges: [
          { from: '00', to: '00', loop: 'left', label: '0', keys: ['00-0'] }, { from: '00', to: '11', label: '1', bend: 12, keys: ['00-1'] },
          { from: '11', to: '11', loop: 'right', label: '1', keys: ['11-1'] }, { from: '11', to: '01', label: '0', bend: 14, keys: ['11-0'] },
          { from: '01', to: '11', label: '1', bend: 14, keys: ['01-1'] }, { from: '01', to: '01', loop: 'right', label: '0', keys: ['01-0'] },
          { from: '10', to: '00', label: '0', bend: 0, keys: ['10-0'] }, { from: '10', to: '10', loop: 'left', label: '1', keys: ['10-1'] }
        ]
      }
    },
    e6: {
      net: { inputs: ['x', 'y'], aria: 'İki JK flip-flop, girişler x ve y. J_A = B değil x değil + yB, K_A = y + Bx, J_B = y XNOR A, K_B = y + A x değil.', ffs: [
        { q: 'A', type: 'JK', pins: { J: { or: [{ and: ["B'", "x'"] }, { and: ['y', 'B'] }] }, K: { or: ['y', { and: ['B', 'x'] }] } } },
        { q: 'B', type: 'JK', pins: { J: { xnor: ['y', 'A'] }, K: { or: ['y', { and: ['A', "x'"] }] } } }] },
      diagram: {
        vb: '0 0 480 270', aria: 'Dört durum: S1, S2, S3, S4. Okların üstünde x/y yazıyor.',
        names: { '00': 'S1', '01': 'S2', 10: 'S3', 11: 'S4' },
        nodes: { '00': [240, 60], 11: [90, 140], '01': [390, 140], 10: [240, 222] },
        edges: [
          { from: '00', to: '00', loop: 'top', label: '1/1', keys: ['00-11'] }, { from: '00', to: '01', label: '1/0', bend: 14, keys: ['00-10'] },
          { from: '00', to: '11', label: '0/0', bend: 14, keys: ['00-00'] }, { from: '11', to: '00', label: '1/1', bend: 14, keys: ['11-11'] },
          { from: '11', to: '01', label: '1/0', bend: 0, off: 16, keys: ['11-10'] }, { from: '11', to: '10', label: '0/0', bend: -14, keys: ['11-00'] },
          { from: '01', to: '01', loop: 'right', label: '0/0', keys: ['01-00'] }, { from: '01', to: '10', label: '0/1', bend: 14, keys: ['01-01'] },
          { from: '10', to: '01', label: '1/1', bend: 14, keys: ['10-11'] }, { from: '10', to: '10', loop: 'bottom', label: '1/0', keys: ['10-10'] }
        ]
      }
    }
  };
  Object.values(EX).forEach(e => { if (e.net) compileNet(e.net); });
  const run = (e, env, st) => stepNet(e.net, env, st);
  const stKey = (e, st) => e.net.ffs.map(f => st[f.q]).join('');
  const toSt = (e, key) => { const o = {}; e.net.ffs.forEach((f, i) => { o[f.q] = +key[i]; }); return o; };

  /* ================= Sayfa 1 diyagramı ================= */
  function initP1() {
    const root = $('c-p1'); if (!root) return;
    root.innerHTML = shell('Diyagramı gez: x\'i ayarla, clock ver', `<div class="circuit-svg">${drawDiagram(EX.p1.diagram)}</div>`, true, false);
    bindSeq(root, {
      inputs: ['x'], init: { s: 'A' }, key: st => st.s,
      starts: 'ABCDE'.split('').map(k => [k, k]), setState: k => ({ s: k }),
      next: (env, st) => ({ s: EX.p1.next[st.s][env.x] }),
      note: (env, st, ev) => (ev.kind === 'clock' ? `Clock geldi: <b>${ev.prev.s} → ${st.s}</b>. ` : '') + `Şu an <b>${st.s}</b>, x = ${env.x}. Kalın ok, sıradaki clock'ta izlenecek ok: <b>${st.s} → ${EX.p1.next[st.s][env.x]}</b>.`
    });
  }

  /* ================= Devre + diyagram kutuları ================= */
  const SEGP = { a: 'M22 14L28 8H92L98 14L92 20H28Z', g: 'M22 100L28 94H92L98 100L92 106H28Z', d: 'M22 186L28 180H92L98 186L92 192H28Z', f: 'M16 18L22 24V90L16 96L10 90V24Z', b: 'M104 18L110 24V90L104 96L98 90V24Z', e: 'M16 104L22 110V176L16 182L10 176V110Z', c: 'M104 104L110 110V176L104 182L98 176V110Z' };
  const SEGN = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
  const seg7SVG = () => `<svg viewBox="0 0 330 130" class="seg-chain" role="img" aria-label="Sayıcının ABCD çıkışı dönüştürücüye, oradan 7 segment göstergeye gidiyor">
    <rect class="g" x="2" y="35" width="92" height="60" rx="4"/><text class="tag" x="48" y="61" text-anchor="middle">Sayıcı</text><text class="val" x="48" y="80" text-anchor="middle" data-v="abcd"></text>
    <path class="w hi" d="M94 65H124"/><path class="g-line" d="M116 59L124 65L116 71"/>
    <rect class="g" x="126" y="25" width="96" height="80" rx="4"/><text class="tag" x="174" y="56" text-anchor="middle">Binary →</text><text class="tag" x="174" y="74" text-anchor="middle">7-segment</text><text class="tag" x="174" y="92" text-anchor="middle">(5. ders)</text>
    <path class="w hi" d="M222 65H246"/><path class="g-line" d="M238 59L246 65L238 71"/>
    <g transform="translate(256 8) scale(.58)">${Object.entries(SEGP).map(([k, d]) => `<path class="sg" data-g="${k}" d="${d}"/>`).join('')}</g></svg>`;

  function simBox(id, ex, o) {
    const root = $(id); if (!root) return;
    const e = EX[ex], parts = [];
    if (o.circuit) parts.push(`<div class="circuit-svg">${drawNet(e.net)}</div>`);
    if (o.seg) parts.push(`<div class="circuit-svg seg-wrap">${seg7SVG()}</div>`);
    if (o.diagram) parts.push(`<div class="circuit-svg sd-wrap">${drawDiagram(e.diagram)}${o.legend ? `<p class="hint">${o.legend}</p>` : ''}</div>`);
    root.innerHTML = shell(o.title, parts.join(''), e.net.inputs.length > 0, !!o.circuit);
    const names = e.net.ffs.map(f => f.q), n = names.length;
    bindSeq(root, {
      inputs: e.net.inputs, init: toSt(e, o.start || '0'.repeat(n)), auto: o.auto,
      key: st => stKey(e, st), setState: k => toSt(e, k),
      starts: Array.from({ length: 1 << n }, (_, i) => bin(i, n)).filter(k => !o.only || o.only.includes(k)).map(k => [k, o.startLabel ? o.startLabel(k) : k]),
      wires: (env, st) => Object.assign(evalNet(e.net, env, st), { abcd: stKey(e, st) }),
      next: (env, st) => run(e, env, st),
      note: o.note,
      onRender: (env, st) => {
        if (!o.seg) return;
        const v = parseInt(stKey(e, st), 2);
        root.querySelectorAll('.sg').forEach(g => g.classList.toggle('hi', v < 10 && SEGN[v].includes(g.dataset.g)));
      }
    });
  }
  const fmtSt = (e, st) => `${e.net.ffs.map(f => fx(f.q)).join('')} = <b>${stKey(e, st)}</b>`;
  const clockMsg = (e, ev, st) => (ev.kind === 'clock' ? `Clock geldi: <b>${stKey(e, ev.prev)} → ${stKey(e, st)}</b>. ` : '');

  function initBoxes() {
    simBox('c-e1d', 'e1', { title: 'State diagram: x\'i ayarla, clock ver', diagram: true,
      note: (env, st, ev) => { const e = EX.e1; return clockMsg(e, ev, st) + `Şu an ${fmtSt(e, st)}, x = ${env.x}. Sıradaki: <b>${stKey(e, run(e, env, st))}</b>.` } });
    simBox('c-e1c', 'e1', { title: 'Devrenin tamamı', circuit: true, diagram: true,
      note: (env, st, ev) => {
        const e = EX.e1, v = evalNet(e.net, env, st);
        return clockMsg(e, ev, st) + `${fmtSt(e, st)}, x = ${env.x}. J<sub>A</sub>K<sub>A</sub> = ${v['A.J']}${v['A.K']} (${ACT(v['A.J'], v['A.K'])}), J<sub>B</sub>K<sub>B</sub> = ${v['B.J']}${v['B.K']} (${ACT(v['B.J'], v['B.K'])}). Sıradaki: <b>${stKey(e, run(e, env, st))}</b>.`;
      } });
    simBox('c-e2c', 'e2', { title: 'Sayıcı, dönüştürücü ve gösterge', circuit: true, seg: true, auto: 700,
      startLabel: k => `${k} (${parseInt(k, 2)})${parseInt(k, 2) > 9 ? ', kullanılmayan' : ''}`,
      note: (env, st, ev) => {
        const e = EX.e2, v = evalNet(e.net, env, st), s = parseInt(stKey(e, st), 2), nx = parseInt(stKey(e, run(e, env, st)), 2);
        return clockMsg(e, ev, st) + `Şu an ABCD = <b>${stKey(e, st)}</b> (${s}). T<sub>A</sub>T<sub>B</sub>T<sub>C</sub>T<sub>D</sub> = <b>${['A', 'B', 'C', 'D'].map(k => v[k + '.T']).join('')}</b>: 1 olan bitler ters dönecek. Sıradaki: <b>${bin(nx, 4)}</b> (${nx}).` +
          (s > 9 ? ' Bu durum döngüde yok, ama devre birkaç clock içinde döngüye giriyor.' : '');
      } });
    simBox('c-e3', 'e3', { title: 'Devre ve bulduğumuz diyagram', circuit: true, diagram: true, start: '1',
      note: (env, st, ev) => {
        const e = EX.e3, v = evalNet(e.net, env, st);
        return clockMsg(e, ev, st) + `Q = ${st.Q}, x = ${env.x} → J = Q·x = ${v['Q.J']}, K = ${fx("Q' + x'")} = ${v['Q.K']} → ${ACT(v['Q.J'], v['Q.K'])}. Sıradaki Q = <b>${run(e, env, st).Q}</b>.`;
      } });
    simBox('c-e4', 'e4', { title: 'Devre ve bulduğumuz diyagram', circuit: true, diagram: true,
      note: (env, st, ev) => {
        const e = EX.e4, v = evalNet(e.net, env, st);
        return clockMsg(e, ev, st) + `${fmtSt(e, st)}, x = ${env.x}. ${M('T1 = x + Q1Q2')} = ${v['Q1.T']}, ${M("T2 = x'Q1")} = ${v['Q2.T']}. Sıradaki: <b>${stKey(e, run(e, env, st))}</b>.`;
      } });
    simBox('c-e5', 'e5', { title: 'Devre ve bulduğumuz diyagram', circuit: true, diagram: true,
      note: (env, st, ev) => {
        const e = EX.e5, nx = run(e, env, st);
        const rise = !st.Q1 && nx.Q1;
        return clockMsg(e, ev, st) + `${fmtSt(e, st)}, x = ${env.x}. Clock gelince Q₁ = x = ${nx.Q1} olacak. ` +
          (rise ? `Q₁ 0'dan 1'e çıkacak → <b>FF Q₂'ye de kenar gelecek</b>, Q₂ = ${nx.Q2}.` : `Q₁ 0'dan 1'e çıkmıyor → FF Q₂'ye kenar gelmeyecek, Q₂ = ${st.Q2} kalacak.`) + ` Sıradaki: <b>${stKey(e, nx)}</b>.`;
      } });
    simBox('c-e6d', 'e6', { title: 'State diagram: x ve y\'yi ayarla, clock ver', diagram: true, legend: 'S1 = 00, S2 = 01, S3 = 10, S4 = 11 (AB)',
      note: (env, st, ev) => { const e = EX.e6, k = stKey(e, st), S = { '00': 'S1', '01': 'S2', 10: 'S3', 11: 'S4' }, has = e.diagram.edges.find(d => d.keys.includes(`${k}-${env.x}${env.y}`));
        return (ev.kind === 'clock' ? `Clock geldi: <b>${S[stKey(e, ev.prev)]} → ${S[k]}</b>. ` : '') + `Şu an <b>${S[k]}</b>, x/y = ${env.x}/${env.y}. ` + (has ? `Kalın ok ${S[has.to]}'e gidiyor.` : `${S[k]}'den ${env.x}/${env.y} etiketli ok yok: tabloda bu satır X olacak.`); } });
    simBox('c-e6', 'e6', { title: 'Devre ve state diagram', circuit: true, diagram: true, legend: 'S1 = 00, S2 = 01, S3 = 10, S4 = 11 (AB)',
      note: (env, st, ev) => {
        const e = EX.e6, k = stKey(e, st), S = { '00': 'S1', '01': 'S2', 10: 'S3', 11: 'S4' }, nx = stKey(e, run(e, env, st));
        const has = e.diagram.edges.some(d => d.keys.includes(`${k}-${env.x}${env.y}`));
        return clockMsg(e, ev, st) + `Şu an <b>${S[k]}</b> (AB = ${k}), x/y = ${env.x}/${env.y}. ` +
          (has ? `Diyagramda bu ok var. Sıradaki: <b>${S[nx]}</b>.` : `Diyagramda ${S[k]}'den ${env.x}/${env.y} ile çıkan ok <b>yok</b> (tabloda X). Devre ${S[nx]}'e gider, ama bu, X'leri haritada nasıl kullandığımıza bağlı.`);
      } });
  }

  /* ================= Tablo adımlayıcı ================= */
  function stepper(id, { group, head, rows, explain, start = 0, outAt }) {
    const root = $(id); if (!root) return;
    let cur = start;
    root.innerHTML = `<div class="controls"><button class="btn ghost" type="button">Önceki satır</button><button class="btn" type="button">Sonraki satır</button></div><div class="wout" aria-live="polite"></div>
      <div class="table-wrap"><table class="tt pick"><thead>${group || ''}<tr>${head.map((h, i) => `<th class="${outAt.includes(i) ? 'out' : ''}">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr tabindex="0">${r.map((c, i) => `<td class="${outAt.includes(i) ? 'out' : ''}${String(c) === 'X' ? ' dc' : ''}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    const [prev, next] = root.querySelectorAll('button'), trs = [...root.querySelectorAll('tbody tr')], out = root.querySelector('.wout');
    const show = i => { cur = (i + rows.length) % rows.length; trs.forEach((t, k) => t.classList.toggle('hit', k === cur)); out.innerHTML = explain(cur); };
    prev.addEventListener('click', () => show(cur - 1)); next.addEventListener('click', () => show(cur + 1));
    trs.forEach((t, i) => { t.addEventListener('click', () => show(i)); t.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); show(i); } }); });
    show(start);
  }
  const sub = (a, b) => `${a}<sub>${b}</sub>`;
  const plus = a => `${a}<sup>+</sup>`;

  /* JK tasarım tablosu (Örnek 1 ve 6) */
  function jkRows(order, names, nextOf) {
    const rows = [], info = [], n = order.length;
    for (let m = 0; m < 1 << n; m++) {
      const b = bitsOf(m, n), vals = {};
      order.forEach((k, i) => { vals[k] = b[i]; });
      const q = names.map(k => vals[k]), t = nextOf(vals);
      if (t === null) { rows.push([...b, ...names.map(() => 'X'), ...names.flatMap(() => ['X', 'X'])]); info.push(null); continue; }
      const jk = q.map((v, i) => needJK(v, t[i]));
      rows.push([...b, ...t, ...jk.flat()]);
      info.push({ q, t, jk, vals });
    }
    return { rows, info };
  }
  function initSteppers() {
    /* Örnek 1: A B x */
    const e1 = jkRows(['A', 'B', 'x'], ['A', 'B'], v => bitsOf(parseInt(stKey(EX.e1, run(EX.e1, { x: v.x }, { A: v.A, B: v.B })), 2), 2));
    stepper('st-e1', {
      group: '<tr class="grp"><th colspan="2">Şu anki durum</th><th>Giriş</th><th colspan="2">Sonraki</th><th colspan="4">Flip-flop girişleri</th></tr>',
      head: ['A', 'B', 'x', plus('A'), plus('B'), sub('J', 'A'), sub('K', 'A'), sub('J', 'B'), sub('K', 'B')], outAt: [2, 3, 5], rows: e1.rows,
      explain: i => { const r = e1.info[i]; return `<p>Şu an <b>AB = ${r.q.join('')}</b>, x = ${r.vals.x}. Diyagramda ${r.q.join('')}'den ${r.vals.x} ile çıkan ok <b>${r.t.join('')}</b>'e gidiyor.</p><ul><li>A: ${r.q[0]} → ${r.t[0]}, JK transition table'dan <b>${sub('J', 'A')} = ${r.jk[0][0]}, ${sub('K', 'A')} = ${r.jk[0][1]}</b></li><li>B: ${r.q[1]} → ${r.t[1]}, JK transition table'dan <b>${sub('J', 'B')} = ${r.jk[1][0]}, ${sub('K', 'B')} = ${r.jk[1][1]}</b></li></ul>`; }
    });
    /* Örnek 6: y A B x */
    const S6 = {}; EX.e6.diagram.edges.forEach(d => d.keys.forEach(k => { S6[k] = d.to; }));
    const e6 = jkRows(['y', 'A', 'B', 'x'], ['A', 'B'], v => { const t = S6[`${v.A}${v.B}-${v.x}${v.y}`]; return t === undefined ? null : bitsOf(parseInt(t, 2), 2); });
    const SN = { '00': 'S1', '01': 'S2', 10: 'S3', 11: 'S4' };
    stepper('st-e6', {
      group: '<tr class="grp"><th></th><th colspan="2">Durum</th><th>Giriş</th><th colspan="2">Sonraki</th><th colspan="4">Flip-flop girişleri</th></tr>',
      head: ['y', 'A', 'B', 'x', plus('A'), plus('B'), sub('J', 'A'), sub('K', 'A'), sub('J', 'B'), sub('K', 'B')], outAt: [1, 3, 4, 6], rows: e6.rows,
      explain: i => {
        const b = bitsOf(i, 4), st = `${b[1]}${b[2]}`, r = e6.info[i];
        if (!r) return `<p>Durum <b>${SN[st]}</b> (AB = ${st}), x/y = ${b[3]}/${b[0]}. Diyagramda ${SN[st]}'den <b>${b[3]}/${b[0]}</b> etiketli ok <b>yok</b>. Bu satır tamamen <b>X</b>.</p>`;
        return `<p>Durum <b>${SN[st]}</b> (AB = ${st}), x/y = ${b[3]}/${b[0]}. Diyagramda ${b[3]}/${b[0]} etiketli ok <b>${SN[r.t.join('')]}</b>'e gidiyor → ${plus('A')}${plus('B')} = <b>${r.t.join('')}</b>.</p><ul><li>A: ${r.q[0]} → ${r.t[0]} → <b>${sub('J', 'A')} = ${r.jk[0][0]}, ${sub('K', 'A')} = ${r.jk[0][1]}</b></li><li>B: ${r.q[1]} → ${r.t[1]} → <b>${sub('J', 'B')} = ${r.jk[1][0]}, ${sub('K', 'B')} = ${r.jk[1][1]}</b></li></ul>`;
      }
    });
    /* Örnek 2: ABCD, T */
    const r2 = [], i2 = [];
    for (let s = 0; s < 16; s++) {
      const q = bitsOf(s, 4);
      if (s > 9) { r2.push([...q, 'X', 'X', 'X', 'X', 'X', 'X', 'X', 'X']); i2.push(`<p><b>${q.join('')} = ${s}</b>. Sayıcı 9'dan sonra 0'a döndüğü için bu durum hiç gelmez. Satırın tamamı <b>X</b>.</p>`); continue; }
      const nx = s === 9 ? 0 : s + 1, t = bitsOf(nx, 4), T = q.map((v, k) => v ^ t[k]);
      r2.push([...q, ...t, ...T]);
      i2.push(`<p>Şu an <b>${q.join('')} = ${s}</b>, sonraki <b>${t.join('')} = ${nx}</b>${s === 9 ? " (9'dan sonra başa dön)" : ''}.</p><p>T = 1 olan bitler değişen bitler: ${['A', 'B', 'C', 'D'].map((k, j) => `${k}: ${q[j]} → ${t[j]} → <b>${sub('T', k)} = ${T[j]}</b>`).join(', ')}.</p>`);
    }
    stepper('st-e2', {
      group: '<tr class="grp"><th colspan="4">Şu anki durum</th><th colspan="4">Sonraki durum</th><th colspan="4">Flip-flop girişleri</th></tr>',
      head: ['A', 'B', 'C', 'D', plus('A'), plus('B'), plus('C'), plus('D'), sub('T', 'A'), sub('T', 'B'), sub('T', 'C'), sub('T', 'D')], outAt: [4, 8], rows: r2, explain: i => i2[i]
    });
    /* Örnek 4: analiz, T */
    const r4 = [], i4 = [];
    for (let m = 0; m < 8; m++) {
      const [q1, q2, x] = bitsOf(m, 3), v = evalNet(EX.e4.net, { x }, { Q1: q1, Q2: q2 }), t1 = v['Q1.T'], t2 = v['Q2.T'];
      r4.push([q1, q2, x, t1, t2, q1 ^ t1, q2 ^ t2]);
      i4.push(`<p>Q₁ = ${q1}, Q₂ = ${q2}, x = ${x}. Önce formüllere koy:</p><ul><li>${M('T1 = x + Q1Q2')} = ${x} + ${q1}·${q2} = <b>${t1}</b></li><li>${M("T2 = x'Q1")} = ${not(x)}·${q1} = <b>${t2}</b></li></ul><p>Sonra T'nin truth table'ı: T = 1 ise ters dön, 0 ise kal. Q₁: ${q1} → <b>${q1 ^ t1}</b>, Q₂: ${q2} → <b>${q2 ^ t2}</b>. Diyagramda bu satır bir ok: <b>${q1}${q2} —${x}→ ${q1 ^ t1}${q2 ^ t2}</b>.</p>`);
    }
    stepper('st-e4', {
      group: '<tr class="grp"><th colspan="2">Şu anki durum</th><th>Giriş</th><th colspan="2">Formülden</th><th colspan="2">Sonraki durum</th></tr>',
      head: [sub('Q', 1), sub('Q', 2), 'x', sub('T', 1), sub('T', 2), plus(sub('Q', 1)), plus(sub('Q', 2))], outAt: [3, 5], rows: r4, explain: i => i4[i]
    });
  }

  /* ================= K-map'ler ================= */
  const list = s => (s || '').split(',').filter(Boolean).map(Number);
  function initMaps() {
    document.querySelectorAll('.kmap10').forEach(el => {
      const names = el.dataset.names.split(','), n = names.length;
      const toABC = g => g.replace(/([A-Za-z])(\d?)('?)/g, (all, a, d, t) => 'ABCD'[names.indexOf(a + d)] + t);
      const values = new Map(); list(el.dataset.ones).forEach(x => values.set(x, 1)); list(el.dataset.dcs).forEach(x => values.set(x, 'X'));
      const groups = (el.dataset.groups || '').split('|').filter(Boolean).map((g, i) => ({ t: g === '1' ? { v: 0, m: (1 << n) - 1 } : K.parseTerm(toABC(g), n), color: K.GROUP_COLORS[i], html: M(g) }));
      const half = n === 3 ? 1 : 2, holder = document.createElement('div');
      el.innerHTML = el.dataset.title ? `<p class="kmap-title">${el.dataset.title}</p>` : '';
      el.appendChild(holder);
      K.renderKMap(holder, { n, values, groups, showIndex: false, rowLabel: fx(names.slice(0, half).join('')), colLabel: fx(names.slice(half).join('')) });
      const ul = document.createElement('ul'); ul.className = 'group-list';
      ul.innerHTML = groups.map(g => `<li style="--gc:${g.color}">${g.html}</li>`).join('');
      el.appendChild(ul);
    });
  }

  /* ================= Test ================= */
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = arr => arr[rnd(0, arr.length - 1)];
  const shuffle = a => a.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  const GEN = {
    diag() {
      const len = rnd(2, 4), seq = Array.from({ length: len }, () => rnd(0, 1)), s0 = pick('ABCDE'.split(''));
      let s = s0; const path = [s]; seq.forEach(x => { s = EX.p1.next[s][x]; path.push(s); });
      return { q: `2. bölümdeki girişli diyagramda ${B(s0)} durumundasın. x sırasıyla ${B(seq.join(', '))} iken ${len} clock geliyor. En son hangi durumdasın?`, options: 'ABCDE'.split(''), ans: s, why: `Yol: ${path.join(' → ')}.` };
    },
    count() {
      if (rnd(0, 1)) {
        const N = pick([3, 4, 5, 6, 7, 8, 9, 10, 12, 16]), ans = String(Math.ceil(Math.log2(N)));
        return { q: `Durumları ikili sayıyla numaralanmış ${N} durumlu bir devre için en az kaç flip-flop gerekir?`, options: ['2', '3', '4', '5'], ans, why: `${N} durumu numaralamak için ${N - 1} = ${bin(N - 1, 1)} yazabilmek lazım: ${ans} bit, yani ${ans} flip-flop.` };
      }
      const k = rnd(1, 3), ans = String(1 << k);
      return { q: `${k} girişli bir state diagram'da her durumdan kaç ok çıkar?`, options: ['2', '3', '4', '8'], ans, why: `${k} girişin ${ans} farklı değer kombinasyonu var, her biri için bir ok.` };
    },
    analiz() {
      const ex = pick(['e1', 'e3', 'e4', 'e4', 'e5']), e = EX[ex], n = e.net.ffs.length, s = bin(rnd(0, (1 << n) - 1), n), x = rnd(0, 1);
      const nx = stKey(e, run(e, { x }, toSt(e, s))), names = e.net.ffs.map(f => fx(f.q)).join('');
      const eqs = { e1: "J<sub>A</sub> = x, K<sub>A</sub> = x̄, J<sub>B</sub> = A + x, K<sub>B</sub> = Āx̄ (JK)", e3: 'J = Qx, K = Q̄ + x̄ (JK)', e4: 'T₁ = x + Q₁Q₂, T₂ = x̄Q₁ (T)', e5: "Örnek 5'teki devre (FF Q₂'nin clock'u Q₁)" }[ex];
      return { q: `${eqs}. Şu an ${names} = ${B(s)}, x = ${B(x)}. Clock'tan sonra ${names} ne olur?`, options: Array.from({ length: 1 << n }, (_, i) => bin(i, n)), ans: nx, why: `Formüllere koyup flip-flop'un truth table'ını uygula: ${s} —${x}→ ${nx}.` };
    },
    bcd() {
      const s = rnd(0, 9), nx = s === 9 ? 0 : s + 1, T = bin(s ^ nx, 4);
      const opts = shuffle([...new Set([T, bin(nx, 4), '0001', '0011', '0111', '1111', '1001'])].slice(0, 4));
      if (!opts.includes(T)) opts[0] = T;
      return { q: `7 segment sayıcıda (T flip-flop, 0–9) durum ${B(bin(s, 4))} = ${s}. T<sub>A</sub>T<sub>B</sub>T<sub>C</sub>T<sub>D</sub> ne olmalı?`, options: shuffle(opts), ans: T, why: `${bin(s, 4)} → ${bin(nx, 4)}. Değişen bitlerin T'si 1: ${T}.` };
    },
    jk() {
      const q = rnd(0, 1), qn = rnd(0, 1), [j, k] = needJK(q, qn), o = (a, b) => `J = ${a}, K = ${b}`;
      return { q: `Tasarım tablosunda bir flip-flop ${B(q)} → ${B(qn)} gidiyor. JK flip-flop için J ve K ne yazılır?`, options: [o(0, 'X'), o(1, 'X'), o('X', 0), o('X', 1)], ans: o(j, k), why: 'JK transition table: 0→0: 0X, 0→1: 1X, 1→0: X1, 1→1: X0.' };
    }
  };
  let current = null, score = 0, total = 0, answered = false;
  function newQuestion() {
    const topic = $('quiz-topic').value;
    current = GEN[topic === 'all' ? pick(Object.keys(GEN)) : topic](); answered = false;
    $('quiz-q').innerHTML = current.q; $('quiz-fb').innerHTML = '';
    $('quiz-input').innerHTML = `<div class="mcq">${current.options.map(o => `<button type="button" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
    $('quiz-input').querySelectorAll('button').forEach(b => b.addEventListener('click', () => grade(b.dataset.o, b)));
  }
  function grade(a, btn) {
    const ok = a === current.ans;
    if (!answered) { total++; if (ok) score++; answered = true; }
    $('quiz-score').textContent = `${score} / ${total} doğru`;
    $('quiz-input').querySelectorAll('button').forEach(b => { b.classList.toggle('right', b.dataset.o === current.ans); b.classList.toggle('picked-wrong', b === btn && !ok); });
    $('quiz-fb').innerHTML = `<div class="feedback ${ok ? 'ok' : 'no'}"><b>${ok ? 'Doğru!' : 'Olmadı.'}</b> ${ok ? 'Cevap' : 'Doğru cevap'}: ${B(current.ans)}<div class="why">${current.why}</div></div>`;
  }

  window.Lesson10 = { EX, run, stKey, toSt, evalNet, GEN };   // sınama için

  document.addEventListener('DOMContentLoaded', () => {
    initP1();
    initBoxes();
    initSteppers();
    initMaps();
    $('quiz-new').addEventListener('click', newQuestion);
    $('quiz-topic').addEventListener('change', newQuestion);
    newQuestion();
  });
})();
