/* Ders 9: RS / JK / D / T flip-flop, transition table, sıralı devre tasarımı, sayıcılar */
(function () {
  'use strict';
  const { $, esc, B, onEnter } = window.UI;
  const K = window.KMap;
  const SUBD = '₀₁₂₃₄₅₆₇₈₉';
  const OV = t => `<tspan style="text-decoration:overline">${t}</tspan>`;      // SVG içinde üst çizgi
  const not = x => x ^ 1;
  const bin = (x, n) => x.toString(2).padStart(n, '0');

  /* "Q3'Q1 + C'" → Q̄₃Q₁ + C̄ (HTML). Q3^ → Q₃⁺ */
  const fx = s => String(s)
    .replace(/([A-Z])(\d?)'/g, (_, a, d) => `<span class="ov">${a}${d ? SUBD[+d] : ''}</span>`)
    .replace(/([A-Z])(\d)/g, (_, a, d) => a + SUBD[+d])
    .replace(/\^/g, '<sup>+</sup>');
  const M = s => `<span class="m">${fx(s)}</span>`;
  /* Aynı yazım, SVG <text> için */
  const sx = s => String(s)
    .replace(/([A-Z])(\d?)'/g, (_, a, d) => OV(a + (d ? SUBD[+d] : '')))
    .replace(/([A-Z])(\d)/g, (_, a, d) => a + SUBD[+d]);

  /* ================= Flip-flop davranışı ================= */
  const FF = {
    RS: {
      pins: ['R', 'S'], rows: [[0, 0], [0, 1], [1, 0], [1, 1]],
      out: ['Q', '1', '0', 'Unwanted'], outN: ["Q'", '0', '1', null],
      why: ['R = S = 0: Q korunur (hold)', 'S = 1: set, Q = 1', 'R = 1: reset, Q = 0', 'R = S = 1: istenmeyen durum'],
      next: (q, [r, s]) => (r && s ? 'X' : s ? 1 : r ? 0 : q)
    },
    JK: {
      pins: ['J', 'K'], rows: [[0, 0], [0, 1], [1, 0], [1, 1]],
      out: ['Q', '0', '1', "Q'"], outN: ["Q'", '1', '0', 'Q'],
      why: ['J = K = 0: Q korunur (hold)', 'K = 1: reset, Q = 0', 'J = 1: set, Q = 1', 'J = K = 1: toggle, Q ters döner'],
      next: (q, [j, k]) => (j && k ? not(q) : j ? 1 : k ? 0 : q)
    },
    D: {
      pins: ['D'], rows: [[0], [1]], out: ['0', '1'], outN: ['1', '0'],
      why: ['D = 0: Q = 0 olur', 'D = 1: Q = 1 olur'],
      next: (q, [d]) => d
    },
    T: {
      pins: ['T'], rows: [[0], [1]], out: ['Q', "Q'"], outN: ["Q'", 'Q'],
      why: ['T = 0: Q korunur', 'T = 1: toggle, Q ters döner'],
      next: (q, [t]) => (t ? not(q) : q)
    }
  };
  /* Transition table: Q → Q⁺ için gereken girişler */
  function need(type, q, qn) {
    const f = FF[type], ok = f.rows.filter(r => f.next(q, r) === qn);
    return f.pins.map((_, i) => (ok.every(r => r[i] === ok[0][i]) ? String(ok[0][i]) : 'X'));
  }

  /* ================= SVG çizim yardımcısı (Ders 8 ile aynı) ================= */
  function Sketch() {
    const parts = [], rails = [];
    const n = k => (k ? `data-n="${k}"` : '');
    return {
      vline(x, y0, y1, k) { rails.push({ x, y0: Math.min(y0, y1), y1: Math.max(y0, y1) }); parts.push(`<path class="w" ${n(k)} d="M${x} ${y0}V${y1}"/>`); },
      hline(y, x0, x1, k) {
        const hops = rails.filter(r => r.x > x0 + 1 && r.x < x1 - 1 && y > r.y0 && y < r.y1).map(r => r.x).sort((a, b) => a - b);
        let d = `M${x0} ${y}`;
        hops.forEach(x => { d += `H${x - 6}A6 6 0 0 1 ${x + 6} ${y}`; });
        parts.push(`<path class="w" ${n(k)} d="${d}H${x1}"/>`);
      },
      path(d, k) { parts.push(`<path class="w" ${n(k)} d="${d}"/>`); },
      dot(x, y) { parts.push(`<circle class="dot" cx="${x}" cy="${y}" r="3.6"/>`); },
      and(x, cy, h = 36) { const r = h / 2; parts.push(`<path class="g" d="M${x} ${cy - r}H${x + 20}A${r} ${r} 0 0 1 ${x + 20} ${cy + r}H${x}Z"/>`); return x + 20 + r; },
      or(x, cy, h = 40) { const r = h / 2; parts.push(`<path class="g" d="M${x} ${cy - r}Q${x + 40} ${cy - r} ${x + 64} ${cy}Q${x + 40} ${cy + r} ${x} ${cy + r}Q${x + 14} ${cy} ${x} ${cy - r}Z"/>`); return x + 64; },
      not(x, cy) { parts.push(`<path class="g" d="M${x} ${cy - 11}L${x + 26} ${cy}L${x} ${cy + 11}Z"/><circle class="g" cx="${x + 31}" cy="${cy}" r="5"/>`); return x + 36; },
      notDown(cx, y) { parts.push(`<path class="g" d="M${cx - 9} ${y}H${cx + 9}L${cx} ${y + 18}Z"/><circle class="g" cx="${cx}" cy="${y + 22}" r="4"/>`); return y + 26; },
      rect(x, y, w, h, cls = 'g') { parts.push(`<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/>`); },
      raw(s) { parts.push(s); },
      text(x, y, t, cls = 'lbl', attrs = '') { parts.push(`<text class="${cls}" x="${x}" y="${y}" ${attrs}>${t}</text>`); },
      val(x, y, key) { parts.push(`<text class="val" x="${x}" y="${y}" data-v="${key}"></text>`); },
      /* Flip-flop bloğu. pins: sol girişler [[ad, y]], clk: y, falling: balonlu mu */
      ff(x, y, w, h, left, clkY, right, falling) {
        this.rect(x, y, w, h);
        left.forEach(([t, py]) => this.text(x + 8, py + 5, sx(t), 'pinl'));
        right.forEach(([t, py]) => this.text(x + w - 8, py + 5, sx(t), 'pinl', 'text-anchor="end"'));
        if (clkY) {
          parts.push(`<path class="g-line" d="M${x} ${clkY - 8}L${x + 11} ${clkY}L${x} ${clkY + 8}"/>`);
          if (falling) parts.push(`<circle class="g" cx="${x - 5}" cy="${clkY}" r="5"/>`);
        }
      },
      html() { return parts.join(''); }
    };
  }

  /* ================= Clock'lu etkileşimli devre =================
     o: { inputs, init: {Q: 0…}, wires(env, st), next(env, st), note(env, st, ev), auto, starts, onRender } */
  function bindSeq(root, o) {
    const env = {}; (o.inputs || []).forEach(v => { env[v] = (o.initEnv || {})[v] || 0; });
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
      const auto = mk('btn ghost', 'Otomatik çalıştır', () => {
        if (timer) { stop(); return; }
        timer = setInterval(tick, o.auto); auto.textContent = 'Durdur'; auto.setAttribute('aria-pressed', 'true');
      });
      auto.setAttribute('aria-pressed', 'false');
    }
    if (o.starts) {
      const lab = document.createElement('label'); lab.className = 'seq-start';
      lab.innerHTML = `<span>Başlangıç</span><select>${o.starts.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('')}</select>`;
      lab.querySelector('select').addEventListener('change', e => { st = o.setState(+e.target.value); render({ kind: 'start' }); });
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
      root.querySelectorAll('[data-v]').forEach(el => { const v = vals[el.dataset.v]; el.textContent = v === 'X' ? '?' : v; });
      const note = root.querySelector('.seq-note');
      if (note && o.note) note.innerHTML = o.note(env, st, ev);
      if (o.onRender) o.onRender(env, st, ev);
    }
    render({ kind: 'init' });
    return { render };
  }
  const shell = (title, body, pins = true, legend = '') => `<div class="circuit-head"><h4>${title}</h4>${pins ? '<div class="pins" aria-label="Girişler"></div>' : ''}</div>${body}<div class="circuit-foot"><div class="seq-ctl"></div><p class="seq-note" aria-live="polite"></p>${legend}</div>`;

  /* ================= Flip-flop bloğu + canlı doğruluk tablosu ================= */
  function drawBlock(type) {
    const s = Sketch(), two = type === 'RS' || type === 'JK';
    const ys = two ? [50, 120] : [50];
    ys.forEach((y, i) => s.path(`M30 ${y}H90`, FF[type].pins[i]));
    s.path('M30 85H90');
    s.path('M180 50H250', 'Q'); s.path('M180 120H250', 'nQ');
    s.ff(90, 25, 90, 120, FF[type].pins.map((p, i) => [p, ys[i]]), 85, [['Q', 50], ["Q'", 120]]);
    s.text(107, 90, 'CLK', 'tag');
    FF[type].pins.forEach((p, i) => s.text(10, ys[i] + 6, p));
    s.text(0, 78, 'CLK', 'tag');
    s.raw('<path class="edge-up" d="M14 100V84M9 89L14 83L19 89"/>');
    s.text(256, 56, 'Q'); s.text(256, 126, sx("Q'"));
    s.val(212, 42, 'Q'); s.val(212, 112, 'nQ');
    return `<svg viewBox="0 0 290 165" role="img" aria-label="${type} flip-flop bloğu: solda ${FF[type].pins.join(', ')} ve CLK girişleri, sağda Q ve tersi">${s.html()}</svg>`;
  }
  function initBlocks() {
    document.querySelectorAll('[data-ff]').forEach(root => {
      const type = root.dataset.ff, f = FF[type];
      const table = `<table class="tt ff-tt"><caption>Truth Table of ${type} FF</caption><thead><tr>${f.pins.map(p => `<th>${p}</th>`).join('')}<th class="out">Q</th><th>${fx("Q'")}</th></tr></thead><tbody>` +
        f.rows.map((r, i) => `<tr data-r="${r.join('')}">${r.map(x => `<td>${x}</td>`).join('')}` +
          (f.outN[i] === null ? `<td class="out" colspan="2">${f.out[i]}</td>` : `<td class="out">${fx(f.out[i])}</td><td>${fx(f.outN[i])}</td>`) + '</tr>').join('') + '</tbody></table>';
      root.classList.add('circuit');
      root.innerHTML = shell(`${type} flip-flop'u dene: girişleri ayarla, sonra clock ver`, `<div class="ff-demo"><div class="circuit-svg">${drawBlock(type)}</div><div class="table-wrap">${table}</div></div>`);
      bindSeq(root, {
        inputs: f.pins, init: { Q: 0 },
        wires: (env, st) => ({ nQ: st.Q === 'X' ? 'X' : not(st.Q) }),
        next: (env, st) => ({ Q: f.next(st.Q, f.pins.map(p => env[p])) }),
        note: (env, st, ev) => {
          const i = f.rows.findIndex(r => r.every((x, k) => x === env[f.pins[k]]));
          if (ev.kind === 'clock') {
            if (st.Q === 'X') return f.next(0, f.rows[i]) === 'X' ? '<b>İstenmeyen durum.</b> Q\'nun ne olacağı belli değil. R ya da S\'den yalnızca birini 1 yapıp clock ver, flip-flop tanımlı bir değere döner.' : 'Q hâlâ belirsiz, çünkü "koru" dedin. Set ya da reset et.';
            return `Clock geldi. ${esc(f.why[i])}. <b>Q: ${ev.prev.Q === 'X' ? '?' : ev.prev.Q} → ${st.Q}</b>`;
          }
          return ev.kind === 'input' ? `${ev.pin} değişti ama <b>Q değişmedi</b>: flip-flop clock kenarını bekliyor. Tabloda işaretli satır, kenar gelince olacak şey.` : 'İşaretli satır, clock kenarı gelince olacak şeyi gösteriyor. Şu an Q = 0.';
        },
        onRender: env => root.querySelectorAll('.ff-tt tbody tr').forEach(tr => tr.classList.toggle('hit', tr.dataset.r === f.pins.map(p => env[p]).join('')))
      });
    });
  }

  /* ================= Transition table bulucu ================= */
  function initTrans() {
    document.querySelectorAll('[data-trans]').forEach(root => {
      const type = root.dataset.trans, f = FF[type];
      root.classList.add('widget');
      root.innerHTML = `<div class="widget-head"><span class="dot" aria-hidden="true"></span><h4>Transition table satırını kendin çıkar (${type})</h4></div><div class="widget-body">
        <p>Bir geçiş seç. Doğruluk tablosunun her satırını tek tek deneyip işe yarayanları bulalım.</p>
        <div class="mcq" role="group" aria-label="Geçiş">${[[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b], i) => `<button type="button" data-a="${a}" data-b="${b}" aria-pressed="${i === 0}">${a} → ${b}</button>`).join('')}</div>
        <div class="wout" aria-live="polite"></div></div>`;
      const out = root.querySelector('.wout');
      const show = (q, qn) => {
        const oks = f.rows.filter(r => f.next(q, r) === qn), res = need(type, q, qn);
        const rows = f.rows.map((r, i) => {
          const got = f.next(q, r), ok = got === qn;
          return `<tr class="${ok ? 'hit' : ''}">${r.map(x => `<td>${x}</td>`).join('')}<td class="out">${got === 'X' ? 'Unwanted' : got}</td><td class="txt">${ok ? '<b class="yes">✓ olur</b>' : '<span class="no">✗ olmaz</span>'}</td><td class="txt help">${esc(f.why[i])}</td></tr>`;
        }).join('');
        const parts = f.pins.map((p, i) => {
          const vals = [...new Set(oks.map(r => r[i]))];
          return vals.length > 1 ? `<b>${p}</b> iki satırda farklı (0 da olur 1 de) → <b>${p} = X</b>` : `<b>${p}</b> ${oks.length > 1 ? 'iki satırda da' : 'tek satırda'} ${vals[0]} → <b>${p} = ${vals[0]}</b>`;
        });
        out.innerHTML = `<p>Şu an <b>Q = ${q}</b>, clock'tan sonra <b>Q<sup>+</sup> = ${qn}</b> istiyoruz.</p><div class="table-wrap"><table class="tt"><thead><tr>${f.pins.map(p => `<th>${p}</th>`).join('')}<th class="out">Q<sup>+</sup></th><th>İstediğimiz mi?</th><th class="help">Neden</th></tr></thead><tbody>${rows}</tbody></table></div><p>${parts.join('<br>')}</p><p class="result">Q: ${q} → ${qn} için ${f.pins.map((p, i) => `${p} = ${res[i]}`).join(', ')}</p>`;
      };
      root.querySelectorAll('.mcq button').forEach(b => b.addEventListener('click', () => {
        root.querySelectorAll('.mcq button').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
        show(+b.dataset.a, +b.dataset.b);
      }));
      show(0, 0);
    });
  }

  /* ================= Dönüşüm devreleri ================= */
  function initConversions() {
    // JK'nın içi: RS + iki AND
    const ji = $('c-jkin');
    if (ji) {
      const s = Sketch();
      s.vline(330, 60, 158, 'Q'); s.vline(350, 22, 120, 'nQ');
      s.path('M40 69H120', 'J'); s.path('M40 111H120', 'K');
      s.path('M350 22H90V51H120', 'nQ'); s.path('M330 158H90V129H120', 'Q');
      const a = s.and(120, 60), b = s.and(120, 120);
      s.path(`M${a} 60H220`, 'S'); s.path(`M${b} 120H220`, 'R');
      s.path('M190 90H220');
      s.hline(60, 300, 390, 'Q'); s.hline(120, 300, 390, 'nQ');
      s.dot(330, 60); s.dot(350, 120);
      s.ff(220, 35, 80, 110, [['S', 60], ['R', 120]], 90, [['Q', 60], ["Q'", 120]]);
      s.text(16, 75, 'J'); s.text(16, 117, 'K'); s.text(396, 66, 'Q'); s.text(396, 126, sx("Q'"));
      s.text(162, 50, sx("J·Q'"), 'tag'); s.text(162, 139, 'K·Q', 'tag'); s.text(162, 86, 'CLK', 'tag');
      s.val(360, 52, 'Q'); s.val(366, 112, 'nQ');
      ji.innerHTML = shell("JK'nın içi: RS flip-flop + iki AND", `<div class="circuit-svg"><svg viewBox="0 0 430 180" role="img" aria-label="J ile Q'nun tersi AND'lenip S'ye, K ile Q AND'lenip R'ye giriyor">${s.html()}</svg></div>`);
      bindSeq(ji, {
        inputs: ['J', 'K'], initEnv: { J: 1, K: 1 }, init: { Q: 0 },
        wires: (e, st) => ({ nQ: not(st.Q), S: e.J & not(st.Q), R: e.K & st.Q }),
        next: (e, st) => ({ Q: FF.JK.next(st.Q, [e.J, e.K]) }),
        note: (e, st, ev) => {
          const S = e.J & not(st.Q), R = e.K & st.Q;
          return (ev.kind === 'clock' ? `Clock geldi. <b>Q: ${ev.prev.Q} → ${st.Q}</b>. ` : '') + `Şimdi ${M("S = J·Q'")} = ${S}, ${M('R = K·Q')} = ${R}. Sıradaki kenarda ${S ? 'set olacak (Q = 1)' : R ? 'reset olacak (Q = 0)' : 'Q korunacak'}.`;
        }
      });
    }
    // JK → D, RS → D, JK → T
    const conv = (id, title, kind, aria) => {
      const root = $(id); if (!root) return;
      const s = Sketch(), tog = kind === 'JKT', inp = tog ? 'T' : 'D', rs = kind === 'RSD';
      const a = rs ? 'S' : 'J', b = rs ? 'R' : 'K';
      s.rect(62, 14, 260, 152, 'dashbox');
      s.path('M30 50H190', inp); s.dot(100, 50);
      if (tog) s.path('M100 50V130H190', 'T');
      else { s.path('M100 50V130H118', 'D'); const e = s.not(118, 130); s.path(`M${e} 130H190`, 'nD'); }
      s.path('M172 90H190');
      s.path('M280 50H360', 'Q'); s.path('M280 130H360', 'nQ');
      s.ff(190, 30, 90, 120, [[a, 50], [b, 130]], 90, [['Q', 50], ["Q'", 130]]);
      s.text(10, 56, inp); s.text(366, 56, 'Q'); s.text(366, 136, sx("Q'")); s.text(144, 94, 'CLK', 'tag');
      s.val(168, 42, 'a'); s.val(168, 122, 'b'); s.val(330, 42, 'Q'); s.val(330, 122, 'nQ');
      root.innerHTML = shell(title, `<div class="circuit-svg"><svg viewBox="0 0 400 180" role="img" aria-label="${aria}">${s.html()}</svg></div>`);
      bindSeq(root, {
        inputs: [inp], init: { Q: 0 },
        wires: (e, st) => { const x = e[inp]; return { nD: not(x), nQ: not(st.Q), a: x, b: tog ? x : not(x) }; },
        next: (e, st) => ({ Q: tog ? FF.T.next(st.Q, [e.T]) : e.D }),
        note: (e, st, ev) => {
          const x = e[inp], y = tog ? x : not(x);
          const act = tog ? (x ? 'toggle' : 'koru') : (x ? 'set' : 'reset');
          return (ev.kind === 'clock' ? `Clock geldi. <b>Q: ${ev.prev.Q} → ${st.Q}</b>. ` : '') + `${inp} = ${x} → ${a} = ${x}, ${b} = ${y} → ${rs ? 'RS' : 'JK'} tablosunda <b>${act}</b>.`;
        }
      });
    };
    conv('c-jkd', "JK'dan D yapmak", 'JKD', "D doğrudan J'ye, NOT'tan geçip K'ye giriyor");
    conv('c-rsd', "RS'den D yapmak", 'RSD', "D doğrudan S'ye, NOT'tan geçip R'ye giriyor");
    conv('c-jkt', "JK'dan T yapmak", 'JKT', "T hem J'ye hem K'ye giriyor");
  }

  /* ================= Dalga çizimi ================= */
  function wavePath(vals, x0, w, yHi, yLo) {
    let d = '', prev = null;
    vals.forEach((v, i) => {
      const x = x0 + i * w, y = v ? yHi : yLo;
      d += prev === null ? `M${x} ${y}` : `V${y}`;
      d += `H${x + w}`; prev = v;
    });
    return d;
  }
  /* Zaman çizelgesi: Q ve Q⁺ aynı kablo */
  function drawTimeline() {
    const svg = $('svg-qq'); if (!svg) return;
    const D = [1, 1, 0, 0, 1, 1], Q = [0, 1, 1, 0, 0, 1], clk = [0, 1, 0, 1, 0, 1], X0 = 70, W = 70;
    let h = '';
    [1, 3, 5].forEach((k, i) => { h += `<path class="dash" d="M${X0 + k * W} 10V150"/><text class="tag" x="${X0 + k * W}" y="166" text-anchor="middle">${i + 1}. kenar</text>`; });
    h += `<text class="lbl" x="4" y="38">CLK</text><path class="tw" d="${wavePath(clk, X0, W, 18, 42)}"/>`;
    h += `<text class="lbl" x="4" y="128">Q</text><path class="tw tw-q" d="${wavePath(Q, X0, W, 106, 130)}"/>`;
    [[0.5, 0], [2, 1], [4, 0], [5.5, 1]].forEach(([k, v]) => { h += `<text class="val" x="${X0 + k * W}" y="98" text-anchor="middle">${v}</text>`; });
    h += `<path class="edge-up" d="M${X0 + W - 34} 72H${X0 + W - 8}"/><path class="edge-up" d="M${X0 + W + 34} 72H${X0 + W + 8}"/>`;
    h += `<text class="lbl" x="${X0 + W - 40}" y="78" text-anchor="end">Q</text><text class="lbl" x="${X0 + W + 40}" y="78">Q<tspan dy="-6" font-size="12">+</tspan></text>`;
    svg.setAttribute('viewBox', '0 0 500 172'); svg.innerHTML = h;
  }

  /* ================= Hocanın JK zamanlama diyagramı ================= */
  const TM = {
    J: [0, 0, 1, 1, 0, 1, 0, 1], K: [1, 0, 1, 0, 1, 1, 0, 0], CLK: [0, 1, 0, 1, 0, 1, 0, 1],
    CLE: [0, 0, 0, 0, 1, 0, 0, 0], PRE: [0, 1, 0, 0, 0, 0, 0, 0]
  };
  const TM_HOCA = [0, 1, 1, 1, 0, 1, 1, 1];
  function solveTiming() {
    let q = 0; const out = [];
    for (let i = 0; i < 8; i++) {
      const j = TM.J[i], k = TM.K[i], prev = q, edge = TM.CLK[i] === 1;   // her yüksek dilim bir yükselen kenarla başlıyor
      const ask = [];
      if (TM.PRE[i]) { q = 1; ask.push('PRE = 1, yani <b>preset aktif</b> → Q zorla 1.', 'Artık clock\'a, J\'ye, K\'ye bakılmaz.'); }
      else if (TM.CLE[i]) { q = 0; ask.push('CLE = 1, yani <b>clear aktif</b> → Q zorla 0.', `CLK = ${TM.CLK[i]} ama fark etmez: clear clock'u beklemez.`); }
      else if (!edge) ask.push('PRE = CLE = 0 → zorlama yok.', `Dilimin başında yükselen kenar yok (CLK = 0) → J = ${j}, K = ${k} olsa da bakılmaz.`, `Q korunur: ${q}${i === 0 ? ' (hoca başlangıcı Q = 0 vermiş)' : ''}.`);
      else {
        q = FF.JK.next(q, [j, k]);
        ask.push('PRE = CLE = 0 → zorlama yok.', 'Dilimin başında <b>yükselen kenar var</b> → J ve K\'ye bak.', `J = ${j}, K = ${k} → ${j && k ? `toggle: Q tersine döner, ${prev} → ${q}` : j ? `set: Q = 1${prev ? ' (zaten 1\'di)' : ''}` : k ? 'reset: Q = 0' : 'koru'}.`);
      }
      out.push({ q, ask });
    }
    return out;
  }
  let slot = 0;
  function renderTiming() {
    const svg = $('tm-svg'); if (!svg) return;
    const res = solveTiming(), W = 58, X0 = 52;
    const rows = ['J', 'K', 'CLK', 'CLE', 'PRE'];
    const H = rows.length * 38;
    let h = `<rect class="slot-hl" x="${X0 + slot * W}" y="0" width="${W}" height="${H + 64}" rx="4"/>`;
    for (let i = 0; i <= 8; i++) h += `<path class="dash" d="M${X0 + i * W} 4V${H + 62}"/>`;
    rows.forEach((r, ri) => {
      const yHi = 10 + ri * 38, yLo = yHi + 22;
      h += `<text class="lbl" x="0" y="${yLo - 2}" style="font-size:15px">${r}</text><path class="tw" d="${wavePath(TM[r], X0, W, yHi, yLo)}"/>`;
      if (r === 'CLK') [1, 3, 5, 7].forEach(i => { const x = X0 + i * W; h += `<path class="edge-up" d="M${x} ${yLo - 2}V${yHi + 4}M${x - 5} ${yHi + 10}L${x} ${yHi + 3}L${x + 5} ${yHi + 10}"/>`; });
    });
    const shown = res.slice(0, slot + 1).map(r => r.q);
    h += `<text class="lbl" x="0" y="${H + 30}" style="font-size:15px">Q<tspan dy="-5" font-size="11">+</tspan></text><path class="tw tw-q" d="${wavePath(shown, X0, W, H + 12, H + 34)}"/>`;
    shown.forEach((v, i) => { h += `<text class="val" x="${X0 + i * W + W / 2}" y="${H + 54}" text-anchor="middle">${v}</text>`; });
    for (let i = 0; i < 8; i++) h += `<text class="tag" x="${X0 + i * W + W / 2}" y="${H + 78}" text-anchor="middle">${i + 1}</text>`;
    svg.setAttribute('viewBox', `0 0 ${X0 + 8 * W + 6} ${H + 84}`);
    svg.innerHTML = h;
    const r = res[slot];
    $('tm-out').innerHTML = `<p><b>${slot + 1}. dilim</b></p><ol class="steps">${r.ask.map(a => `<li>${a}</li>`).join('')}</ol><p class="result">Q<sup>+</sup> = ${r.q}</p>` +
      (slot === 7 ? `<p>Sonuç: ${B(res.map(x => x.q).join(' '))}. Hocanın kırmızıyla yazdığı: ${B(TM_HOCA.join(' '))}. <b class="yes">Aynı.</b></p>` : '');
    $('tm-prev').disabled = slot === 0; $('tm-next').disabled = slot === 7;
  }

  /* ================= State diagram çizimi ================= */
  const RX = 33, RY = 19;
  function edgePath(p, q, bend, cls, key) {
    const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy);
    const c = [(p[0] + q[0]) / 2 - dy / L * bend, (p[1] + q[1]) / 2 + dx / L * bend];
    const rim = (a, pad) => { const ux = c[0] - a[0], uy = c[1] - a[1], t = 1 / Math.hypot(ux / (RX + pad), uy / (RY + pad)); return [a[0] + ux * t, a[1] + uy * t]; };
    const s = rim(p, 1), e = rim(q, 3);
    const ang = Math.atan2(e[1] - c[1], e[0] - c[0]);
    const hd = [0.45, -0.45].map(o => `${(e[0] - 11 * Math.cos(ang + o)).toFixed(1)} ${(e[1] - 11 * Math.sin(ang + o)).toFixed(1)}`);
    const f = a => a.map(v => v.toFixed(1)).join(' ');
    const mid = [(s[0] + 2 * c[0] + e[0]) / 4, (s[1] + 2 * c[1] + e[1]) / 4];
    return { html: `<path class="sd-edge ${cls}" data-e="${key}" d="M${f(s)}Q${f(c)} ${f(e)}M${hd[0]}L${f(e)}L${hd[1]}"/>`, mid };
  }
  const nodeSVG = ([x, y], label) => `<g class="sd-node" data-s="${label}"><ellipse cx="${x}" cy="${y}" rx="${RX}" ry="${RY}"/><text x="${x}" y="${y + 6}" text-anchor="middle">${label}</text></g>`;

  /* ================= Örnek 1: 3 LED ================= */
  const LED = { '100': '010', '010': '001', '001': '110', '110': '100' };
  const ledNext = ([a, b, c]) => [FF.JK.next(a, [c, not(b)]), FF.JK.next(b, [1, 1]), FF.JK.next(c, [not(a), 1])];
  function drawLedDiagram() {
    const P = { '100': [165, 34], '010': [290, 110], '001': [165, 186], '110': [40, 110] };
    let h = '';
    Object.entries(LED).forEach(([a, b]) => { h += edgePath(P[a], P[b], -26, '', a).html; });
    Object.entries(P).forEach(([k, p]) => { h += nodeSVG(p, k); });
    ['L₁', 'L₂', 'L₃'].forEach((l, i) => {
      const x = 385 + i * 45;
      h += `<circle class="lamp red" data-n="Q${i + 1}" cx="${x}" cy="105" r="15"/><text class="lbl" x="${x}" y="76" text-anchor="middle">${l}</text><text class="val" x="${x}" y="146" text-anchor="middle" data-v="Q${i + 1}"></text>`;
    });
    return `<svg viewBox="0 0 510 215" role="img" aria-label="Dört durumlu state diagram: 100, 010, 001, 110 ve yeniden 100. Sağda üç LED.">${h}</svg>`;
  }
  function drawLedCircuit() {
    const s = Sketch(), J = 112, C = 135, KY = 158;
    // dikey hatlar
    s.vline(85, 25, J, 'nQ1'); s.vline(675, 25, KY, 'nQ1');
    s.vline(245, 50, 290, 'Q3'); s.vline(520, 50, J, 'Q3');
    s.vline(70, KY, 215, 'one'); s.vline(310, J, 215, 'one');
    s.vline(100, C, 250, 'clk'); s.vline(325, C, 250, 'clk'); s.vline(540, C, 250, 'clk');
    s.vline(465, J, 290, 'Q2'); s.vline(715, J, 290, 'Q1');
    // yatay hatlar (dikeylerin üstünden atlar)
    s.hline(25, 85, 675, 'nQ1'); s.hline(J, 85, 130, 'nQ1'); s.hline(KY, 650, 675, 'nQ1');
    s.hline(J, 210, 245, 'Q3'); s.hline(50, 245, 520, 'Q3'); s.hline(J, 520, 570, 'Q3');
    s.hline(KY, 40, 130, 'one'); s.hline(215, 70, 310, 'one'); s.hline(J, 310, 350, 'one'); s.hline(KY, 310, 350, 'one');
    s.hline(250, 40, 540, 'clk'); s.hline(C, 100, 120, 'clk'); s.hline(C, 325, 340, 'clk'); s.hline(C, 540, 560, 'clk');
    s.hline(J, 430, 465, 'Q2'); s.hline(KY, 430, 570, 'nQ2'); s.hline(J, 650, 715, 'Q1');
    [[70, KY], [310, KY], [100, 250], [325, 250], [245, J]].forEach(([x, y]) => s.dot(x, y));
    [[130, 3], [350, 2], [570, 1]].forEach(([x, i]) => s.ff(x, 90, 80, 90, [['J' + i, J], ['K' + i, KY]], C, [['Q' + i, J], [`Q${i}'`, KY]], true));
    [[245, 3], [465, 2], [715, 1]].forEach(([x, i]) => {
      s.raw(`<path class="lamp red" data-n="Q${i}" d="M${x - 12} 290H${x + 12}L${x} 310Z"/><path class="g-line" d="M${x - 12} 311H${x + 12}"/><path class="g-line thin" d="M${x + 18} 294l12 -7m-5 0h5v5M${x + 18} 304l12 -7m-5 0h5v5"/>`);
      s.raw(`<path class="g-line thin" d="M${x} 311V322l6 3l-12 6l12 6l-12 6l12 6l-6 3V364M${x - 12} 364H${x + 12}M${x - 7} 369H${x + 7}M${x - 3} 374H${x + 3}"/>`);
      s.text(x - 20, 308, 'L' + SUBD[i], 'tag', 'text-anchor="end"'); s.text(x - 14, 342, 'R' + SUBD[i], 'tag', 'text-anchor="end"');
    });
    s.text(14, 164, '1'); s.text(0, 184, '(+Vcc)', 'tag'); s.text(0, 255, 'CLK', 'tag');
    s.text(360, 18, sx("Q1' → J3"), 'tag'); s.text(370, 43, 'Q₃ → J₁', 'tag'); s.text(476, 178, sx("Q2' → K1"), 'tag');
    return `<svg viewBox="0 0 750 385" class="wide" role="img" aria-label="Üç JK flip-flop. J3'e Q1'in tersi, J1'e Q3, K1'e Q2'nin tersi bağlı. J2, K2 ve K3 sabit 1. Q çıkışları LED'leri sürüyor.">${s.html()}</svg>`;
  }
  const bits = (s, n) => [...bin(s, n)].map(Number);
  const WIRES = '<p class="wire-legend"><b>Bakır</b> kablo = 1, gri kablo = 0.</p>', NO_WIRES = '<p class="wire-legend" hidden></p>';
  function ledSim(root, title, svg, legend) {
    if (!root) return;
    root.innerHTML = shell(title, `<div class="circuit-svg">${svg}</div>`, false, legend);
    const toSt = x => { const [a, b, c] = bits(x, 3); return { Q1: a, Q2: b, Q3: c }; };
    const key = st => `${st.Q1}${st.Q2}${st.Q3}`;
    bindSeq(root, {
      init: toSt(4), auto: 500, setState: toSt,
      starts: [[4, '100'], [2, '010'], [1, '001'], [6, '110'], [0, '000 (kullanılmayan)'], [3, '011 (kullanılmayan)'], [5, '101 (kullanılmayan)'], [7, '111 (kullanılmayan)']],
      wires: (e, st) => ({ nQ1: not(st.Q1), nQ2: not(st.Q2), one: 1 }),
      next: (e, st) => { const [a, b, c] = ledNext([st.Q1, st.Q2, st.Q3]); return { Q1: a, Q2: b, Q3: c }; },
      note: (e, st, ev) => {
        const jk = [[st.Q3, not(st.Q2)], [1, 1], [not(st.Q1), 1]], nx = ledNext([st.Q1, st.Q2, st.Q3]);
        const act = ([j, k]) => (j && k ? 'toggle' : j ? 'set' : k ? 'reset' : 'koru');
        return (ev.kind === 'clock' ? `Clock geldi: <b>${key(ev.prev)} → ${key(st)}</b>. ` : '') + (LED[key(st)] ? '' : 'Bu durum döngüde yok. ') +
          `Şu an Q₁Q₂Q₃ = <b>${key(st)}</b>. ` + jk.map((v, i) => `J${SUBD[i + 1]}K${SUBD[i + 1]} = ${v.join('')} (${act(v)})`).join(', ') + `. Sıradaki: <b>${nx.join('')}</b>.`;
      },
      onRender: (e, st) => {
        const k = key(st);
        root.querySelectorAll('.sd-node').forEach(n => n.classList.toggle('on', n.dataset.s === k));
        root.querySelectorAll('.sd-edge').forEach(n => n.classList.toggle('on', n.dataset.e === k));
      }
    });
  }

  /* ================= Tablo adımlayıcı ================= */
  function stepper(id, { group, head, rows, explain, start = 0, outAt }) {
    const root = $(id); if (!root) return;
    let cur = start;
    root.innerHTML = `<div class="controls"><button class="btn ghost" type="button">Önceki satır</button><button class="btn" type="button">Sonraki satır</button></div><div class="wout" aria-live="polite"></div>
      <div class="table-wrap"><table class="tt pick"><thead>${group || ''}<tr>${head.map((h, i) => `<th class="${outAt.includes(i) ? 'out' : ''}">${fx(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr tabindex="0">${r.map((c, i) => `<td class="${outAt.includes(i) ? 'out' : ''}${String(c) === 'X' ? ' dc' : ''}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    const [prev, next] = root.querySelectorAll('button'), trs = [...root.querySelectorAll('tbody tr')], out = root.querySelector('.wout');
    const show = i => { cur = (i + rows.length) % rows.length; trs.forEach((t, k) => t.classList.toggle('hit', k === cur)); out.innerHTML = explain(cur); };
    prev.addEventListener('click', () => show(cur - 1)); next.addEventListener('click', () => show(cur + 1));
    trs.forEach((t, i) => { t.addEventListener('click', () => show(i)); t.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(i); } }); });
    show(start);
  }
  function initLedTable() {
    const rows = [], info = [];
    for (let s = 0; s < 8; s++) {
      const q = bits(s, 3), t = LED[q.join('')];
      if (!t) { rows.push([...q, 'X', 'X', 'X', 'X', 'X', 'X', 'X', 'X', 'X']); info.push(`<p><b>${q.join('')}</b> durumu state diagram'da yok. Devre buraya hiç gelmeyecek, o yüzden sonraki durum da J ve K'ler de <b>X</b> (don't care).</p>`); continue; }
      const n = [...t].map(Number), jk = q.map((a, i) => need('JK', a, n[i]));
      rows.push([...q, ...n, ...jk.flat()]);
      info.push(`<p>Şu an <b>${q.join('')}</b>. State diagram'daki ok <b>${t}</b>'a gidiyor. Her flip-flop'a ayrı ayrı bak:</p><ul>${q.map((a, i) => `<li>${fx('Q' + (i + 1))}: ${a} → ${n[i]}, JK transition table'dan <b>${fx('J' + (i + 1))} = ${jk[i][0]}, ${fx('K' + (i + 1))} = ${jk[i][1]}</b></li>`).join('')}</ul>`);
    }
    stepper('st-led', {
      group: '<tr class="grp"><th colspan="3">Şu anki durum</th><th colspan="3">Sonraki durum</th><th colspan="6">Flip-flop girişleri</th></tr>',
      head: ['Q1', 'Q2', 'Q3', 'Q1^', 'Q2^', 'Q3^', 'J1', 'K1', 'J2', 'K2', 'J3', 'K3'], outAt: [3, 6, 8, 10], rows, explain: i => info[i], start: 1
    });
  }

  /* ================= Örnek 2: kontrollü sayıcı ================= */
  const cntNext = (s, c) => { const t = s + 1 + c; return t > 6 ? 0 : t; };
  const TERMS = [   // ad, [harfler], fonksiyon
    ['P1', 'Q2 Q1'], ['P2', "Q3' Q2 C"], ['P3', "Q3 Q2' Q1'"], ['P4', "Q3 Q1 C'"], ['P5', "Q2' Q1' C"],
    ['P6', "Q3' Q2' Q1"], ['P7', "Q3' Q2 Q1' C'"], ['P8', "Q3' Q1' C'"], ['P9', "Q2' Q1' C'"], ['P10', "Q3' Q1 C"]
  ].map(([n, l]) => ({ n, lits: l.split(' ') }));
  const litKey = l => (l.endsWith("'") ? 'n' + l.slice(0, -1) : l);
  function cntWires(C, q3, q2, q1) {
    const w = { C, nC: not(C), Q3: q3, nQ3: not(q3), Q2: q2, nQ2: not(q2), Q1: q1, nQ1: not(q1) };
    TERMS.forEach(t => { w[t.n] = t.lits.every(l => w[litKey(l)] === 1) ? 1 : 0; });
    w.D3 = w.P1 | w.P2 | w.P3 | w.P4; w.D2 = w.P4 | w.P5 | w.P6 | w.P7; w.D1 = w.P8 | w.P9 | w.P10;
    return w;
  }
  const SEGP = { a: 'M22 14L28 8H92L98 14L92 20H28Z', g: 'M22 100L28 94H92L98 100L92 106H28Z', d: 'M22 186L28 180H92L98 186L92 192H28Z', f: 'M16 18L22 24V90L16 96L10 90V24Z', b: 'M104 18L110 24V90L104 96L98 90V24Z', e: 'M16 104L22 110V176L16 182L10 176V110Z', c: 'M104 104L110 110V176L104 182L98 176V110Z' };
  const SEGN = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc'];
  const seg7 = tr => `<g transform="${tr}">${Object.entries(SEGP).map(([k, d]) => `<path class="sg" data-g="${k}" d="${d}"/>`).join('')}</g>`;
  function drawCntDiagram() {
    const P = [], cx = 190, cy = 180, R = 140;
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 7; P.push([cx + R * 1.06 * Math.cos(a), cy + R * Math.sin(a)]); }
    let h = '', lab = '';
    const label = ([x, y], t, cls) => { lab += `<text class="sd-lab ${cls}" x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}" text-anchor="middle">${t}</text>`; };
    for (let i = 0; i < 6; i++) {   // C = 0: birer birer, dış halka
      const e = edgePath(P[i], P[i + 1], -20, 'c0', `${i}-0`); h += e.html;
      label([e.mid[0] + (e.mid[0] - cx) * 0.1, e.mid[1] + (e.mid[1] - cy) * 0.1], '0', 'c0');
    }
    const last = edgePath(P[6], P[0], -20, 'c01', '6-x'); h += last.html;
    label([last.mid[0] - 10, last.mid[1] - 12], '0,1', '');
    for (let i = 0; i < 6; i++) {   // C = 1: ikişer ikişer, içeriden
      const e = edgePath(P[i], P[(i + 2) % 7], 14, 'c1', `${i}-1`); h += e.html;
      label([e.mid[0] + (cx - e.mid[0]) * 0.17, e.mid[1] + (cy - e.mid[1]) * 0.17], '1', 'c1');
    }
    P.forEach((p, i) => { h += nodeSVG(p, bin(i, 3)); });
    h += lab + seg7('translate(405 110) scale(.62)') + '<text class="tag" x="442" y="255" text-anchor="middle">ondalık</text>';
    return `<svg viewBox="0 0 500 360" role="img" aria-label="Yedi durumlu state diagram. C = 0 okları 000'dan 110'a birer birer, C = 1 okları ikişer ikişer ilerliyor. 110'dan her iki durumda 000'a dönülüyor.">${h}</svg>`;
  }
  function drawCntCircuit() {
    const s = Sketch();
    const X = { C: 34, nC: 62, Q1: 95, nQ1: 121, Q2: 147, nQ2: 173, Q3: 199, nQ3: 225 };
    const Y0 = 190, PITCH = 52, yP = i => Y0 + i * PITCH, bottom = yP(9) + 26;
    const orY = [(yP(0) + yP(3)) / 2, (yP(3) + yP(6)) / 2, yP(8)];           // D3, D2, D1
    const ffX = 610, ffW = 84, qn = 44;
    // geri besleme: Q çıkışlarından üstten dolaşıp sol hatlara
    const loops = [['Q1', 20, 846, 2, 0], ['nQ1', 34, 830, 2, 1], ['Q2', 48, 814, 1, 0], ['nQ2', 62, 798, 1, 1], ['Q3', 76, 782, 0, 0], ['nQ3', 90, 766, 0, 1]];
    s.vline(580, orY[0] + 22, bottom + 44, 'clk');
    loops.forEach(([k, y, xr, f, inv]) => { s.vline(xr, y, orY[f] + inv * qn, k); s.path(`M${xr} ${y}H${X[k]}V${bottom}`, k); });
    loops.forEach(([k, , xr, f, inv]) => s.hline(orY[f] + inv * qn, ffX + ffW, xr, k));
    // C ve tersi
    s.path(`M8 132H34V${bottom}`, 'C'); s.path('M34 132H62V140', 'C'); s.dot(34, 132);
    const ny = s.notDown(62, 140); s.path(`M62 ${ny}V${bottom}`, 'nC');
    // AND kapıları
    const andX = 268, tip = 306;
    TERMS.forEach((t, i) => {
      const y = yP(i), n = t.lits.length, gap = n === 2 ? 16 : n === 3 ? 12 : 9;
      t.lits.forEach((l, k) => { const yy = y + (k - (n - 1) / 2) * gap, key = litKey(l); s.path(`M${X[key]} ${yy}H${andX}`, key); s.dot(X[key], yy); });
      s.and(andX, y, 40);
      s.text(tip + 6, y - 6, sx(t.lits.join(' ')), 'tag');   // boşluk: yan yana üst çizgiler birleşmesin
    });
    // OR'lara bağlantı
    const link = (i, vx, yIn) => s.path(`M${tip + 2} ${yP(i)}H${vx}V${yIn}H478`, 'P' + (i + 1));
    const [a, b, c] = orY;
    link(0, 440, a - 18); link(1, 424, a - 6); link(2, 424, a + 6); link(3, 440, a + 18);
    s.path(`M440 ${yP(3)}V${b - 18}H478`, 'P4'); s.dot(440, yP(3));
    link(4, 424, b - 6); link(5, 424, b + 6); link(6, 440, b + 18);
    link(7, 440, c - 12); link(8, 424, c); link(9, 440, c + 12);
    orY.forEach((y, i) => {
      const d = 'D' + (3 - i), tipO = s.or(470, y, i === 2 ? 46 : 54);
      s.hline(y, tipO, ffX, d); s.hline(y + 22, 580, ffX, 'clk'); if (i < 2) s.dot(580, y + 22);
      s.ff(ffX, y - 24, ffW, 92, [[d, y]], y + 22, [['Q' + (3 - i), y], [`Q${3 - i}'`, y + qn]]);
      s.text(540, y - 7, 'D' + SUBD[3 - i], 'tag'); s.val(562, y - 7, d);
      const lx = ffX + ffW + 26; s.path(`M${lx} ${y}V${y - 22}`, 'Q' + (3 - i)); s.dot(lx, y);
      s.raw(`<circle class="lamp red" data-n="Q${3 - i}" cx="${lx}" cy="${y - 32}" r="10"/>`); s.text(lx + 15, y - 28, 'L' + SUBD[3 - i], 'tag');
    });
    s.path(`M34 ${bottom + 44}H580`, 'clk'); s.text(0, bottom + 49, 'CLK', 'tag'); s.text(0, 122, 'C', 'lbl');
    Object.entries(X).forEach(([k, x]) => s.text(x, bottom + 18, sx(k[0] === 'n' ? k.slice(1) + "'" : k), 'rail', 'text-anchor="middle"'));
    return `<svg viewBox="0 0 860 ${bottom + 60}" class="wide xl" role="img" aria-label="Sayıcının tam devresi: solda C, Q1, Q2, Q3 ve tersleri dikey hat olarak iniyor, on AND kapısı, üç OR kapısı ve üç D flip-flop. Çıkışlar üstten dolaşıp sol hatlara dönüyor.">${s.html()}</svg>`;
  }
  function cntSim(root, title, svg, legend) {
    if (!root) return;
    root.innerHTML = shell(title, `<div class="circuit-svg">${svg}</div>`, true, legend);
    const toSt = x => ({ Q3: x >> 2, Q2: (x >> 1) & 1, Q1: x & 1 });
    const num = st => st.Q3 * 4 + st.Q2 * 2 + st.Q1;
    const nx = (e, st) => { const w = cntWires(e.C, st.Q3, st.Q2, st.Q1); return w.D3 * 4 + w.D2 * 2 + w.D1; };
    bindSeq(root, {
      inputs: ['C'], init: toSt(0), auto: 900, setState: toSt,
      starts: [0, 1, 2, 3, 4, 5, 6, 7].map(x => [x, `${bin(x, 3)} (${x})${x === 7 ? ' kullanılmayan' : ''}`]),
      wires: (e, st) => cntWires(e.C, st.Q3, st.Q2, st.Q1),
      next: (e, st) => toSt(nx(e, st)),
      note: (e, st, ev) => {
        const s = num(st), n = nx(e, st);
        return (ev.kind === 'clock' ? `Clock geldi: <b>${num(ev.prev)} → ${s}</b>. ` : '') + `C = ${e.C} (${e.C ? 'ikişer' : 'birer'} say). Şu an <b>${bin(s, 3)}</b>. D₃D₂D₁ = <b>${bin(n, 3)}</b>, yani sıradaki kenarda ${n} olacak.` +
          (s === 7 ? ' 111 döngüde yok, ama devre buradan da döngüye giriyor.' : s + 1 + e.C > 6 ? ' 6\'yı aştığı için başa dönüyor.' : '');
      },
      onRender: (e, st) => {
        const s = num(st);
        root.querySelectorAll('.sd-node').forEach(n => n.classList.toggle('on', n.dataset.s === bin(s, 3)));
        root.querySelectorAll('.sd-edge').forEach(n => n.classList.toggle('on', n.dataset.e === (s === 6 ? '6-x' : `${s}-${e.C}`)));
        root.querySelectorAll('.sg').forEach(g => g.classList.toggle('hi', SEGN[s].includes(g.dataset.g)));
      }
    });
  }
  function initCntTable() {
    const rows = [], info = [];
    for (let m = 0; m < 16; m++) {
      const s = m >> 1, c = m & 1, q = bits(s, 3);
      if (s === 7) { rows.push([...q, c, 'X', 'X', 'X', 'X', 'X', 'X']); info.push('<p>Sayıcı 6\'da başa dönüyor, 7 (111) hiç gelmez → hepsi <b>X</b>.</p>'); continue; }
      const t = cntNext(s, c), n = bits(t, 3), raw = s + 1 + c;
      rows.push([...q, c, ...n, ...n]);
      info.push(`<p>Şu an <b>${q.join('')} = ${s}</b>, C = ${c} → ${c ? '2' : '1'} ekle: ${s} + ${1 + c} = ${raw}${raw > 6 ? `. <b>6'yı aştı</b>, başa dön: 0` : ''}. Sonraki durum <b>${n.join('')} = ${t}</b>.</p><p>D flip-flop'ta D = Q<sup>+</sup>, yani D₃D₂D₁ = <b>${n.join('')}</b>: sonraki durumun aynısı.</p>`);
    }
    stepper('st-cnt', {
      group: '<tr class="grp"><th colspan="3">Şu anki durum</th><th>Giriş</th><th colspan="3">Sonraki durum</th><th colspan="3">FF girişleri</th></tr>',
      head: ['Q3', 'Q2', 'Q1', 'C', 'Q3^', 'Q2^', 'Q1^', 'D3', 'D2', 'D1'], outAt: [3, 4, 7], rows, explain: i => info[i]
    });
  }

  /* ================= Sabit K-map'ler ================= */
  const list = s => (s || '').split(',').filter(Boolean).map(Number);
  function initMaps() {
    document.querySelectorAll('.kmap9').forEach(el => {
      const names = el.dataset.names.split(','), n = names.length;         // ör. Q1,Q2,Q3
      const toABC = g => g.replace(/([A-Z])(\d?)('?)/g, (all, a, d, t) => { const i = names.indexOf(a + d); return 'ABCD'[i] + t; });
      const values = new Map(); list(el.dataset.ones).forEach(x => values.set(x, 1)); list(el.dataset.dcs).forEach(x => values.set(x, 'X'));
      const groups = (el.dataset.groups || '').split('|').filter(Boolean).map((g, i) => ({ t: g === '1' ? { v: 0, m: (1 << n) - 1 } : K.parseTerm(toABC(g), n), color: K.GROUP_COLORS[i], html: M(g) }));
      const half = n === 3 ? 1 : 2, holder = document.createElement('div');
      el.innerHTML = el.dataset.title ? `<p class="kmap-title">${fx(el.dataset.title)}</p>` : '';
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
  const UNW = 'İstenmeyen durum';
  function quizWave(type, ins, q0) {
    const W = 34, X0 = 46, rows = [['CLK', [0, 1, 0, 1, 0, 1, 0, 1]], ...FF[type].pins.map((p, k) => [p, ins.flatMap(r => [r[k], r[k]])])];
    let h = '';
    [1, 3, 5, 7].forEach((k, i) => { h += `<path class="dash" d="M${X0 + k * W} 4V${rows.length * 36 + 2}"/><text class="tag" x="${X0 + k * W}" y="${rows.length * 36 + 17}" text-anchor="middle">${i + 1}</text>`; });
    rows.forEach(([l, v], r) => { h += `<text class="lbl" x="0" y="${30 + r * 36}" style="font-size:15px">${l}</text><path class="tw" d="${wavePath(v, X0, W, 10 + r * 36, 30 + r * 36)}"/>`; });
    return `<div class="circuit-svg quiz-wave"><svg viewBox="0 0 ${X0 + 8 * W + 8} ${rows.length * 36 + 22}" role="img" aria-label="CLK ve ${FF[type].pins.join(', ')} dalgaları, başlangıçta Q = ${q0}">${h}</svg></div>`;
  }
  const GEN = {
    next() {
      const type = pick(['RS', 'JK', 'JK', 'D', 'T']), f = FF[type], q = rnd(0, 1), r = pick(f.rows), n = f.next(q, r);
      const ans = n === 'X' ? UNW : String(n);
      return { q: `${type} flip-flop, Q = ${B(q)}. ${f.pins.map((p, i) => `${p} = ${B(r[i])}`).join(', ')} iken clock kenarı geliyor. Q<sup>+</sup> nedir?`, options: type === 'RS' ? ['0', '1', UNW] : ['0', '1'], ans, why: f.why[f.rows.indexOf(r)] + '.' };
    },
    trans() {
      const type = pick(['RS', 'JK', 'JK', 'D', 'T']), f = FF[type], q = rnd(0, 1), n = rnd(0, 1);
      const fmt = v => f.pins.map((p, i) => `${p} = ${v[i]}`).join(', ');
      const ans = fmt(need(type, q, n));
      const all = f.pins.length === 2 ? [['0', 'X'], ['1', 'X'], ['X', '0'], ['X', '1'], ['0', '1'], ['1', '0']] : [['0'], ['1'], ['X']];
      const others = all.map(fmt).filter(x => x !== ans).sort(() => Math.random() - 0.5).slice(0, f.pins.length === 2 ? 3 : 2);
      const ok = f.rows.filter(r => f.next(q, r) === n).map(r => r.join(''));
      return { q: `${type} flip-flop'ta Q: ${B(q)} → ${B(n)} geçişi için girişler ne olmalı?`, options: [ans, ...others].sort(), ans, why: `Doğruluk tablosunda bu geçişi yapan ${f.pins.join('')} satırları: ${ok.join(' ve ')}.${ok.length > 1 ? ' İki satırda farklı olan giriş X olur.' : ''}` };
    },
    wave() {
      const type = pick(['JK', 'JK', 'D', 'T']), f = FF[type], q0 = rnd(0, 1), ins = Array.from({ length: 4 }, () => pick(f.rows));
      let q = q0; const seq = ins.map(r => (q = f.next(q, r))), ans = seq.join('');
      return { q: `Yükselen kenarda çalışan ${type} flip-flop, başlangıçta Q = ${B(q0)}. 1, 2, 3 ve 4. kenardan sonraki Q'ları yan yana yaz (ör. 0110).` + quizWave(type, ins, q0), type: 'text', ans,
        why: ins.map((r, i) => `${i + 1}. kenar: ${f.pins.map((p, k) => `${p} = ${r[k]}`).join(', ')} → Q = ${seq[i]}`).join('; ') + '.' };
    },
    conv() {
      const it = pick([
        ["JK flip-flop'u D flip-flop yapmak için K'ye ne bağlanır?", "D'nin tersi", ['D', "D'nin tersi", '1', '0'], "D = 1 → set (J = 1, K = 0), D = 0 → reset (J = 0, K = 1). K hep D'nin tersi."],
        ["JK flip-flop'u T flip-flop yapmak için J ve K'ye ne bağlanır?", "İkisine de T", ["İkisine de T", "J'ye T, K'ye T'nin tersi", "J'ye T, K'ye 0"], 'T = 0 → 00 (koru), T = 1 → 11 (toggle).'],
        ["RS flip-flop'u D flip-flop yapmak için D nereye doğrudan bağlanır?", "S'ye", ["S'ye", "R'ye", "İkisine de"], "D = 1 iken set istiyoruz, S = 1 olmalı. R'ye D'nin tersi gider."],
        ["JK flip-flop'ta J, RS'deki hangi girişin işini yapar?", 'S (set)', ['S (set)', 'R (reset)'], 'J → S, K → R.'],
        ["RS flip-flop'ta S = R = T bağlarsak neden T flip-flop olmaz?", 'T = 1 iken istenmeyen durum olur', ['T = 1 iken istenmeyen durum olur', 'T = 0 iken Q değişir', 'Aslında olur'], "RS'de 11 satırı toggle değil, istenmeyen durumdur."]
      ]);
      return { q: esc(it[0]), options: it[2], ans: it[1], why: it[3] };
    },
    design() {
      const kind = rnd(0, 2);
      if (kind === 0) {
        const N = pick([5, 6, 7, 8, 10, 12, 16]), ans = String(Math.ceil(Math.log2(N)));
        return { q: `0'dan ${{ 4: "4'e", 5: "5'e", 6: "6'ya", 7: "7'ye", 9: "9'a", 11: "11'e", 15: "15'e" }[N - 1]} kadar sayıp başa dönen bir binary counter için en az kaç flip-flop gerekir?`, options: ['2', '3', '4', '5'], ans, why: `En büyük sayı ${N - 1} = ${bin(N - 1, 1)}, yani ${ans} bit. Her bite bir flip-flop.` };
      }
      if (kind === 1) {
        const s = rnd(0, 6), c = rnd(0, 1), n = cntNext(s, c), opts = [...new Set([n, (s + 1) % 7, s, s + 1 + c, 0, 3])].slice(0, 4).map(x => bin(x, 3)).sort();
        return { q: `Hocanın kontrollü sayıcısı (0–6) ${B(bin(s, 3))} durumunda ve C = ${B(c)}. D₃D₂D₁ ne olmalı?`, options: opts, ans: bin(n, 3), why: `${s} + ${1 + c} = ${s + 1 + c}${s + 1 + c > 6 ? ", 6'yı aştığı için 0" : ''}. D flip-flop'ta D = Q⁺ = ${bin(n, 3)}.` };
      }
      const cur = pick(Object.keys(LED)), i = rnd(0, 2), a = +cur[i], b = +LED[cur][i], [j, k] = need('JK', a, b);
      const o = (x, y) => `J = ${x}, K = ${y}`;
      return { q: `3 LED örneğinde durum ${B(cur)} → ${B(LED[cur])}. ${'Q' + SUBD[i + 1]}'in flip-flop'u için J ve K ne olmalı?`, options: [o(0, 'X'), o(1, 'X'), o('X', 0), o('X', 1)], ans: o(j, k), why: `Q${SUBD[i + 1]}: ${a} → ${b}. JK transition table'da bu satır ${o(j, k)}.` };
    }
  };
  let current = null, score = 0, total = 0, answered = false;
  function newQuestion() {
    const topic = $('quiz-topic').value;
    current = GEN[topic === 'all' ? pick(Object.keys(GEN)) : topic](); answered = false;
    $('quiz-q').innerHTML = current.q; $('quiz-fb').innerHTML = '';
    if (current.type === 'text') {
      $('quiz-input').innerHTML = `<div class="controls"><div class="field"><label for="quiz-ans">Cevabın</label><input id="quiz-ans" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" size="10"></div><button class="btn" type="button" id="quiz-check">Kontrol et</button></div>`;
      $('quiz-check').addEventListener('click', () => grade($('quiz-ans').value));
      onEnter(['quiz-ans'], () => grade($('quiz-ans').value));
    } else {
      $('quiz-input').innerHTML = `<div class="mcq">${current.options.map(o => `<button type="button" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
      $('quiz-input').querySelectorAll('button').forEach(b => b.addEventListener('click', () => grade(b.dataset.o, b)));
    }
  }
  function grade(a, btn) {
    if (!current) return;
    const v = btn ? a : String(a).replace(/[\s,.-]/g, '');
    if (!v) { $('quiz-fb').innerHTML = '<div class="feedback no">Önce bir cevap yaz.</div>'; return; }
    const ok = v === current.ans;
    if (!answered) { total++; if (ok) score++; answered = true; }
    $('quiz-score').textContent = `${score} / ${total} doğru`;
    if (btn) $('quiz-input').querySelectorAll('button').forEach(b => {
      b.classList.toggle('right', b.dataset.o === current.ans);
      b.classList.toggle('picked-wrong', b === btn && !ok);
    });
    $('quiz-fb').innerHTML = `<div class="feedback ${ok ? 'ok' : 'no'}"><b>${ok ? 'Doğru!' : 'Olmadı.'}</b> ${ok ? 'Cevap' : 'Doğru cevap'}: ${B(current.ans)}<div class="why">${esc(current.why)}</div></div>`;
  }

  window.Lesson09 = { FF, need, ledNext, cntWires, cntNext, solveTiming, TM_HOCA, GEN };   // sınama için

  document.addEventListener('DOMContentLoaded', () => {
    drawTimeline();
    initBlocks();
    initTrans();
    initConversions();
    renderTiming();
    $('tm-prev').addEventListener('click', () => { if (slot > 0) { slot--; renderTiming(); } });
    $('tm-next').addEventListener('click', () => { if (slot < 7) { slot++; renderTiming(); } });
    ledSim($('c-leddiag'), 'State diagram ve LED\'ler', drawLedDiagram(), NO_WIRES);
    initLedTable();
    ledSim($('c-ledcirc'), 'Devrenin tamamı: clock ver ve LED\'leri izle', drawLedCircuit(), WIRES);
    cntSim($('c-cntdiag'), 'Sayıcının state diagram\'ı', drawCntDiagram(), NO_WIRES);
    initCntTable();
    cntSim($('c-cntcirc'), 'Bağlantıları tamamlanmış sayıcı', drawCntCircuit());
    initMaps();
    $('quiz-new').addEventListener('click', newQuestion);
    $('quiz-topic').addEventListener('change', newQuestion);
    newQuestion();
  });
})();
