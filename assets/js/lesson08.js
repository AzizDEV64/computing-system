/* Ders 8: Enable, preset/clear, clock, RS latch, flip-flop, zamanlama diyagramı */
(function () {
  'use strict';
  const { $, esc, B, onEnter, bindCircuit } = window.UI;
  const NS = 'http://www.w3.org/2000/svg';
  const OV = t => `<tspan style="text-decoration:overline">${t}</tspan>`;

  /* ================= SVG çizim yardımcısı (Ders 7 ile aynı) ================= */
  function Sketch() {
    const parts = [], rails = [];
    const api = {
      vline(x, y0, y1, n) { rails.push({ x, y0: Math.min(y0, y1), y1: Math.max(y0, y1) }); parts.push(`<path class="w" ${n ? `data-n="${n}"` : ''} d="M${x} ${y0}V${y1}"/>`); },
      hline(y, x0, x1, n) {
        const hops = rails.filter(r => r.x > x0 + 1 && r.x < x1 - 1 && y > r.y0 && y < r.y1).map(r => r.x).sort((a, b) => a - b);
        let d = `M${x0} ${y}`;
        hops.forEach(x => { d += `H${x - 8}A8 8 0 0 1 ${x + 8} ${y}`; });
        d += `H${x1}`;
        parts.push(`<path class="w" ${n ? `data-n="${n}"` : ''} d="${d}"/>`);
      },
      path(d, n) { parts.push(`<path class="w" ${n ? `data-n="${n}"` : ''} d="${d}"/>`); },
      dot(x, y) { parts.push(`<circle class="dot" cx="${x}" cy="${y}" r="4"/>`); },
      and(x, cy, h = 36) { const r = h / 2; parts.push(`<path class="g" d="M${x} ${cy - r}H${x + 20}A${r} ${r} 0 0 1 ${x + 20} ${cy + r}H${x}Z"/>`); return x + 20 + r; },
      or(x, cy, h = 40, bubble = false) {
        const r = h / 2; parts.push(`<path class="g" d="M${x} ${cy - r}Q${x + 40} ${cy - r} ${x + 64} ${cy}Q${x + 40} ${cy + r} ${x} ${cy + r}Q${x + 14} ${cy} ${x} ${cy - r}Z"/>`);
        if (bubble) { parts.push(`<circle class="g" cx="${x + 69}" cy="${cy}" r="5"/>`); return x + 74; }
        return x + 64;
      },
      not(x, cy) { parts.push(`<path class="g" d="M${x} ${cy - 11}L${x + 26} ${cy}L${x} ${cy + 11}Z"/><circle class="g" cx="${x + 31}" cy="${cy}" r="5"/>`); return x + 36; },
      rect(x, y, w, h) { parts.push(`<rect class="g" x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/>`); },
      raw(s) { parts.push(s); },
      text(x, y, t, cls = 'lbl', attrs = '') { parts.push(`<text class="${cls}" x="${x}" y="${y}" ${attrs}>${t}</text>`); },
      val(x, y, key) { parts.push(`<text class="val" x="${x}" y="${y}" data-v="${key}"></text>`); },
      html() { return parts.join(''); }
    };
    return api;
  }

  function drawEN(svg) {
    const s = Sketch();
    s.path('M30 40H184', 'A'); s.path('M30 60H184', 'B');
    const o = s.or(180, 50);
    s.path(`M${o} 50H270V71H300`, 'or1');
    s.path('M30 115H250V89H300', 'EN');
    const a = s.and(300, 80);
    s.path(`M${a} 80H400`, 'F');
    s.text(8, 45, 'A'); s.text(8, 65, 'B'); s.text(0, 120, 'EN');
    s.text(250, 40, 'A + B', 'tag'); s.text(406, 86, 'F'); s.val(372, 72, 'F');
    svg.setAttribute('viewBox', '0 0 430 140'); svg.innerHTML = s.html();
  }

  function drawPC(svg) {
    const s = Sketch();
    s.path('M40 41H120', 'A'); s.path('M40 59H120', 'B');
    const a1 = s.and(120, 50);
    s.path(`M${a1} 50H210V62H244`, 'ab');
    s.path('M40 82H244', 'PRE');
    const o = s.or(240, 72);
    s.path(`M${o} 72H340V83H380`, 'orO');
    s.path('M40 130H150', 'CLE');
    const n = s.not(150, 130);
    s.path(`M${n} 130H350V101H380`, 'nCLE');
    const a2 = s.and(380, 92);
    s.path(`M${a2} 92H470`, 'F');
    s.text(14, 46, 'A'); s.text(14, 64, 'B'); s.text(0, 87, 'PRE'); s.text(0, 135, 'CLE');
    s.text(166, 40, 'A·B', 'tag'); s.text(304, 64, 'A·B + PRE', 'tag'); s.text(210, 122, OV('CLE'), 'tag');
    s.text(476, 98, 'F'); s.val(444, 84, 'F');
    svg.setAttribute('viewBox', '0 0 500 150'); svg.innerHTML = s.html();
  }

  /* Çapraz bağlı NOR latch: üst NOR (r, Q') → Q, alt NOR (Q, s) → Q' */
  function latch(s, rN, sN) {
    s.vline(310, 60, 110, 'Q');
    s.hline(90, 160, 330, 'nQ');
    s.vline(330, 90, 150, 'nQ');
    s.path('M160 90V70H204', 'nQ');
    s.path('M310 110H180V140H204', 'Q');
    const q = s.or(200, 60, 40, true); s.path(`M${q} 60H400`, 'Q'); s.dot(310, 60);
    const nq = s.or(200, 150, 40, true); s.path(`M${nq} 150H400`, 'nQ'); s.dot(330, 150);
    s.text(406, 66, 'Q'); s.text(406, 156, OV('Q'));
    s.val(376, 52, 'Q'); s.val(376, 142, 'nQ');
    s.text(214, 30, 'NOR', 'tag'); s.text(214, 186, 'NOR', 'tag');
  }
  function drawRS(svg) {
    const s = Sketch();
    s.path('M40 50H204', 'R'); s.path('M40 160H204', 'S');
    latch(s);
    s.text(8, 55, 'R'); s.text(8, 165, 'S');
    svg.setAttribute('viewBox', '0 0 440 195'); svg.innerHTML = s.html();
  }
  function drawRSCLK(svg) {
    const s = Sketch();
    s.path('M30 41H110', 'R'); s.path('M30 169H110', 'S');
    s.path('M30 105H70', 'CLK'); s.vline(70, 59, 151, 'CLK'); s.dot(70, 105);
    s.path('M70 59H110', 'CLK'); s.path('M70 151H110', 'CLK');
    const a = s.and(110, 50), b = s.and(110, 160);
    s.path(`M${a} 50H204`, 'r'); s.path(`M${b} 160H204`, 's');
    latch(s);
    s.text(6, 46, 'R'); s.text(6, 174, 'S'); s.text(0, 96, 'CLK', 'tag');
    s.text(150, 42, 'R·CLK', 'tag'); s.text(150, 178, 'S·CLK', 'tag');
    svg.setAttribute('viewBox', '0 0 440 195'); svg.innerHTML = s.html();
  }

  function drawSymbols(svg) {
    const s = Sketch();
    // kare dalga ve kenar okları
    let d = 'M20 70', x = 20, hi = false;
    const edges = [];
    for (let k = 0; k < 8; k++) { x += 60; d += `H${x}`; hi = !hi; d += `V${hi ? 25 : 70}`; edges.push([x, hi]); }
    d += 'H520';
    s.raw(`<path class="w" d="${d}"/>`);
    edges.forEach(([ex, up]) => s.raw(up
      ? `<path class="edge-up" d="M${ex} 60V32M${ex - 6} 40L${ex} 31L${ex + 6} 40"/>`
      : `<path class="edge-dn" d="M${ex} 35V63M${ex - 6} 55L${ex} 64L${ex + 6} 55"/>`));
    s.text(30, 16, 'Rising edge ↑', 'tag', 'style="fill:var(--ok)"'); s.text(170, 16, 'Falling edge ↓', 'tag', 'style="fill:var(--bad)"');
    s.text(330, 16, 'High = 1, Low = 0', 'tag');
    // dört blok
    [['Active-High', 0, 0], ['Active-Low', 1, 0], ['Rising Edge', 0, 1], ['Falling Edge', 1, 1]].forEach(([name, bub, tri], i) => {
      const bx = 50 + i * 128;
      s.rect(bx, 112, 70, 66);
      s.path(`M${bx - 36} 145H${bub ? bx - 10 : bx}`);
      if (bub) s.raw(`<circle class="g" cx="${bx - 5}" cy="145" r="5"/>`);
      if (tri) s.raw(`<path class="g-line" d="M${bx} 135L${bx + 13} 145L${bx} 155"/>`);
      s.text(bx - 36, 138, 'CLK', 'tag');
      s.text(bx + 35, 202, name, 'tag', 'text-anchor="middle"');
    });
    s.text(110, 226, 'Level triggered', 'lbl', 'text-anchor="middle" style="font-size:14px"');
    s.text(366, 226, 'Edge triggered', 'lbl', 'text-anchor="middle" style="font-size:14px"');
    svg.setAttribute('viewBox', '0 0 540 236'); svg.innerHTML = s.html();
  }

  /* ================= Latch simülasyonu ================= */
  function makeLatch() {
    let q = 0, undef = false, both = false;
    return (r, s) => {
      if (r && s) { both = true; return { Q: 0, nQ: 0, state: 'both' }; }
      if (s) { q = 1; undef = false; } else if (r) { q = 0; undef = false; } else if (both) undef = true;
      const was = both; both = false;
      if (undef) return { Q: '?', nQ: '?', state: was ? 'race' : 'undef' };
      return { Q: q, nQ: 1 - q, state: s ? 'set' : r ? 'reset' : 'hold' };
    };
  }
  const STATE_NOTE = {
    set: 'S = 1 → latch set edildi: Q = 1',
    reset: 'R = 1 → latch reset edildi: Q = 0',
    hold: 'R = S = 0 → önceki değer korunuyor (hafıza)',
    both: 'R = S = 1 → Q ve Q̄ ikisi de 0. İstenmeyen durum (unwanted state)!',
    race: 'R ve S aynı anda 0\'a döndü: hangi kapının önce davranacağı belli değil, Q belirsiz. İstenmeyen durumun sebebi bu.',
    undef: 'Q hâlâ belirsiz. S ya da R ile tanımlı bir değere getir.'
  };

  function initCircuits() {
    const gens = { en: drawEN, pc: drawPC, rs: drawRS, rsclk: drawRSCLK, symbols: drawSymbols };
    document.querySelectorAll('svg[data-gen]').forEach(svg => gens[svg.dataset.gen](svg));

    bindCircuit($('c-en'), ['A', 'B', 'EN'], env => {
      const or1 = env.A | env.B, F = or1 & env.EN;
      return { or1, F, note: env.EN ? `EN = 1 → devre açık: F = A + B = ${F}` : 'EN = 0 → devre kapalı: A ve B ne olursa olsun F = 0' };
    });
    bindCircuit($('c-pc'), ['A', 'B', 'PRE', 'CLE'], env => {
      const ab = env.A & env.B, orO = ab | env.PRE, nCLE = env.CLE ^ 1, F = orO & nCLE;
      let note = `PRE = CLE = 0 → normal çalışma: F = A·B = ${F}`;
      if (env.PRE && env.CLE) note = 'PRE ve CLE ikisi birden 1: bu devrede clear kazanıyor (F = 0), ama gerçek bir latch\'te bu istenmeyen durum.';
      else if (env.CLE) note = 'CLE = 1 → çıkış zorla 0';
      else if (env.PRE) note = 'PRE = 1 → çıkış zorla 1';
      return { ab, orO, nCLE, F, note };
    });
    const l1 = makeLatch();
    bindCircuit($('c-rs'), ['R', 'S'], env => { const o = l1(env.R, env.S); return Object.assign(o, { note: STATE_NOTE[o.state] }); });
    const l2 = makeLatch();
    bindCircuit($('c-rsclk'), ['R', 'S', 'CLK'], env => {
      const r = env.R & env.CLK, s = env.S & env.CLK, o = l2(r, s);
      const note = !env.CLK && (env.R || env.S) ? 'CLK = 0 → AND\'ler kapalı, latch R ve S\'yi görmüyor. Q korunuyor.' : (env.CLK ? 'CLK = 1 → ' : 'CLK = 0 → ') + STATE_NOTE[o.state];
      return Object.assign(o, { r, s, note });
    });
  }

  /* ================= Frekans → periyot ================= */
  const fmt = x => {
    if (!isFinite(x)) return '–';
    const r = Number(x.toPrecision(4));
    return String(r).replace('.', ',');
  };
  function periodText(f) {
    const T = 1 / f;
    const units = [[1, 's'], [1e-3, 'ms'], [1e-6, 'µs'], [1e-9, 'ns'], [1e-12, 'ps'], [1e-15, 'fs']];
    const u = units.find(([m]) => T >= m * 0.1) || units[units.length - 1];   // 0,25 ns gibi: 250 ps değil
    return `${fmt(T / u[0])} ${u[1]}`;
  }
  function initHz() {
    const run = () => {
      const v = parseFloat(String($('hz-val').value).replace(',', '.')), p = +$('hz-unit').value;
      const out = $('hz-out');
      if (!(v > 0)) { out.innerHTML = '<p class="err">Pozitif bir sayı yaz.</p>'; return; }
      const f = v * Math.pow(10, p), unit = $('hz-unit').selectedOptions[0].textContent;
      out.innerHTML = `<p>f = ${fmt(v)} ${unit} = ${fmt(v)}·10${['⁰', '', '', '³', '', '', '⁶', '', '', '⁹', '', '', '¹²'][p]} Hz</p>` +
        `<p class="result">T = 1 / f = ${periodText(f)}</p><p>Clock'un 1 kısmı ve 0 kısmı her biri ${periodText(2 * f)}. Saniyede ${fmt(v)}·10${['⁰', '', '', '³', '', '', '⁶', '', '', '⁹', '', '', '¹²'][p]} kez 0 → 1 geçişi var.</p>`;
    };
    $('hz-val').addEventListener('input', run); $('hz-unit').addEventListener('change', run); run();
  }

  /* ================= Dalga çizimi ================= */
  function wavePath(vals, x0, w, yHi, yLo) {
    let d = '', prev = null;
    vals.forEach((v, i) => {
      const x = x0 + i * w;
      if (v === 'X' || v === '?' || v === '–') { prev = null; return; }
      const y = v ? yHi : yLo;
      d += prev === null ? `M${x} ${y}` : `V${y}`;
      d += `H${x + w}`; prev = v;
    });
    return d;
  }
  const xBands = (vals, x0, w, yHi, yLo) => vals.map((v, i) => v === 'X' || v === '?'
    ? `<rect class="tw-x" x="${x0 + i * w + 2}" y="${yHi}" width="${w - 4}" height="${yLo - yHi}"/>` : '').join('');

  /* ================= Level / edge karşılaştırması ================= */
  const EDGE = { n: 32, S: new Set([3, 18]), R: new Set([10, 11, 23]) };
  const clkAt = i => Math.floor(i / 2) % 2;
  function simulate(mode) {
    let q = 0; const out = [];
    for (let i = 0; i < EDGE.n; i++) {
      const s = EDGE.S.has(i) ? 1 : 0, r = EDGE.R.has(i) ? 1 : 0;
      const active = mode === 'level' ? clkAt(i) === 1 : i % 4 === 2;
      if (active) { if (r && s) q = 'X'; else if (s) q = 1; else if (r) q = 0; }
      out.push(q);
    }
    return out;
  }
  function renderEdge() {
    const svg = $('edge-svg'), W = 18, X0 = 92, n = EDGE.n;
    const rows = [['CLK', 'clk'], ['S', 'S'], ['R', 'R'], ['Q (latch)', 'lv'], ['Q (flip-flop)', 'ed']];
    const data = {
      clk: Array.from({ length: n }, (_, i) => clkAt(i)),
      S: Array.from({ length: n }, (_, i) => (EDGE.S.has(i) ? 1 : 0)),
      R: Array.from({ length: n }, (_, i) => (EDGE.R.has(i) ? 1 : 0)),
      lv: simulate('level'), ed: simulate('edge')
    };
    let h = '';
    for (let i = 2; i < n; i += 4) h += `<path class="dash" d="M${X0 + i * W} 6V${rows.length * 42 + 4}"/>`;
    rows.forEach(([label, key], r) => {
      const yHi = 12 + r * 42, yLo = yHi + 24;
      h += `<text class="lbl" x="0" y="${yLo - 4}" style="font-size:14px">${label}</text>`;
      if (key === 'S' || key === 'R') for (let i = 0; i < n; i++) h += `<rect class="cell" data-k="${key}" data-i="${i}" x="${X0 + i * W}" y="${yHi - 4}" width="${W}" height="32"><title>${key}, ${i + 1}. hücre</title></rect>`;
      h += `<path class="tw ${key === 'lv' || key === 'ed' ? 'tw-q' : ''}" d="${wavePath(data[key], X0, W, yHi, yLo)}"/>` + xBands(data[key], X0, W, yHi, yLo);
    });
    svg.setAttribute('viewBox', `0 0 ${X0 + n * W + 6} ${rows.length * 42 + 8}`);
    svg.innerHTML = h;
    svg.querySelectorAll('.cell').forEach(c => c.addEventListener('click', () => {
      const set = EDGE[c.dataset.k], i = +c.dataset.i;
      set.has(i) ? set.delete(i) : set.add(i); renderEdge();
    }));
    const diff = data.lv.filter((v, i) => v !== data.ed[i]).length;
    $('edge-out').innerHTML = `<p>Kesikli çizgiler <b>yükselen kenarlar</b>. Latch, CLK = 1 olduğu her an girişe bakıyor. Flip-flop yalnızca kesikli çizgide bakıyor.</p>` +
      `<p class="result">${diff ? `İki çıkış ${diff} hücrede farklı.` : 'Şu an iki çıkış aynı. CLK = 1 iken ama kenardan sonra bir S ya da R darbesi eklemeyi dene.'}</p>`;
  }

  /* ================= Hocanın zamanlama diyagramı ================= */
  const TM = {
    R: [0, 0, 1, 0, 1, 0, 1, 1],
    S: [1, 0, 1, 0, 1, 0, 0, 1],
    CLK: [0, 1, 0, 1, 0, 1, 0, 1],
    PRE: [0, 0, 0, 0, 1, 1, 0, 0],   // active-low
    CLE: [1, 1, 0, 0, 0, 0, 0, 1],   // active-high
    hoca: ['X', 'X', '1', '1', 'X', 'Q', 'Q', '–']
  };
  function solveTiming() {
    let q = 'X'; const res = [];
    for (let i = 0; i < 8; i++) {
      const pre = TM.PRE[i] === 0, cle = TM.CLE[i] === 1, r = TM.R[i], s = TM.S[i], clk = TM.CLK[i];
      const vals = `R = ${r}, S = ${s}, CLK = ${clk}, PRE̅ = ${TM.PRE[i]}, CLE = ${TM.CLE[i]}`;
      let why;
      if (pre && cle) { q = 'X'; why = 'PRE̅ = 0 (preset aktif) ve CLE = 1 (clear aktif): biri 1, öteki 0 istiyor → istenmeyen durum, X.'; }
      else if (pre) { q = 1; why = 'Sadece PRE̅ = 0 aktif → Q zorla 1. R, S ve CLK\'a bakılmaz.'; }
      else if (cle) { q = 0; why = 'Sadece CLE = 1 aktif → Q zorla 0.'; }
      else if (!clk) why = `PRE ve CLE pasif. CLK = 0 → flip-flop R ve S'ye bakmaz, Q önceki değerinde (${q}) kalır.`;
      else if (r && s) { q = 'X'; why = 'CLK = 1 ve R = S = 1 → istenmeyen durum.'; }
      else if (s) { q = 1; why = 'CLK = 1, S = 1 → set, Q = 1.'; }
      else if (r) { q = 0; why = 'CLK = 1, R = 1 → reset, Q = 0.'; }
      else why = `CLK = 1 ama R = S = 0 → Q korunur (${q}).`;
      res.push({ q, why, vals });
    }
    return res;
  }
  const HOCA_NOTE = [
    'Hoca: X. Aynı sonuç.', 'Hoca: X. Aynı sonuç.',
    'Hoca bu iki dilimin altına düz bir çizgi çekmiş: Q sabit 1. Aynı sonuç.', 'Hoca: düz çizgi, Q = 1. Aynı sonuç.',
    'Hoca: X (R = S = 1 olduğu için). Biz 1 bulduk, çünkü CLK = 0. Aşağıdaki nota bak.',
    'Hoca: Q (önceki değer korunur). Aynı sonuç.',
    'Hoca: Q. Q zaten 1 olduğu için değer aynı. Ama bu dilimde Q\'yu 1 tutan aslında preset.',
    'Hoca bu dilime bir şey yazmamış. PRE̅ = 0 ve CLE = 1 yine birlikte aktif → X.'
  ];
  let tmSlot = 0;
  function renderTiming() {
    const res = solveTiming(), svg = $('tm-svg'), W = 66, X0 = 96;
    const rows = [['R', TM.R], ['S', TM.S], ['CLK', TM.CLK], [OV('PRE'), TM.PRE], ['CLE', TM.CLE]];
    let h = `<rect class="slot-hl" x="${X0 + tmSlot * W}" y="0" width="${W}" height="${rows.length * 38 + 92}" rx="4"/>`;
    for (let i = 0; i <= 8; i++) h += `<path class="dash" d="M${X0 + i * W} 4V${rows.length * 38 + 90}"/>`;
    rows.forEach(([label, vals], r) => {
      const yHi = 10 + r * 38, yLo = yHi + 22;
      h += `<text class="lbl" x="0" y="${yLo - 2}" style="font-size:15px">${label}</text><path class="tw" d="${wavePath(vals, X0, W, yHi, yLo)}"/>`;
    });
    const yH = rows.length * 38 + 30, yQ = yH + 22;
    h += `<text class="lbl" x="0" y="${yH + 4}" style="font-size:14px">Q (hoca)</text>`;
    TM.hoca.forEach((v, i) => { h += `<text class="tm-hoca ${i === 4 ? 'tm-diff' : ''}" x="${X0 + i * W + W / 2}" y="${yH + 4}" text-anchor="middle">${v}</text>`; });
    const qv = res.map(r => r.q);
    h += `<text class="lbl" x="0" y="${yQ + 26}" style="font-size:14px">Q (bizim)</text>`;
    h += `<path class="tw tw-q" d="${wavePath(qv, X0, W, yQ + 8, yQ + 30)}"/>` + xBands(qv, X0, W, yQ + 8, yQ + 30);
    for (let i = 0; i < 8; i++) h += `<text class="tag" x="${X0 + i * W + W / 2}" y="${yQ + 52}" text-anchor="middle">${i + 1}</text>`;
    svg.setAttribute('viewBox', `0 0 ${X0 + 8 * W + 6} ${yQ + 58}`);
    svg.innerHTML = h;
    const r = res[tmSlot];
    $('tm-out').innerHTML = `<p><b>${tmSlot + 1}. dilim:</b> ${esc(r.vals)}</p><p class="result">Q = ${r.q}</p><p>${esc(r.why)}</p><p class="hint">${esc(HOCA_NOTE[tmSlot])}</p>`;
    $('tm-prev').disabled = tmSlot === 0; $('tm-next').disabled = tmSlot === 7;
  }

  /* ================= Test ================= */
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = arr => arr[rnd(0, arr.length - 1)];
  const UNW = 'İstenmeyen durum';
  const GEN = {
    rs() {
      const R = rnd(0, 1), S = rnd(0, 1), q = rnd(0, 1);
      const ans = R && S ? UNW : S ? '1' : R ? '0' : String(q);
      return { q: `RS latch'te önceki çıkış Q = ${B(q)}. R = ${B(R)}, S = ${B(S)} yapılıyor. Yeni Q nedir?`, type: 'choice', options: ['0', '1', UNW],
        check: x => ({ ok: x === ans }), ans, why: R && S ? 'R = S = 1 → Q = Q̄ = 0, istenmeyen durum.' : S ? 'S = 1 → set.' : R ? 'R = 1 → reset.' : 'R = S = 0 → önceki değer korunur.' };
    },
    clk() {
      const C = rnd(0, 1), R = rnd(0, 1), S = rnd(0, 1), q = rnd(0, 1);
      const ans = !C ? String(q) : R && S ? UNW : S ? '1' : R ? '0' : String(q);
      return { q: `Active-high clock'lu RS latch: Q = ${B(q)}, CLK = ${B(C)}, R = ${B(R)}, S = ${B(S)}. Yeni Q nedir?`, type: 'choice', options: ['0', '1', UNW],
        check: x => ({ ok: x === ans }), ans, why: !C ? 'CLK = 0 → R ve S\'ye bakılmaz, Q korunur.' : R && S ? 'CLK = 1 ve R = S = 1 → istenmeyen durum.' : S ? 'CLK = 1, S = 1 → set.' : R ? 'CLK = 1, R = 1 → reset.' : 'CLK = 1 ama R = S = 0 → Q korunur.' };
    },
    pc() {
      const forms = [
        ['F = A·B·EN', 'EN', (a, b, c) => a & b & c],
        ['F = (A + B)·EN', 'EN', (a, b, c) => (a | b) & c],
        ['F = A·B·CLE̅', 'CLE', (a, b, c) => a & b & (c ^ 1)],
        ['F = (A + B)·CLE̅', 'CLE', (a, b, c) => (a | b) & (c ^ 1)],
        ['F = A·B + PRE', 'PRE', (a, b, c) => (a & b) | c],
        ['F = A + B + PRE', 'PRE', (a, b, c) => a | b | c]
      ];
      const [f, name, fn] = pick(forms), a = rnd(0, 1), b = rnd(0, 1), c = rnd(0, 1);
      const ans = String(fn(a, b, c));
      return { q: `${esc(f)} devresinde A = ${B(a)}, B = ${B(b)}, ${name} = ${B(c)}. F kaçtır?`, type: 'choice', options: ['0', '1'],
        check: x => ({ ok: x === ans }), ans, why: name === 'EN' ? (c ? 'EN = 1 → devre normal çalışır.' : 'EN = 0 → F = 0.') : name === 'CLE' ? (c ? 'CLE = 1 → F zorla 0.' : 'CLE = 0 → normal çalışma.') : (c ? 'PRE = 1 → F zorla 1.' : 'PRE = 0 → normal çalışma.') };
    },
    hz() {
      const [v, unit, p] = pick([[1, 'GHz', 9], [2, 'GHz', 9], [2.5, 'GHz', 9], [4, 'GHz', 9], [5, 'GHz', 9], [500, 'MHz', 6], [250, 'MHz', 6], [100, 'MHz', 6]]);
      const ns = 1e9 / (v * Math.pow(10, p));
      const ans = fmt(ns);
      return { q: `${String(v).replace('.', ',')} ${unit} bir clock'un periyodu kaç <b>ns</b>?`, type: 'text',
        check: x => ({ ok: Math.abs(parseFloat(x.replace(',', '.')) - ns) < 1e-6 }), ans, why: `T = 1 / f = 1 / (${String(v).replace('.', ',')}·10^${p}) s = ${ans} ns.` };
    },
    sym() {
      const items = [['CLK girişi düz çizgi, işaret yok', 'Active-high'], ['CLK girişinde sadece balon', 'Active-low'], ['CLK girişinde sadece üçgen', 'Rising edge'], ['CLK girişinde balon ve üçgen', 'Falling edge']];
      const [q, ans] = pick(items);
      return { q: `Bir blokta ${q} var. Bu blok hangi tetiklemeyle çalışır?`, type: 'choice', options: items.map(x => x[1]),
        check: x => ({ ok: x === ans }), ans, why: 'Üçgen → edge triggered, balon → ters (low / falling).' };
    }
  };
  let current = null, score = 0, total = 0, answered = false;
  function newQuestion() {
    const topic = $('quiz-topic').value;
    current = GEN[topic === 'all' ? pick(Object.keys(GEN)) : topic](); answered = false;
    $('quiz-q').innerHTML = current.q; $('quiz-fb').innerHTML = '';
    if (current.type === 'text') {
      $('quiz-input').innerHTML = `<div class="controls"><div class="field"><label for="quiz-ans">Cevabın</label><input id="quiz-ans" type="text" class="wide" autocomplete="off" spellcheck="false"></div><button class="btn" type="button" id="quiz-check">Kontrol et</button></div>`;
      $('quiz-check').addEventListener('click', () => grade($('quiz-ans').value));
      onEnter(['quiz-ans'], () => grade($('quiz-ans').value));
    } else {
      $('quiz-input').innerHTML = `<div class="mcq">${current.options.map(o => `<button type="button" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
      $('quiz-input').querySelectorAll('button').forEach(b => b.addEventListener('click', () => grade(b.dataset.o, b)));
    }
  }
  function grade(a, btn) {
    if (!current) return;
    if (!String(a).trim()) { $('quiz-fb').innerHTML = `<div class="feedback no">Önce bir cevap yaz.</div>`; return; }
    const r = current.check(String(a).trim());
    if (!answered) { total++; if (r.ok) score++; answered = true; }
    $('quiz-score').textContent = `${score} / ${total} doğru`;
    if (btn) $('quiz-input').querySelectorAll('button').forEach(b => {
      b.classList.toggle('right', b.dataset.o === current.ans);
      b.classList.toggle('picked-wrong', b === btn && !r.ok);
    });
    $('quiz-fb').innerHTML = r.ok
      ? `<div class="feedback ok"><b>Doğru!</b> Cevap: ${B(current.ans)}</div>`
      : `<div class="feedback no"><b>Olmadı.</b> Doğru cevap: ${B(current.ans)}<div class="why">${esc(current.why)}</div></div>`;
  }

  document.addEventListener('DOMContentLoaded', () => {
    initCircuits();
    initHz();
    renderEdge();
    renderTiming();
    $('tm-prev').addEventListener('click', () => { if (tmSlot > 0) { tmSlot--; renderTiming(); } });
    $('tm-next').addEventListener('click', () => { if (tmSlot < 7) { tmSlot++; renderTiming(); } });
    $('quiz-new').addEventListener('click', newQuestion);
    $('quiz-topic').addEventListener('change', newQuestion);
    newQuestion();
  });
})();
