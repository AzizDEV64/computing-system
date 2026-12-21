/* Ders 11: Register çeşitleri (SISO, SIPO, PISO, PIPO), halka, parity, parity üreteci, Hamming kodunun yerleşimi */
(function () {
  'use strict';
  const { $, esc, B, bindCircuit } = window.UI;
  const K = window.KMap;
  const SUBD = '₀₁₂₃₄₅₆₇₈₉';
  const not = x => x ^ 1;
  const fx = s => String(s)
    .replace(/([A-Za-z])(\d?)'/g, (_, a, d) => `<span class="ov">${a}${d ? SUBD[+d] : ''}</span>`)
    .replace(/([A-Z])(\d)/g, (_, a, d) => a + SUBD[+d]);
  const M = s => `<span class="m">${fx(s)}</span>`;
  const ones = a => a.reduce((s, b) => s + b, 0);

  /* ================= SVG yardımcı ================= */
  function Sketch() {
    const parts = [];
    const n = k => (k !== undefined ? `data-n="${k}"` : '');
    return {
      path(d, k) { parts.push(`<path class="w" ${n(k)} d="${d}"/>`); },
      dot(x, y) { parts.push(`<circle class="dot" cx="${x}" cy="${y}" r="3.6"/>`); },
      rect(x, y, w, h, cls = 'g') { parts.push(`<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/>`); },
      xor(x, cy, h, bubble) {
        const r = h / 2, a = x + 9;
        parts.push(`<path class="g-line" d="M${x} ${cy - r}Q${x + 13} ${cy} ${x} ${cy + r}"/><path class="g" d="M${a} ${cy - r}Q${a + 38} ${cy - r} ${a + 58} ${cy}Q${a + 38} ${cy + r} ${a} ${cy + r}Q${a + 13} ${cy} ${a} ${cy - r}Z"/>`);
        if (bubble) { parts.push(`<circle class="g" cx="${a + 63}" cy="${cy}" r="5"/>`); return a + 68; }
        return a + 58;
      },
      raw(s) { parts.push(s); },
      text(x, y, t, cls = 'lbl', attrs = '') { parts.push(`<text class="${cls}" x="${x}" y="${y}" ${attrs}>${t}</text>`); },
      val(x, y, key, attrs = '') { parts.push(`<text class="val" x="${x}" y="${y}" data-v="${key}" ${attrs}></text>`); },
      html() { return parts.join(''); }
    };
  }

  /* ================= Register çizimi ================= */
  const NAMES = ['D3', 'D2', 'D1', 'D0'];
  const sub = t => t.replace(/(\d)/g, d => SUBD[+d]);
  function drawReg(kind) {
    const s = Sketch(), mux = kind === 'piso', pin = kind === 'piso' || kind === 'pipo', pout = kind === 'sipo' || kind === 'pipo';
    const X0 = mux ? 120 : 100, STEP = mux ? 150 : 132, FW = 74, TOP = 78, DY = 104, CY = 146, BOT = 192;
    const fx0 = i => X0 + i * STEP;
    const y0 = pout || kind === 'ring' ? 18 : 0;
    // clock
    s.path(`M8 ${BOT}H${fx0(3) - 18}`, 'clk'); s.text(4, BOT - 7, 'Clock', 'tag');
    // seçme hattı (PISO)
    if (mux) { s.path(`M8 52H${fx0(3) - 30}`, 'L'); s.text(4, 45, 'Load', 'tag'); }
    for (let i = 0; i < 4; i++) {
      const x = fx0(i);
      // D girişine giden
      if (mux) {
        const mx = x - 52;
        s.raw(`<path class="g" d="M${mx} ${DY - 24}L${mx + 26} ${DY - 14}V${DY + 14}L${mx} ${DY + 24}Z"/>`);
        s.text(mx + 4, DY + 4, 'MUX', 'tag', 'style="font-size:9px"');
        s.path(`M${mx + 26} ${DY}H${x}`, 'd' + i);
        s.path(`M${mx + 13} 52V${DY - 19}`, 'L'); s.dot(mx + 13, 52);
        s.path(`M${mx - 18} ${BOT + 46}V${DY + 12}H${mx}`, 'in' + i);
        s.text(mx - 18, BOT + 62, sub('IN' + (3 - i)), 'tag', 'text-anchor="middle"');
        const src = i === 0 ? 'sin' : 'q' + (i - 1);
        if (i === 0) { s.path(`M8 ${DY - 10}H${mx}`, 'sin'); s.text(4, DY - 17, 'Seri giriş', 'tag'); }
        else s.path(`M${fx0(i - 1) + FW} ${DY}H${fx0(i - 1) + FW + 14}V${DY - 10}H${mx}`, src);
      } else if (kind === 'pipo') {
        s.path(`M${x - 22} ${BOT + 46}V${DY}H${x}`, 'd' + i);
        s.text(x - 22, BOT + 62, sub(NAMES[i]), 'tag', 'text-anchor="middle"');
      } else if (i === 0) {
        if (kind === 'ring') s.path(`M${fx0(3) + FW} ${DY}H${fx0(3) + FW + 30}V${y0 + 14}H${x - 36}V${DY}H${x}`, 'q3');
        else { s.path(`M8 ${DY}H${x}`, 'sin'); s.text(4, DY - 8, 'Seri giriş', 'tag'); }
      } else s.path(`M${fx0(i - 1) + FW} ${DY}H${x}`, 'q' + (i - 1));
      // clock bağlantısı
      s.path(`M${x - 14} ${BOT}V${CY}H${x}`, 'clk'); s.dot(x - 14, BOT);
      // flip-flop
      s.rect(x, TOP, FW, 92);
      s.text(x + 8, DY + 5, 'D', 'pinl'); s.text(x + FW - 8, DY + 5, 'Q', 'pinl', 'text-anchor="end"');
      s.raw(`<path class="g-line" d="M${x} ${CY - 8}L${x + 11} ${CY}L${x} ${CY + 8}"/>`);
      s.raw(`<circle class="lamp" data-n="q${i}" cx="${x + 46}" cy="${CY}" r="11"/>`); s.val(x + 46, CY + 5, 'q' + i, 'text-anchor="middle"');
      s.text(x + FW / 2, TOP - 7, sub(NAMES[i]), 'lbl', 'text-anchor="middle"');
      // paralel çıkış
      if (pout) {
        const ox = x + FW + 14;
        s.path(`M${x + FW} ${DY}H${ox}V${y0 + 4}`, 'q' + i); s.dot(ox, DY);
        s.text(ox, y0 - 2, sub('Q' + (3 - i)), 'tag', 'text-anchor="middle"');
      }
    }
    const last = fx0(3) + FW;
    if (kind === 'siso' || kind === 'piso') { s.path(`M${last} ${DY}H${last + 54}`, 'q3'); s.text(last + 4, DY - 9, 'Seri çıkış', 'tag'); }
    if (kind === 'ring') s.text(last + 6, DY - 8, 'geri', 'tag');
    const W = last + (kind === 'siso' || kind === 'piso' ? 66 : kind === 'ring' ? 44 : 30), H = pin ? BOT + 70 : BOT + 10;
    const aria = { siso: 'Dört D flip-flop zincir halinde: seri giriş D3\'e, her Q bir sonrakinin D\'sine, son Q seri çıkışa gidiyor.', sipo: 'Dört D flip-flop zincir halinde, her Q ayrıca yukarı çıkıp paralel çıkış oluyor.', piso: 'Her D flip-flop\'un önünde bir MUX var. MUX ya paralel girişi ya da soldaki Q\'yu seçiyor. Son Q seri çıkış.', pipo: 'Dört bağımsız D flip-flop: her biri kendi girişini alıp kendi çıkışını veriyor, clock ortak.', ring: 'Dört D flip-flop zincir halinde, son Q tekrar ilk D\'ye bağlı.' }[kind];
    return `<svg viewBox="0 -${y0 ? 14 : 0} ${W} ${H + (y0 ? 14 : 0)}" class="wide" role="img" aria-label="${aria}">${s.html()}</svg>`;
  }

  /* ================= Dalga çizimi ================= */
  function wave(hist, labels) {
    const W = 46, X0 = 44, n = hist.length;
    let h = '';
    for (let i = 1; i < n; i++) h += `<path class="dash" d="M${X0 + i * W} 4V${(labels.length + 1) * 30 + 2}"/><text class="tag" x="${X0 + i * W}" y="${(labels.length + 1) * 30 + 16}" text-anchor="middle">${i}</text>`;
    let c = `M${X0} 26`;
    for (let i = 1; i < n; i++) c += `H${X0 + i * W}V8H${X0 + i * W + W / 2}V26`;
    c += `H${X0 + n * W}`;
    h += `<text class="lbl" x="0" y="24" style="font-size:13px">CLK</text><path class="tw" d="${c}"/>`;
    labels.forEach((l, r) => {
      const yHi = 38 + r * 30, yLo = yHi + 18;
      let d = '';
      hist.forEach((st, i) => { const y = st[r] ? yHi : yLo; d += (i ? `V${y}` : `M${X0} ${y}`) + `H${X0 + (i + 1) * W}`; });
      h += `<text class="lbl" x="0" y="${yLo - 2}" style="font-size:13px">${sub(l)}</text><path class="tw tw-q" d="${d}"/>`;
    });
    return `<svg viewBox="0 0 ${X0 + Math.max(n, 9) * W + 4} ${(labels.length + 1) * 30 + 22}" role="img" aria-label="Register'ın clock clock değişimi">${h}</svg>`;
  }

  /* ================= Register kutusu ================= */
  const KIND = {
    siso: { title: 'SISO: seri gir, seri çık', demo: [1, 0, 1, 1, 0, 0, 0, 0], inputs: ['sin'] },
    sipo: { title: 'SIPO: seri gir, paralel çık', demo: [1, 0, 1, 1], inputs: ['sin'] },
    piso: { title: 'PISO: paralel gir, seri çık', inputs: ['L', 'in0', 'in1', 'in2', 'in3', 'sin'] },
    pipo: { title: 'PIPO: paralel gir, paralel çık', inputs: ['in0', 'in1', 'in2', 'in3'] },
    ring: { title: 'Halka: son çıkış başa dönüyor', inputs: [] }
  };
  const PIN_NAME = { sin: 'Seri giriş', L: 'Load', in0: 'IN₃', in1: 'IN₂', in2: 'IN₁', in3: 'IN₀' };
  function regBox(root) {
    const kind = root.dataset.reg, cfg = KIND[kind];
    const env = { sin: 0, L: 1, in0: 1, in1: 1, in2: 0, in3: 1 };
    if (kind === 'pipo') Object.assign(env, { in0: 1, in1: 1, in2: 0, in3: 1 });
    if (kind === 'siso' || kind === 'sipo') env.sin = 1;
    let q = kind === 'ring' ? [1, 0, 0, 0] : [0, 0, 0, 0], hist = [q.slice()], timer = null, demoI = -1, last = '';
    root.classList.add('circuit');
    root.innerHTML = `<div class="circuit-head"><h4>${cfg.title}</h4><div class="pins" aria-label="Girişler"></div></div>
      <div class="circuit-svg">${drawReg(kind)}</div>
      <div class="circuit-foot"><div class="seq-ctl"></div><p class="seq-note" aria-live="polite"></p>
      <div class="circuit-svg reg-wave">${''}</div><p class="wire-legend"><b>Bakır</b> kablo = 1, gri kablo = 0. Altta, her clock'tan sonra flip-flop'ların değeri.</p></div>`;
    const pins = root.querySelector('.pins'), ctl = root.querySelector('.seq-ctl'), note = root.querySelector('.seq-note'), wv = root.querySelector('.reg-wave');
    const btns = cfg.inputs.map(k => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'pin';
      b.addEventListener('click', () => { stopDemo(); env[k] ^= 1; last = ''; render(); }); pins.appendChild(b); return [k, b];
    });
    const mk = (cls, t, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = t; b.addEventListener('click', fn); ctl.appendChild(b); return b; };
    const step = () => {
      const prev = q.slice();
      if (kind === 'pipo' || (kind === 'piso' && env.L)) q = [env.in0, env.in1, env.in2, env.in3];
      else if (kind === 'ring') q = [q[3], q[0], q[1], q[2]];
      else q = [env.sin, q[0], q[1], q[2]];
      hist.push(q.slice()); if (hist.length > 10) hist.shift();
      if (kind === 'pipo' || (kind === 'piso' && env.L)) last = `Clock geldi: dört giriş <b>aynı anda</b> yüklendi. Register: <b>${q.join('')}</b>.`;
      else if (kind === 'ring') last = `Clock geldi: herkes bir sağa kaydı, D₀'daki ${prev[3]} başa (D₃'e) döndü. Register: <b>${q.join('')}</b> = ${parseInt(q.join(''), 2)}.`;
      else last = `Clock geldi: seri girişteki <b>${env.sin}</b> D₃'e girdi, diğer bitler bir sağa kaydı${prev[3] !== undefined && kind !== 'sipo' ? `, D₀'daki ${prev[3]} dışarı çıktı` : ''}. Register: <b>${q.join('')}</b>.`;
      render();
    };
    const stopDemo = () => { if (timer) { clearInterval(timer); timer = null; } demoI = -1; };
    mk('btn', 'Clock ver', () => { stopDemo(); step(); });
    if (cfg.demo) mk('btn ghost', 'Hocanın örneğini oynat', () => {
      stopDemo(); q = [0, 0, 0, 0]; hist = [q.slice()]; demoI = 0;
      last = 'Register 0000\'dan başlıyor. 1101 yazılacak: bitler 1, 0, 1, 1 sırasıyla girecek.'; render();
      timer = setInterval(() => {
        if (demoI >= cfg.demo.length) { stopDemo(); render(); return; }
        env.sin = cfg.demo[demoI++]; step();
        if (kind === 'siso' && demoI === 4) last += ' <b>4. clock: yazma bitti</b>, register 1101 tutuyor. Mesajın ilk biti (1) şimdi D₀\'da, yani seri çıkışta.';
        if (kind === 'siso' && demoI === 8) last += ' <b>8. clock: son bit de dışarı itildi, okuma bitti.</b> Çıkışta sırayla 1, 0, 1, 1 göründü.';
        if (kind === 'sipo' && demoI === 4) last += ' <b>4. clock: 1101 yazıldı ve Q₃Q₂Q₁Q₀\'dan hemen okunabilir.</b>';
        render();
      }, 900);
    });
    mk('btn ghost', kind === 'ring' ? 'Başa al (1000)' : 'Sıfırla', () => { stopDemo(); q = kind === 'ring' ? [1, 0, 0, 0] : [0, 0, 0, 0]; hist = [q.slice()]; last = ''; render(); });
    function render() {
      const v = { clk: 0, sin: env.sin, L: env.L };
      for (let i = 0; i < 4; i++) { v['q' + i] = q[i]; v['in' + i] = env['in' + i]; v['d' + i] = kind === 'piso' ? (env.L ? env['in' + i] : i ? q[i - 1] : env.sin) : env['in' + i]; }
      btns.forEach(([k, b]) => { b.setAttribute('aria-pressed', env[k] ? 'true' : 'false'); b.innerHTML = `<span class="pin-name">${PIN_NAME[k]}</span><span class="pin-val">${env[k]}</span>`; b.setAttribute('aria-label', `${PIN_NAME[k]}: ${env[k]}. Değiştirmek için bas.`); });
      root.querySelectorAll('[data-n]').forEach(el => el.classList.toggle('hi', v[el.dataset.n] === 1));
      root.querySelectorAll('[data-v]').forEach(el => { el.textContent = v[el.dataset.v]; });
      let info = '';
      const outs = hist.slice(1).map(h => h[3]).join(', ');
      if (kind === 'siso') info = `Seri çıkış (D₀) şu an <b>${q[3]}</b>.${outs ? ` Her clock'tan sonra çıkışta görünen: ${outs}.` : ''}`;
      if (kind === 'sipo' || kind === 'pipo') info = `Paralel çıkış Q₃Q₂Q₁Q₀ = <b>${q.join('')}</b>: dört bit aynı anda okunuyor.`;
      if (kind === 'piso') info = env.L ? 'Load = 1: clock gelince IN₃–IN₀ aynı anda yüklenecek.' : `Load = 0: clock gelince bitler bir sağa kayacak. Seri çıkış (D₀) şu an <b>${q[3]}</b>.${outs ? ` Her clock'tan sonra çıkışta görünen: ${outs}.` : ''}`;
      if (kind === 'ring') info = `Register: <b>${q.join('')}</b> = ${parseInt(q.join(''), 2)}.`;
      note.innerHTML = (last ? last + ' ' : '') + info;
      wv.innerHTML = hist.length > 1 ? wave(hist, NAMES) : '<p class="hint" style="margin:0">Clock verdikçe flip-flop\'ların dalgası burada çizilecek.</p>';
    }
    render();
  }

  /* ================= Parity aracı ================= */
  function initParity() {
    const root = $('w-parity'); if (!root) return;
    let data = [1, 0, 1, 1, 0, 1], mode = 'even', recv = null;
    const body = root.querySelector('.widget-body');
    body.innerHTML = `<div class="controls"><div class="field"><span class="lbl">Anlaşma</span><div class="seg" role="group" aria-label="Parity türü"><button type="button" data-v="even" aria-pressed="true">Even parity</button><button type="button" data-v="odd" aria-pressed="false">Odd parity</button></div></div></div>
      <p class="pr-lab">1) Kaynak: mesajın bitlerine basarak değiştir</p><div class="bitrow" id="pr-src"></div>
      <p class="pr-lab">2) Hedef: iletimde bozulan bitlere bas</p><div class="bitrow" id="pr-dst"></div><div class="wout" id="pr-out" aria-live="polite"></div>`;
    const seg = body.querySelectorAll('.seg button');
    seg.forEach(b => b.addEventListener('click', () => { seg.forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false')); mode = b.dataset.v; recv = null; render(); }));
    const pbit = () => (mode === 'even' ? ones(data) % 2 : not(ones(data) % 2));
    function render() {
      const sent = [...data, pbit()];
      if (!recv) recv = sent.slice();
      body.querySelector('#pr-src').innerHTML = sent.map((b, i) => `<button type="button" class="bit${i === sent.length - 1 ? ' pb' : ''}" data-i="${i}" ${i === sent.length - 1 ? 'disabled' : ''} aria-label="${i === sent.length - 1 ? 'Parity biti' : (i + 1) + '. bit'}: ${b}">${b}</button>`).join('') + '<span class="bit-note">← son bit: parity biti</span>';
      body.querySelector('#pr-dst').innerHTML = recv.map((b, i) => `<button type="button" class="bit${i === recv.length - 1 ? ' pb' : ''}${b !== sent[i] ? ' flip' : ''}" data-i="${i}" aria-label="Alınan ${i + 1}. bit: ${b}">${b}</button>`).join('');
      body.querySelectorAll('#pr-src .bit:not(:disabled)').forEach(b => b.addEventListener('click', () => { data[+b.dataset.i] ^= 1; recv = null; render(); }));
      body.querySelectorAll('#pr-dst .bit').forEach(b => b.addEventListener('click', () => { recv[+b.dataset.i] ^= 1; render(); }));
      const flips = recv.filter((b, i) => b !== sent[i]).length, n1 = ones(recv), par = n1 % 2 ? 'odd' : 'even', ok = par === mode;
      const tr = { even: 'even (çift)', odd: 'odd (tek)' };
      body.querySelector('#pr-out').innerHTML = `<p>Mesajda ${ones(data)} tane 1 var. ${mode === 'even' ? 'Toplam çift olsun' : 'Toplam tek olsun'} diye parity biti <b>${pbit()}</b>. Gönderilen: ${B(sent.join(''))}, toplam ${ones(sent)} tane 1.</p>` +
        `<p>Hedefe gelen: ${B(recv.join(''))}, ${n1} tane 1 → <b>${tr[par]}</b>. Anlaşma ${tr[mode]}.</p>` +
        `<p class="result" style="color:var(--${ok ? (flips ? 'bad' : 'ok') : 'ok'})">${ok ? (flips ? `Hata görünmüyor, ama ${flips} bit bozuldu! Çift sayıda bit bozulunca parite değişmez.` : 'Parite tutuyor: hata yok.') : `Parite tutmuyor: hata var! (${flips} bit bozuldu)`}</p>`;
    }
    render();
  }

  /* ================= Parity üreteci devresi ================= */
  function drawGen() {
    const s = Sketch();
    [['M2', 'M₂', 40], ['M1', 'M₁', 62], ['M0', 'M₀', 84]].forEach(([k, l, y], i) => {
      s.path(`M30 ${y}H200`, k); s.text(0, y + 5, l);
      const bx = 90 + i * 22; s.dot(bx, y); s.path(`M${bx} ${y}V${y + 110}H200`, k);
    });
    const t1 = s.xor(190, 62, 64, false); s.path(`M${t1} 62H340`, 'Pe');
    const t2 = s.xor(190, 172, 64, true); s.path(`M${t2} 172H340`, 'Po');
    s.text(346, 67, 'P<tspan dy="4" font-size="11">even</tspan>'); s.text(346, 177, 'P<tspan dy="4" font-size="11">odd</tspan>');
    s.val(300, 54, 'Pe'); s.val(300, 164, 'Po');
    s.text(206, 112, '3 girişli XOR', 'tag'); s.text(206, 222, '3 girişli XNOR', 'tag');
    return `<svg viewBox="0 0 420 240" role="img" aria-label="M2, M1, M0 üç girişli bir XOR kapısına giriyor ve P even çıkıyor. Aynı girişler üç girişli XNOR kapısına giriyor ve P odd çıkıyor.">${s.html()}</svg>`;
  }
  function initGen() {
    const root = $('c-gen'); if (!root) return;
    root.querySelector('.circuit-svg').innerHTML = drawGen();
    bindCircuit(root, ['M2', 'M1', 'M0'], env => { const n = env.M2 + env.M1 + env.M0; return { Pe: n % 2, Po: not(n % 2), n }; }, v => {
      root.querySelector('[data-h="note"]').innerHTML = `Mesajda ${v.n} tane 1 var. P<sub>even</sub> = ${v.Pe} eklenince toplam ${v.n + v.Pe} (çift). P<sub>odd</sub> = ${v.Po} eklenince toplam ${v.n + v.Po} (tek).`;
    });
  }

  /* ================= Hamming yerleşimi ================= */
  const isPow2 = x => (x & (x - 1)) === 0;
  const parityCount = L => { let p = 0; while ((1 << p) < L + p + 1) p++; return p; };
  function layout(data) {
    const out = []; let i = 0, pos = 1;
    while (i < data.length) { if (isPow2(pos)) out.push({ pos, p: true }); else out.push({ pos, b: data[i++] }); pos++; }
    return out;
  }
  function initHamming() {
    const root = $('w-hamming'); if (!root) return;
    const body = root.querySelector('.widget-body');
    body.innerHTML = `<div class="controls"><div class="field"><label for="hm-in">Mesaj (veri bitleri)</label><input id="hm-in" type="text" class="wide" value="110110" autocomplete="off" spellcheck="false" inputmode="numeric"></div>
      <button class="btn ghost" type="button" data-ex="101">101</button><button class="btn ghost" type="button" data-ex="110110">110110</button><button class="btn ghost" type="button" data-ex="111011110101">111011110101</button></div><div class="wout" id="hm-out" aria-live="polite"></div>`;
    const inp = $('hm-in');
    const run = () => {
      const s = inp.value.replace(/\s/g, '');
      if (!/^[01]+$/.test(s) || s.length > 40) { $('hm-out').innerHTML = '<p class="err">Sadece 0 ve 1 yaz (en fazla 40 bit).</p>'; return; }
      const L = s.length, cells = layout([...s]), P = cells.filter(c => c.p).length;
      $('hm-out').innerHTML = `<div class="hm-row">${cells.map(c => `<div class="hm-cell${c.p ? ' p' : ''}"><span class="hm-v">${c.p ? `P${String(c.pos).split('').map(d => SUBD[+d]).join('')}` : c.b}</span><span class="hm-i">${c.pos}</span></div>`).join('')}</div>` +
        `<p>Mesaj ${L} bit. 2'nin kuvveti olan konumlar (${cells.filter(c => c.p).map(c => c.pos).join(', ')}) parity bitlerine ayrıldı, mesaj bitleri kalan kutulara soldan sağa sırayla yerleşti.</p>` +
        `<p class="result">${L} bitlik mesaj → ${P} parity biti → toplam ${L + P} bit</p>`;
    };
    inp.addEventListener('input', run);
    body.querySelectorAll('[data-ex]').forEach(b => b.addEventListener('click', () => { inp.value = b.dataset.ex; run(); }));
    run();
  }
  function initCount() {
    const root = $('w-count'); if (!root) return;
    const body = root.querySelector('.widget-body');
    body.innerHTML = `<div class="controls"><div class="field"><label for="pc-in">Mesaj uzunluğu L</label><input id="pc-in" type="number" min="1" max="2000" value="65"></div>
      <button class="btn ghost" type="button" data-l="65">L = 65</button><button class="btn ghost" type="button" data-l="122">L = 122</button></div><div class="wout" id="pc-out" aria-live="polite"></div>`;
    const run = () => {
      const L = Math.floor(+$('pc-in').value);
      if (!(L >= 1 && L <= 2000)) { $('pc-out').innerHTML = '<p class="err">1 ile 2000 arası bir sayı yaz.</p>'; return; }
      const P = parityCount(L), rows = [];
      for (let p = Math.max(1, P - 2); p <= P; p++) rows.push(`<li>P = ${p}: 2<sup>${p}</sup> = ${1 << p}, L + P + 1 = ${L + p + 1} → ${(1 << p) >= L + p + 1 ? '<b class="yes">yeter</b>' : 'yetmez'}</li>`);
      $('pc-out').innerHTML = `<ul>${rows.join('')}</ul><p class="result">L = ${L} → P = ${P}, toplam ${L + P} bit. Son parity biti P${String(1 << (P - 1)).split('').map(d => SUBD[+d]).join('')}, ${1 << (P - 1)}. konumda.</p>`;
    };
    $('pc-in').addEventListener('input', run);
    body.querySelectorAll('[data-l]').forEach(b => b.addEventListener('click', () => { $('pc-in').value = b.dataset.l; run(); }));
    run();
  }

  /* ================= K-map ================= */
  function initMaps() {
    document.querySelectorAll('.kmap11').forEach(el => {
      const names = el.dataset.names.split(','), n = names.length;
      const toABC = g => g.replace(/([A-Za-z])(\d?)('?)/g, (all, a, d, t) => 'ABCD'[names.indexOf(a + d)] + t);
      const values = new Map(); el.dataset.ones.split(',').forEach(x => values.set(+x, 1));
      const groups = el.dataset.groups.split('|').map((g, i) => ({ t: K.parseTerm(toABC(g), n), color: K.GROUP_COLORS[i], html: M(g) }));
      const holder = document.createElement('div'); el.innerHTML = ''; el.appendChild(holder);
      K.renderKMap(holder, { n, values, groups, showIndex: false, rowLabel: fx(names[0]), colLabel: fx(names.slice(1).join('')) });
      const ul = document.createElement('ul'); ul.className = 'group-list'; ul.innerHTML = groups.map(g => `<li style="--gc:${g.color}">${g.html}</li>`).join(''); el.appendChild(ul);
    });
  }

  /* ================= Test ================= */
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = arr => arr[rnd(0, arr.length - 1)];
  const bits = n => Array.from({ length: n }, () => rnd(0, 1));
  const GEN = {
    tur() {
      const it = pick([
        ['Bitler tek kablodan bit bit giriyor, dört bit aynı anda okunuyor.', 'SIPO'],
        ['Dört bit aynı anda yükleniyor, tek kablodan bit bit okunuyor.', 'PISO'],
        ['Bitler tek kablodan bit bit giriyor ve yine tek kablodan bit bit çıkıyor.', 'SISO'],
        ['Dört bit aynı anda yükleniyor ve aynı anda okunuyor.', 'PIPO'],
        ['Her flip-flop\'un önünde bir MUX var: ya dışarıdan gelen biti ya soldaki flip-flop\'un çıkışını seçiyor.', 'PISO']
      ]);
      return { q: esc(it[0]) + ' Bu hangi register?', options: ['SISO', 'SIPO', 'PISO', 'PIPO'], ans: it[1], why: 'İlk iki harf girişi, son iki harf çıkışı söyler: S = seri (tek kablo, bit bit), P = paralel (her bite bir kablo, aynı anda).' };
    },
    kaydir() {
      const start = bits(4), seq = bits(rnd(1, 3));
      let q = start.slice(); seq.forEach(b => { q = [b, q[0], q[1], q[2]]; });
      const ans = q.join(''), opts = new Set([ans]);
      while (opts.size < 4) opts.add(bits(4).join(''));
      return { q: `Seri girişli 4 bitlik shift register'da D₃D₂D₁D₀ = ${B(start.join(''))}. Seri girişe sırasıyla ${B(seq.join(', '))} verilip her birinde clock geliyor. Register ne olur?`, options: [...opts].sort(), ans, why: 'Her clock\'ta yeni bit D₃\'e girer, diğerleri bir sağa kayar, D₀\'daki bit dışarı çıkar.' };
    },
    clock() {
      const n = pick([4, 8, 16]), k = pick(['siso', 'sipo', 'pipo']);
      const ans = String({ siso: 2 * n, sipo: n, pipo: 1 }[k]);
      const q = { siso: `${n} bitlik SISO register'a ${n} bit yazıp sonra hepsini seri çıkıştan dışarı itmek (register boşalana kadar) kaç clock sürer?`, sipo: `${n} bitlik SIPO register'a ${n} bit yazmak kaç clock sürer?`, pipo: `${n} bitlik PIPO register'a ${n} bit yazmak kaç clock sürer?` }[k];
      return { q, options: [...new Set(['1', String(n), String(2 * n), String(n + 1)])], ans, why: { siso: `Yazmak ${n} clock, sonra bitleri dışarı itmek ${n} clock daha: ${2 * n}. Hocanın 4 bitlik örneğinde 4 + 4 = 8.`, sipo: `Bitler tek kablodan girdiği için her bite bir clock: ${n}. Okuma beklemeden yapılır.`, pipo: 'Bütün bitler aynı anda yüklenir: 1 clock.' }[k] };
    },
    parity() {
      const m = bits(rnd(4, 7)), mode = pick(['even', 'odd']), p = mode === 'even' ? ones(m) % 2 : not(ones(m) % 2);
      return { q: `Mesaj ${B(m.join(''))}, anlaşma <b>${mode} parity</b>. Parity biti ne olmalı?`, options: ['0', '1'], ans: String(p), why: `Mesajda ${ones(m)} tane 1 var. ${mode === 'even' ? 'Toplamı çift' : 'Toplamı tek'} yapmak için parity biti ${p}.` };
    },
    hata() {
      const mode = pick(['even', 'odd']), m = bits(5), sent = [...m, mode === 'even' ? ones(m) % 2 : not(ones(m) % 2)], k = rnd(0, 2), recv = sent.slice(), idx = [];
      while (idx.length < k) { const i = rnd(0, 5); if (!idx.includes(i)) idx.push(i); }
      idx.forEach(i => { recv[i] ^= 1; });
      const ok = (ones(recv) % 2 === 0) === (mode === 'even'), ans = ok ? 'Hata görünmüyor' : 'Hata var';
      return { q: `Anlaşma <b>${mode} parity</b>. Hedefe ${B(recv.join(''))} geldi (son bit parity biti). Alıcı ne der?`, options: ['Hata var', 'Hata görünmüyor'], ans, why: `${ones(recv)} tane 1 var: ${ones(recv) % 2 ? 'tek' : 'çift'}. Anlaşma ${mode === 'even' ? 'çift' : 'tek'}. ${ok ? 'Tutuyor.' : 'Tutmuyor.'}${k === 2 ? ' (Aslında 2 bit bozuldu: parity bunu göremez.)' : ''}` };
    },
    hamming() {
      if (rnd(0, 1)) {
        const L = pick([1, 2, 3, 4, 5, 8, 11, 12, 20, 26, 27, 57, 58, 65, 120, 122]), P = parityCount(L);
        return { q: `Hamming kodunda ${L} bitlik bir mesaja kaç parity biti gerekir?`, options: [...new Set([P - 1, P, P + 1, P + 2].filter(x => x > 0).map(String))], ans: String(P), why: `2^P ≥ L + P + 1 olan en küçük P: 2^${P} = ${1 << P} ≥ ${L + P + 1}.` };
      }
      const pos = rnd(1, 16), ans = isPow2(pos) ? 'Parity biti' : 'Mesaj biti';
      return { q: `Hamming kodunda ${pos}. konumda ne durur?`, options: ['Parity biti', 'Mesaj biti'], ans, why: 'Parity bitleri 2\'nin kuvveti olan konumlarda: 1, 2, 4, 8, 16…' };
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

  window.Lesson11 = { parityCount, layout, GEN };   // sınama için

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-reg]').forEach(regBox);
    initParity(); initGen(); initHamming(); initCount(); initMaps();
    $('quiz-new').addEventListener('click', newQuestion);
    $('quiz-topic').addEventListener('change', newQuestion);
    newQuestion();
  });
})();
