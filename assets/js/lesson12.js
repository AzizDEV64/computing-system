/* Ders 12: Hamming gruplar, kodlama, syndrome, SECDED, checksum */
(function () {
  'use strict';
  const { $, esc, B } = window.UI;
  const SUBD = '₀₁₂₃₄₅₆₇₈₉';
  const sub = n => String(n).split('').map(d => SUBD[+d]).join('');
  const PN = p => `P${sub(p)}`;
  const GEN_EK = { 1: "'in", 2: "'nin", 4: "'ün", 8: "'in", 16: "'nın" };   // P₁'in, P₂'nin…
  const isPow2 = x => x > 0 && (x & (x - 1)) === 0;
  const bin = (x, w) => x.toString(2).padStart(w, '0');
  const sum = a => a.reduce((s, b) => s + b, 0);
  const tekcift = n => (n % 2 ? 'tek' : 'çift');

  /* ================= Hamming çekirdeği ================= */
  const parityCount = L => { let p = 0; while ((1 << p) < L + p + 1) p++; return p; };
  const parities = n => { const r = []; for (let p = 1; p <= n; p *= 2) r.push(p); return r; };
  const members = (p, n) => { const r = []; for (let j = 1; j <= n; j++) if (j & p) r.push(j); return r; };
  // data: [0/1…], odd: true/false, p0: SECDED biti eklensin mi
  function encode(data, odd, withP0) {
    const n = data.length + parityCount(data.length), c = Array(n + 1).fill(0), names = Array(n + 1);
    let di = 0;
    for (let pos = 1; pos <= n; pos++) {
      if (isPow2(pos)) names[pos] = PN(pos);
      else { c[pos] = data[di++]; names[pos] = `D${sub(di)}`; }
    }
    const steps = parities(n).map(p => {
      const dm = members(p, n).filter(j => j !== p), ones = sum(dm.map(j => c[j]));
      c[p] = odd ? 1 - ones % 2 : ones % 2;
      return { p, dm, bits: dm.map(j => c[j]), ones, v: c[p] };
    });
    const bits = c.slice(1);
    let p0 = null;
    if (withP0) { const ones = sum(bits); p0 = { ones, v: odd ? 1 - ones % 2 : ones % 2 }; bits.push(p0.v); names.push('P₀'); }
    return { n, bits, names: names.slice(1), steps, p0 };
  }
  // bits: Hamming kısmı (P₀ hariç), 1'den n'e
  function check(bits, odd) {
    const n = bits.length, b = [0, ...bits];
    let s = 0;
    const rows = parities(n).map(p => {
      const m = members(p, n), ones = sum(m.map(j => b[j])), bad = (ones % 2 === 1) !== odd ? 1 : 0;
      if (bad) s |= p;
      return { p, m, bits: m.map(j => b[j]), ones, bad };
    });
    return { s, rows };
  }

  /* ================= Hücre çizimi ================= */
  function cellRow(names, vals, cls = () => '', btn = false) {
    return `<div class="h12-row">${vals.map((v, i) => {
      const tag = btn ? 'button' : 'div', extra = btn ? ` type="button" data-i="${i}" aria-label="${i + 1}. bit (${names[i]}): ${v}. Bozmak için bas."` : '';
      return `<${tag} class="h12-cell ${names[i][0] === 'P' ? 'p ' : ''}${cls(i)}"${extra}><span class="h12-n">${names[i]}</span><span class="h12-v">${v}</span><span class="h12-i">${names[i] === 'P₀' ? '·' : i + 1}</span></${tag}>`;
    }).join('')}</div>`;
  }
  const parseBits = (s, max) => { s = s.replace(/\s/g, ''); return /^[01]+$/.test(s) && s.length <= max ? [...s].map(Number) : null; };
  const segHtml = (label, opts, cur) => `<div class="field"><span class="lbl">${label}</span><div class="seg" role="group" aria-label="${label}">${opts.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${v === cur}">${t}</button>`).join('')}</div></div>`;
  function bindSeg(root, fn) {
    root.querySelectorAll('.seg').forEach(g => g.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false')); fn(b.dataset.v);
    })));
  }
  const setSeg = (root, v) => root.querySelectorAll('.seg button').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === v ? 'true' : 'false'));

  /* ================= 1) Gruplar tablosu ================= */
  function initGroups() {
    const root = $('w-groups'); if (!root) return;
    const body = root.querySelector('.widget-body'), N = 15, PS = [1, 2, 4, 8];
    let sel = { t: 'p', v: 1 };
    function render() {
      const inRow = p => sel.t === 'p' ? sel.v === p : (sel.v & p) !== 0;
      const inCol = j => sel.t === 'p' ? (j & sel.v) !== 0 : sel.v === j;
      let h = '<div class="table-wrap"><table class="h12-grid"><thead><tr><th scope="row">Konum</th>';
      for (let j = 1; j <= N; j++) h += `<th class="${isPow2(j) ? 'pp ' : ''}${inCol(j) ? 'on' : ''}"><button type="button" data-pos="${j}" aria-pressed="${sel.t === 'pos' && sel.v === j}">${j}</button></th>`;
      h += '</tr><tr><th scope="row">İkili</th>';
      for (let j = 1; j <= N; j++) h += `<td class="bin${inCol(j) ? ' on' : ''}">${bin(j, 4).split('').map((d, k) => `<span class="${sel.t === 'p' && 1 << (3 - k) === sel.v ? 'k' : ''}">${d}</span>`).join('')}</td>`;
      h += '</tr></thead><tbody>';
      PS.slice().reverse().forEach(p => {
        h += `<tr class="${inRow(p) ? 'on' : ''}"><th scope="row"><button type="button" data-p="${p}" aria-pressed="${sel.t === 'p' && sel.v === p}">${PN(p)}</button></th>`;
        for (let j = 1; j <= N; j++) h += `<td class="${(j & p) && inRow(p) && inCol(j) ? 'hit' : ''}">${j & p ? '✱' : ''}</td>`;
        h += '</tr>';
      });
      h += '</tbody></table></div>';
      let txt;
      if (sel.t === 'p') {
        const m = members(sel.v, N);
        txt = `<p>${PN(sel.v)}${GEN_EK[sel.v]} grubu: ikili yazılışında sağdan ${PS.indexOf(sel.v) + 1}. basamağı 1 olan konumlar → <b>${m.join(', ')}</b>, …</p><p class="result">${PN(sel.v)}, bu konumlardaki 1'lerin sayısını anlaşılan pariteye tamamlar.</p>`;
      } else {
        const ps = PS.filter(p => sel.v & p).reverse();
        txt = `<p>${sel.v} = ${B(bin(sel.v, 4))}. 1 olan basamaklar: ${ps.map(PN).join(', ')}.</p><p class="result">${isPow2(sel.v) ? `${sel.v}. konum bir parity biti: ${PN(sel.v)}${GEN_EK[sel.v]} kendisi, sadece kendi grubunda yer alır.` : `${sel.v}. konumdaki veri bitini ${ps.map(PN).join(', ')} kontrol eder.`}</p>`;
      }
      body.innerHTML = h + `<div class="wout" aria-live="polite">${txt}</div>`;
      body.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', () => { sel = { t: 'p', v: +b.dataset.p }; render(); body.querySelector(`[data-p="${b.dataset.p}"]`).focus(); }));
      body.querySelectorAll('[data-pos]').forEach(b => b.addEventListener('click', () => { sel = { t: 'pos', v: +b.dataset.pos }; render(); body.querySelector(`[data-pos="${b.dataset.pos}"]`).focus(); }));
    }
    render();
  }

  /* ================= 2) Kodlayıcı ================= */
  function initEncode() {
    const root = $('w-encode'); if (!root) return;
    const body = root.querySelector('.widget-body');
    let mode = 'odd', p0 = false, focus = 0;
    body.innerHTML = `<div class="controls"><div class="field"><label for="enc-in">Veri bitleri</label><input id="enc-in" type="text" class="wide" value="1101" autocomplete="off" spellcheck="false" inputmode="numeric"></div>
      ${segHtml('Anlaşma', [['even', 'Even'], ['odd', 'Odd']], mode)}
      <label class="check"><input type="checkbox" id="enc-p0"> P₀ ekle (SECDED)</label></div>
      <div class="controls" style="margin-top:.5rem"><span class="lbl">Hocanın örnekleri:</span>
      <button class="btn ghost" type="button" data-ex="1101,odd,0">1101 · odd</button>
      <button class="btn ghost" type="button" data-ex="1101110111101,even,0">13 bit · even</button>
      <button class="btn ghost" type="button" data-ex="101110,even,1">101110 · even · SECDED</button></div>
      <div class="wout" id="enc-out" aria-live="polite"></div>`;
    const inp = $('enc-in'), cb = $('enc-p0');
    bindSeg(body, v => { mode = v; run(); });
    cb.addEventListener('change', () => { p0 = cb.checked; run(); });
    inp.addEventListener('input', () => { focus = 0; run(); });
    body.querySelectorAll('[data-ex]').forEach(b => b.addEventListener('click', () => {
      const [d, m, z] = b.dataset.ex.split(','); inp.value = d; mode = m; p0 = z === '1'; cb.checked = p0; setSeg(body, m); focus = 0; run();
    }));
    function run() {
      const out = $('enc-out'), data = parseBits(inp.value, 26);
      if (!data) { out.innerHTML = '<p class="err">Sadece 0 ve 1 yaz (en fazla 26 bit).</p>'; return; }
      const odd = mode === 'odd', e = encode(data, odd, p0), nst = e.steps.length + (p0 ? 1 : 0);
      if (focus >= nst) focus = 0;
      const isP0 = p0 && focus === e.steps.length, st = e.steps[focus];
      const hl = i => {
        if (isP0) return i < e.n ? 'on' : 'focus';
        const pos = i + 1;
        if (pos === st.p) return 'focus';
        return pos <= e.n && (pos & st.p) ? 'on' : 'dim';
      };
      const line = (s, k) => `<li><button type="button" class="h12-step" data-k="${k}" aria-pressed="${k === focus}"><b>${PN(s.p)}</b>: veri konumları ${s.dm.length ? s.dm.join(', ') : '(yok)'} → ${s.bits.join(', ') || '–'} → ${s.ones} tane 1, ${tekcift(s.ones)} → <b>${PN(s.p)} = ${s.v}</b></button></li>`;
      let list = e.steps.map(line).join('');
      if (p0) list += `<li><button type="button" class="h12-step" data-k="${e.steps.length}" aria-pressed="${isP0}"><b>P₀</b>: ilk ${e.n} bitin hepsi → ${e.p0.ones} tane 1, ${tekcift(e.p0.ones)} → <b>P₀ = ${e.p0.v}</b></button></li>`;
      out.innerHTML = cellRow(e.names, e.bits, hl) +
        `<p class="hint" style="margin:.2rem 0 .4rem">Bir satıra bas: o parity'nin grubu kutularda yanar. ${odd ? 'Odd: grup toplamı tek olmalı.' : 'Even: grup toplamı çift olmalı.'}</p><ol class="h12-steps">${list}</ol>` +
        `<p class="result">Gönderilecek mesaj: ${B(e.bits.join(''))} (${e.bits.length} bit: ${data.length} veri, ${e.steps.length} parity${p0 ? ', 1 P₀' : ''})</p>`;
      out.querySelectorAll('.h12-step').forEach(b => b.addEventListener('click', () => { focus = +b.dataset.k; run(); out.querySelector(`.h12-step[data-k="${focus}"]`).focus(); }));
    }
    run();
  }

  /* ================= 3) Alıcı (Hamming ve SECDED) ================= */
  const DECIDE = [
    ['Hata yok', 'Mesaj sağlam.'],
    ['P₀ bozuk', 'Bozulan P₀\'ın kendisi, veri sağlam.'],
    ['İki hata', 'Düzeltilemez, mesaj yeniden istenir.'],
    ['Tek hata', 'Syndrome\'un gösterdiği bit çevrilir.']
  ];
  const decideIdx = (s, p0ok) => (s ? 2 : 0) + (p0ok ? 0 : 1);
  function initReceiver(id, secded) {
    const root = $(id); if (!root) return;
    const body = root.querySelector('.widget-body');
    let mode = secded ? 'even' : 'odd', flips = new Set(secded ? [] : [4]);
    const ex = secded
      ? [['Tek hata (6. bit)', [5]], ['İki hata (3 ve 5)', [2, 4]], ['P₀ bozuk', ['p0']], ['Hiç bozma', []]]
      : [['Hocanın örneği (5. bit)', [4]], ['İki hata (3 ve 5)', [2, 4]], ['Hiç bozma', []]];
    body.innerHTML = `<div class="controls"><div class="field"><label for="${id}-in">Veri bitleri</label><input id="${id}-in" type="text" class="wide" value="${secded ? '101110' : '1101'}" autocomplete="off" spellcheck="false" inputmode="numeric"></div>
      ${segHtml('Anlaşma', [['even', 'Even'], ['odd', 'Odd']], mode)}</div>
      <div class="wout" id="${id}-out" aria-live="polite"></div>`;
    const inp = $(`${id}-in`);
    bindSeg(body, v => { mode = v; run(); });
    inp.addEventListener('input', () => { flips.clear(); run(); });
    function run() {
      const out = $(`${id}-out`), data = parseBits(inp.value, 11);
      if (!data) { out.innerHTML = '<p class="err">Sadece 0 ve 1 yaz (en fazla 11 bit).</p>'; return; }
      const odd = mode === 'odd', e = encode(data, odd, secded), n = e.n, total = e.bits.length;
      const fl = new Set([...flips].map(x => (x === 'p0' ? total - 1 : x)).filter(i => i < total));
      const recv = e.bits.map((b, i) => (fl.has(i) ? 1 - b : b));
      const c = check(recv.slice(0, n), odd);
      const ham = recv.slice(0, n);
      let h = `<p class="pr-lab">Gönderilen</p>${cellRow(e.names, e.bits)}<p class="pr-lab">Alıcıya gelen: yolda bozmak istediğin bitlere bas</p>${cellRow(e.names, recv, i => (fl.has(i) ? 'bad' : ''), true)}`;
      h += `<div class="controls" style="margin:.5rem 0">${ex.map(([t], k) => `<button class="btn ghost" type="button" data-x="${k}">${t}</button>`).join('')}</div>`;
      h += `<p class="pr-lab">Alıcının hesabı (${odd ? 'her grup tek' : 'her grup çift'} olmalı)</p><ul class="h12-checks">`;
      c.rows.forEach(r => { h += `<li class="${r.bad ? 'no' : 'ok'}"><b>${PN(r.p)}</b> grubu (${r.m.join(', ')}): ${r.bits.join(', ')} → ${r.ones} tane 1, ${tekcift(r.ones)} → ${r.bad ? 'uymuyor' : 'uyuyor'} → <b>${r.bad}</b></li>`; });
      h += '</ul>';
      const ps = c.rows.map(r => r.p).reverse();
      h += `<p class="formula"><span class="m">Syndrome = ${ps.map(PN).join(' ')} = (${c.rows.map(r => r.bad).reverse().join('')})₂ = ${c.s}</span></p>`;
      const real = [...fl].sort((a, b) => a - b).map(i => (i === n ? 'P₀' : `${i + 1}.`));
      const realTxt = real.length ? `Gerçekte bozulan: ${real.join(' ve ')} bit.` : 'Gerçekte hiçbir bit bozulmadı.';
      let verdict, good;
      if (!secded) {
        if (c.s === 0) { verdict = 'Syndrome 0: alıcı "hata yok" der.'; good = fl.size === 0; }
        else if (c.s > n) { verdict = `Syndrome ${c.s}, ama mesajda ${c.s}. konum yok: birden fazla bit bozulmuş olmalı.`; good = true; }
        else {
          const fixed = ham.slice(); fixed[c.s - 1] ^= 1;
          good = fixed.join('') === e.bits.join('');
          verdict = `Alıcı ${c.s}. biti çevirir: ${B(fixed.join(''))}.`;
        }
      } else {
        const ones = sum(recv), p0ok = (ones % 2 === 1) === odd, k = decideIdx(c.s, p0ok);
        h += `<p>P₀ kontrolü: gelen ${total} bitin hepsinde ${ones} tane 1, ${tekcift(ones)} → <b>P₀ ${p0ok ? 'doğru' : 'yanlış'}</b>.</p>`;
        h += `<div class="table-wrap"><table class="data h12-decide"><thead><tr><th></th><th>P₀ doğru</th><th>P₀ yanlış</th></tr></thead><tbody>` +
          [0, 1].map(r => `<tr><th>Syndrome ${r ? '≠' : '='} 0</th>${[0, 1].map(col => { const j = r * 2 + col; return `<td class="${j === k ? 'on' : ''}"><b>${DECIDE[j][0]}</b><br>${DECIDE[j][1]}</td>`; }).join('')}</tr>`).join('') + '</tbody></table></div>';
        if (k === 0) { verdict = 'Alıcı: mesaj sağlam.'; good = fl.size === 0; }
        else if (k === 1) { verdict = 'Alıcı: sadece P₀ bozulmuş, veri bitleri olduğu gibi alınır.'; good = ham.join('') === e.bits.slice(0, n).join(''); }
        else if (k === 2) { verdict = 'Alıcı: iki hata var, düzeltmeye çalışmaz, mesajı yeniden ister.'; good = fl.size === 2; }
        else if (c.s > n) { verdict = `Alıcı: tek hata der ama ${c.s}. konum yok. Üç ya da daha fazla bit bozulmuş olmalı.`; good = true; }
        else {
          const fixed = ham.slice(); fixed[c.s - 1] ^= 1;
          good = fixed.join('') === e.bits.slice(0, n).join('');
          verdict = `Alıcı: tek hata, ${c.s}. biti çevirir: ${B(fixed.join(''))}.`;
        }
      }
      h += `<p class="result">${verdict}</p><p class="h12-truth ${good ? 'ok' : 'no'}">${realTxt} ${good ? 'Alıcının kararı doğru.' : (secded ? 'Alıcı yanıldı: SECDED de üç ve daha fazla hatada yanılabilir.' : 'Alıcı yanıldı! Tek hata varsayımı tutmadı.')}</p>`;
      out.innerHTML = h;
      out.querySelectorAll('button[data-i]').forEach(b => b.addEventListener('click', () => {
        const i = +b.dataset.i, key = secded && i === total - 1 ? 'p0' : i;
        if (flips.has(key)) flips.delete(key); else flips.add(key);
        run(); out.querySelector(`button[data-i="${i}"]`).focus();
      }));
      out.querySelectorAll('[data-x]').forEach(b => b.addEventListener('click', () => { flips = new Set(ex[+b.dataset.x][1]); run(); }));
    }
    run();
  }

  /* ================= 4) Checksum ================= */
  // parçaları topla, taşanı geri ekle (birler tümleyeni toplamı)
  function foldSum(parts, k) {
    const mask = (1 << k) - 1, raw = sum(parts), folds = [];
    let s = raw;
    while (s > mask) { const hi = s >> k, lo = s & mask; folds.push({ lo, hi }); s = lo + hi; }
    return { raw, folds, s };
  }
  function checksum(bits, k) {
    const parts = [];
    for (let i = 0; i < bits.length; i += k) parts.push(parseInt(bits.slice(i, i + k).join(''), 2));
    const f = foldSum(parts, k);
    return { parts, ...f, cs: ~f.s & ((1 << k) - 1) };
  }
  function sumHtml(parts, f, k) {
    let h = `<div class="h12-sum">${parts.map((p, i) => `<span>${i ? '+ ' : '\u2007 '}${bin(p, k)}</span>`).join('')}<span class="line">${bin(f.raw, k).padStart(k + 1, '\u2007')}</span></div>`;
    if (f.folds.length) h += `<p>${f.folds.map(x => `Taşan ${B(bin(x.hi, 1))} sağa eklenir: ${bin(x.lo, k)} + ${x.hi.toString(2)} = ${B(bin(x.lo + x.hi, k))}`).join('. ')}.</p>`;
    else h += '<p>Taşma yok.</p>';
    return h;
  }
  function initChecksum() {
    const root = $('w-checksum'); if (!root) return;
    const body = root.querySelector('.widget-body');
    let k = 4, flips = new Set();
    body.innerHTML = `<div class="controls"><div class="field"><label for="cs-in">Mesaj</label><input id="cs-in" type="text" class="wide" value="10110111" autocomplete="off" spellcheck="false" inputmode="numeric"></div>
      ${segHtml('Parça boyu', [['4', '4 bit'], ['8', '8 bit']], '4')}
      <button class="btn ghost" type="button" id="cs-ex">Hocanın örneği</button></div><div class="wout" id="cs-out" aria-live="polite"></div>`;
    const inp = $('cs-in');
    bindSeg(body, v => { k = +v; flips.clear(); run(); });
    inp.addEventListener('input', () => { flips.clear(); run(); });
    $('cs-ex').addEventListener('click', () => { inp.value = '10110111'; k = 4; setSeg(body, '4'); flips.clear(); run(); });
    function run() {
      const out = $('cs-out'), bits = parseBits(inp.value, 48);
      if (!bits) { out.innerHTML = '<p class="err">Sadece 0 ve 1 yaz (en fazla 48 bit).</p>'; return; }
      if (bits.length % k) { out.innerHTML = `<p class="err">Mesaj ${k} bitlik parçalara tam bölünmeli: uzunluk ${bits.length}, ${k === 4 ? "4'ün" : "8'in"} katı değil.</p>`; return; }
      const c = checksum(bits, k), csBits = [...bin(c.cs, k)].map(Number), sent = [...bits, ...csBits];
      const recv = sent.map((b, i) => (flips.has(i) ? 1 - b : b));
      const r = checksum(recv, k), all = (1 << k) - 1, ok = r.s === all;
      let h = `<p class="pr-lab">Gönderici: ${c.parts.length} parçayı topla</p>${sumHtml(c.parts, c, k)}`;
      h += `<p>Birler tümleyeni: ${bin(c.s, k)} → <b>${bin(c.cs, k)}</b>. Checksum bu.</p>`;
      h += `<p class="pr-lab">Gönderilen (son ${k} bit checksum). Yolda bozmak istediğin bitlere bas:</p><div class="bitrow h12-cs">${recv.map((b, i) => `${i && i % k === 0 ? '<span class="gap"></span>' : ''}<button type="button" class="bit${i >= bits.length ? ' pb' : ''}${flips.has(i) ? ' flip' : ''}" data-i="${i}" aria-label="${i + 1}. bit${i >= bits.length ? ' (checksum)' : ''}: ${b}">${b}</button>`).join('')}</div>`;
      h += `<p class="pr-lab">Alıcı: bütün parçaları checksum dahil topla</p>${sumHtml(r.parts, r, k)}`;
      h += `<p class="result" style="color:var(--${ok ? 'ok' : 'bad'})">Sonuç ${bin(r.s, k)}: ${ok ? `hepsi 1, alıcı "sağlam" der.${flips.size ? ` Ama ${flips.size} bit bozuldu! Bu hata checksum'dan kaçtı.` : ''}` : `hepsi 1 değil, alıcı "bozuldu" der.`}</p>`;
      out.innerHTML = h;
      out.querySelectorAll('.bit').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.i; if (flips.has(i)) flips.delete(i); else flips.add(i); run(); out.querySelector(`.bit[data-i="${i}"]`).focus(); }));
    }
    run();
  }

  /* ================= Test ================= */
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = arr => arr[rnd(0, arr.length - 1)];
  const rbits = n => Array.from({ length: n }, () => rnd(0, 1));
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pset = x => [8, 4, 2, 1].filter(p => x & p).map(PN).join(', ');
  const GEN = {
    grup() {
      const pos = pick([3, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15]), opts = new Set([pset(pos)]);
      while (opts.size < 4) opts.add(pset(rnd(1, 15)));
      return { q: `Hamming kodunda <b>${pos}.</b> konumdaki biti hangi parity bitleri kontrol eder?`, options: shuffle([...opts]), ans: pset(pos), why: `${pos} = ${bin(pos, 4)}. 1 olan basamaklar ${pset(pos)}'e karşılık gelir.` };
    },
    kodla() {
      const d = rbits(4), odd = !!rnd(0, 1), e = encode(d, odd), ans = e.bits.join(''), opts = new Set([ans]);
      while (opts.size < 4) { const w = e.bits.slice(); [0, 1, 3].forEach(i => { if (rnd(0, 1)) w[i] ^= 1; }); opts.add(w.join('')); }
      return { q: `Veri ${B(d.join(''))}, <b>${odd ? 'odd' : 'even'} parity</b>. Hamming kodu (P₁ P₂ D₁ P₄ D₂ D₃ D₄) nedir?`, options: shuffle([...opts]), ans,
        why: e.steps.map(s => `${PN(s.p)}: ${s.bits.join(', ')} → ${s.ones} tane 1 → ${s.v}`).join('. ') + '.' };
    },
    sendrom() {
      const d = rbits(4), odd = !!rnd(0, 1), e = encode(d, odd), k = pick([0, 1, 1, 1, 2]), idx = [];
      while (idx.length < k) { const i = rnd(0, 6); if (!idx.includes(i)) idx.push(i); }
      const recv = e.bits.map((b, i) => (idx.includes(i) ? 1 - b : b)), c = check(recv, odd), ans = String(c.s), opts = new Set([ans]);
      while (opts.size < 4) opts.add(String(rnd(0, 7)));
      const note = k === 2 ? ` (Aslında ${idx.map(i => i + 1).sort((a, b) => a - b).join('. ve ')}. bitler bozuldu: syndrome ikisinin XOR'u, yanlış yeri gösteriyor.)` : k === 1 ? ` Gerçekten de ${idx[0] + 1}. bit bozulmuştu.` : ' Hiçbir bit bozulmamıştı.';
      return { q: `<b>${odd ? 'Odd' : 'Even'} parity</b> Hamming (7 bit). Alıcıya ${B(recv.join(''))} geldi. Syndrome kaç?`, options: [...opts].sort((a, b) => a - b), ans,
        why: c.rows.map(r => `${PN(r.p)} (${r.m.join(',')}): ${r.ones} tane 1 → ${r.bad}`).join('. ') + `. P₄P₂P₁ = ${bin(c.s, 3)} = ${c.s}.${note}` };
    },
    secded() {
      const s = pick([0, rnd(1, 11)]), p0ok = !!rnd(0, 1), k = decideIdx(s, p0ok);
      return { q: `SECDED alıcısında syndrome <b>${s}</b>, P₀ <b>${p0ok ? 'doğru' : 'yanlış'}</b> çıktı. Durum ne?`, options: DECIDE.map(x => x[0]), ans: DECIDE[k][0],
        why: `Syndrome ${s ? 'sıfır değil' : 'sıfır'}, P₀ ${p0ok ? 'doğru' : 'yanlış'}: ${DECIDE[k][1]}${k === 2 ? ' İki bit değişince toplam 1 sayısının tek/çift durumu değişmez, o yüzden P₀ doğru çıkar.' : ''}` };
    },
    checksum() {
      const m = rbits(8), c = checksum(m, 4), ans = bin(c.cs, 4), opts = new Set([ans, bin(c.s, 4)]);
      opts.add(bin(~c.raw & 15, 4));
      while (opts.size < 4) opts.add(bin(rnd(0, 15), 4));
      return { q: `Mesaj ${B(m.join(''))}. 4 bitlik checksum nedir?`, options: shuffle([...opts]), ans,
        why: `${bin(c.parts[0], 4)} + ${bin(c.parts[1], 4)} = ${bin(c.raw, 5)}${c.folds.length ? ` → taşan 1'i ekle: ${bin(c.s, 4)}` : ' (taşma yok)'} → tümleyen: ${ans}.` };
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

  window.Lesson12 = { encode, check, checksum, GEN };   // sınama için

  document.addEventListener('DOMContentLoaded', () => {
    initGroups(); initEncode(); initReceiver('w-receive', false); initReceiver('w-secded', true); initChecksum();
    $('quiz-new').addEventListener('click', newQuestion);
    $('quiz-topic').addEventListener('change', newQuestion);
    newQuestion();
  });
})();
