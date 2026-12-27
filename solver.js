/* Ültetési logika: a három beosztás (1. feladat, 2. feladat, ráhangolódás) és az ellenőrzések. */
(function (g) {
  const LET = 'ABCDEFGHIJKLMNOP'.split('');
  const CH = ['★', '▲', '✿', '⏹︎', '☀', '♦', '♥', '♣', '☾', '✚', '◆', '●', '✦', '☁', '♠', '⬟'];

  const rnd = n => Math.floor(Math.random() * n);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pk = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
  const ids = t => t.u.flatMap(u => u.m);

  function fixedPairs(P) {
    const has = new Set(P.map(p => p.id)), seen = new Set(), out = [];
    for (const p of P) {
      if (p.partner && has.has(p.partner) && !seen.has(p.id) && !seen.has(p.partner)) {
        seen.add(p.id); seen.add(p.partner); out.push([p.id, p.partner]);
      }
    }
    return out;
  }

  function eachPair(list, f) { for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) f(list[i], list[j]); }
  function mates(tb, set = new Set()) { for (const t of tb) eachPair(ids(t), (a, b) => set.add(pk(a, b))); return set; }
  function partners(tb, set = new Set()) { for (const t of tb) for (const u of t.u) eachPair(u.m, (a, b) => set.add(pk(a, b))); return set; }

  // Egy lépés: két asztal közt két egység (pár / ember) cseréje, vagy két azonos kategóriájú ember cseréje két egység közt.
  function move(tb, cat) {
    if (tb.length > 1 && Math.random() < 0.5) {
      const a = rnd(tb.length); let b = rnd(tb.length - 1); if (b >= a) b++;
      const A = tb[a].u, B = tb[b].u; if (!A.length || !B.length) return null;
      const i = rnd(A.length), j = rnd(B.length);
      [A[i], B[j]] = [B[j], A[i]];
      return () => { [A[i], B[j]] = [B[j], A[i]]; };
    }
    const us = []; for (const t of tb) for (const u of t.u) if (!u.lock) us.push(u);
    if (us.length < 2) return null;
    const u1 = us[rnd(us.length)], i = rnd(u1.m.length), c = cat[u1.m[i]];
    for (let k = 0; k < 6; k++) {
      const u2 = us[rnd(us.length)]; if (u2 === u1) continue;
      const js = []; u2.m.forEach((y, j) => { if (cat[y] === c) js.push(j); });
      if (!js.length) continue;
      const j = js[rnd(js.length)];
      [u1.m[i], u2.m[j]] = [u2.m[j], u1.m[i]];
      return () => { [u1.m[i], u2.m[j]] = [u2.m[j], u1.m[i]]; };
    }
    return null;
  }

  function anneal(make, cost, cat, iters = 14000, restarts = 6) {
    let best = null, bc = Infinity;
    for (let r = 0; r < restarts; r++) {
      const tb = make(); let c = cost(tb), temp = 40;
      const k = Math.pow(0.2 / temp, 1 / iters);
      for (let i = 0; i < iters && c > 0; i++, temp *= k) {
        const undo = move(tb, cat); if (!undo) continue;
        const n = cost(tb);
        if (n <= c || Math.random() < Math.exp((c - n) / temp)) c = n; else undo();
      }
      if (c < bc) { bc = c; best = JSON.parse(JSON.stringify(tb)); }
      if (bc === 0) break;
    }
    return best;
  }

  /* ---------- 1. feladat: azonos kategóriájú párok, asztalonként két pár ---------- */
  const unitOpts = n => { if (n === 0) return [0]; if (n === 1) return [1]; const r = []; for (let u = Math.ceil(n / 3); u <= Math.floor(n / 2); u++) r.push(u); return r; };
  const sizes = (n, u) => { if (n === 1) return [1]; const a = Array(u).fill(2); for (let i = 0; i < n - 2 * u; i++) a[i] = 3; return a; };

  function planT1(P, cat, fx) {
    const M = P.filter(p => cat[p.id] === 'MT').map(p => p.id), J = P.filter(p => cat[p.id] === 'TJ').map(p => p.id);
    const notes = [];
    let best = null;
    for (const um of unitOpts(M.length)) for (const uj of unitOpts(J.length)) {
      const U = um + uj, tr = (M.length > 1 ? M.length - 2 * um : 0) + (J.length > 1 ? J.length - 2 * uj : 0);
      const s = (U % 2) * 1000 + (tr > Math.floor(U / 2) ? 500 : 0) + tr * 10 + Math.abs(um - uj);
      if (!best || s < best.s) best = { s, um, uj, tr, U };
    }
    const sm = sizes(M.length, best.um), sj = sizes(J.length, best.uj);
    const odd = (M.length > 1 && M.length % 2) + (J.length > 1 && J.length % 2);
    if (M.length % 2 && M.length > 1) notes.push(`Páratlan számú mentortanár (${M.length} fő), ezért van MT hármas.`);
    if (J.length % 2 && J.length > 1) notes.push(`Páratlan számú tanárjelölt (${J.length} fő), ezért van TJ hármas.`);
    if (best.tr > odd) notes.push('A párok száma páratlan lett volna, ezért egy párt szétosztottunk két másik pár közé (két hármas pár, külön asztalnál).');

    const make = () => {
      const ms = shuffle(M.slice()), js = shuffle(J.slice()), mu = [], ju = [];
      let i = 0; for (const s of sm) { mu.push({ m: ms.slice(i, i + s) }); i += s; }
      i = 0; for (const s of sj) { ju.push({ m: js.slice(i, i + s) }); i += s; }
      shuffle(mu); shuffle(ju);
      const order = []; while (mu.length || ju.length) { if (mu.length) order.push(mu.pop()); if (ju.length) order.push(ju.pop()); }
      const tb = []; for (let k = 0; k < order.length; k += 2) tb.push({ u: order.slice(k, k + 2) });
      return tb;
    };
    const cost = tb => {
      let c = 0; const T = {}, U = {};
      tb.forEach((t, ti) => {
        let tri = 0;
        t.u.forEach((u, ui) => { if (u.m.length >= 3) tri++; for (const id of u.m) { T[id] = ti; U[id] = ti * 16 + ui; } });
        if (tri > 1) c += 1000 * (tri - 1);
        if (t.u.length === 2 && cat[t.u[0].m[0]] === cat[t.u[1].m[0]]) c += 5;
      });
      for (const [a, b] of fx) { if (cat[a] === cat[b] ? U[a] !== U[b] : T[a] !== T[b]) c += 1000; }
      return c;
    };
    const tables = P.length ? anneal(make, cost, cat) : [];
    // A kártyán az MT pár ül felül, a TJ pár alul
    for (const t of tables) t.u.sort((a, b) => (cat[a.m[0]] === 'MT' ? 0 : 1) - (cat[b.m[0]] === 'MT' ? 0 : 1));
    return { tables, notes };
  }

  /* ---------- 2. feladat: MT–TJ párok, fix párok együtt ---------- */
  function planT2(P, cat, fx, t1) {
    const notes = [], fset = new Set(fx.flat()), fxs = new Set(fx.map(([a, b]) => pk(a, b)));
    const fM = P.filter(p => !fset.has(p.id) && cat[p.id] === 'MT').map(p => p.id);
    const fJ = P.filter(p => !fset.has(p.id) && cat[p.id] === 'TJ').map(p => p.id);
    const nMix = Math.min(fM.length, fJ.length);
    const xc = fM.length > fJ.length ? 'MT' : 'TJ', xn = Math.abs(fM.length - fJ.length);
    const tpl = fx.map(f => ({ fixed: f.slice().sort((a, b) => (cat[a] === 'MT' ? 0 : 1) - (cat[b] === 'MT' ? 0 : 1)) }));
    for (let i = 0; i < nMix; i++) tpl.push({ c: ['MT', 'TJ'] });
    for (let i = 0; i < Math.floor(xn / 2); i++) tpl.push({ c: [xc, xc] });
    const singles = xn % 2 ? [xc] : [];
    if (xc === 'TJ' && xn > 0) notes.push(`Több a szabad tanárjelölt (${fJ.length}), mint a szabad mentortanár (${fM.length}), ezért TJ–TJ pár is alakul.`);
    if (tpl.length % 2) {
      let i = -1; tpl.forEach((t, k) => { if (t.c && t.c[0] === t.c[1]) i = k; });
      if (i < 0) tpl.forEach((t, k) => { if (t.c) i = k; });
      if (i >= 0) { singles.push(...tpl[i].c); tpl.splice(i, 1); notes.push('A párok száma páratlan lett volna, ezért egy nem fix párt szétosztottunk két másik pár közé.'); }
    }
    for (const sc of singles) {
      let cands = tpl.filter(t => t.c && t.c.length === 2 && t.c[0] !== t.c[1]);
      if (!cands.length) cands = tpl.filter(t => t.c && t.c.length === 2);
      if (cands.length) { cands[rnd(cands.length)].c.push(sc); continue; }
      cands = tpl.filter(t => t.fixed && !t.c);
      if (cands.length) { cands[rnd(cands.length)].c = [sc]; notes.push('Nincs elég sorsolt pár, ezért egy fix párhoz került harmadik ember.'); }
      else tpl.push({ c: [sc] });
    }
    const trN = tpl.filter(t => (t.fixed ? 2 : 0) + (t.c ? t.c.length : 0) >= 3).length;
    if (trN) notes.push(`${trN} hármas pár van (egy sorsolt párhoz került még egy ember); ezek külön asztalnál ülnek.`);

    const pm = mates(t1), pp = partners(t1);
    const kind = u => { let m = 0, j = 0; for (const id of u.m) cat[id] === 'MT' ? m = 1 : j = 1; return m && j ? 'x' : m ? 'm' : 'j'; };
    const make = () => {
      const ms = shuffle(fM.slice()), js = shuffle(fJ.slice());
      const take = c => (c === 'MT' ? ms : js).pop();
      const units = tpl.map(t => t.fixed
        ? { m: [...t.fixed, ...(t.c || []).map(take)], lock: !t.c, fx: 1 }
        : { m: t.c.map(take) });
      const X = shuffle(units.filter(u => kind(u) === 'x')), Mm = shuffle(units.filter(u => kind(u) === 'm')), Jj = shuffle(units.filter(u => kind(u) === 'j'));
      const tb = [];
      while (Mm.length && X.length) tb.push({ u: [X.pop(), Mm.pop()] });
      while (Jj.length && (X.length || Mm.length)) tb.push({ u: [(Mm.length ? Mm : X).pop(), Jj.pop()] });
      const rest = [...X, ...Mm, ...Jj];
      for (let k = 0; k < rest.length; k += 2) tb.push({ u: rest.slice(k, k + 2) });
      return tb;
    };
    const cost = tb => {
      let c = 0; const U = {};
      tb.forEach((t, ti) => {
        let tri = 0, mt = 0, mm = 0;
        t.u.forEach((u, ui) => {
          if (u.m.length >= 3) tri++;
          const k = kind(u); if (k !== 'j') mt++; if (k === 'm') mm++;
          for (const id of u.m) U[id] = ti * 16 + ui;
          eachPair(u.m, (a, b) => { const q = pk(a, b); if (pp.has(q) && !fxs.has(q)) c += 30; });
        });
        if (!mt) c += 1000; if (tri > 1) c += 1000 * (tri - 1); if (mm > 1) c += 20;
        eachPair(ids(t), (a, b) => { const q = pk(a, b); if (pm.has(q) && !fxs.has(q)) c += 3; });
      });
      for (const [a, b] of fx) if (U[a] !== U[b]) c += 1000;
      return c;
    };
    return { tables: P.length ? anneal(make, cost, cat) : [], notes };
  }

  /* ---------- Ráhangolódás (és 3. feladat): 3–4 fő, 1–2 TJ asztalonként ---------- */
  function pickK(N, T) {
    if (N < 3) return 1;
    const lo = Math.ceil(N / 4), hi = Math.max(lo, Math.floor(N / 3));
    for (let k = lo; k <= hi; k++) if (k <= T && T <= 2 * k) return k;
    return T < lo ? lo : hi;
  }
  function planW(P, cat, t1, t2) {
    const N = P.length, all = P.map(p => p.id), T = all.filter(id => cat[id] === 'TJ').length;
    const k = pickK(N, T), notes = [];
    const cap = Array.from({ length: k }, (_, i) => Math.floor(N / k) + (i < N % k ? 1 : 0));
    const m1 = mates(t1), m2 = mates(t2), pp = partners(t2, partners(t1)), tjp = new Set();
    for (const t of t1) for (const u of t.u) eachPair(u.m, (a, b) => { if (cat[a] === 'TJ' && cat[b] === 'TJ') tjp.add(pk(a, b)); });
    const make = () => {
      const js = shuffle(all.filter(id => cat[id] === 'TJ')), ms = shuffle(all.filter(id => cat[id] === 'MT'));
      const tb = cap.map(() => []);
      let i = 0; while (js.length) { if (tb[i % k].length < cap[i % k]) tb[i % k].push(js.pop()); i++; }
      tb.forEach((t, ti) => { while (t.length < cap[ti] && ms.length) t.push(ms.pop()); });
      return tb.map(t => ({ u: t.map(id => ({ m: [id] })) }));
    };
    const cost = tb => {
      let c = 0;
      for (const t of tb) {
        const l = ids(t); let tj = 0; for (const id of l) if (cat[id] === 'TJ') tj++;
        if (l.length) { if (!tj) c += 1000; if (tj > 2) c += 1000 * (tj - 2); }
        eachPair(l, (a, b) => { const q = pk(a, b); if (tjp.has(q)) c += 500; if (m1.has(q)) c += 3; if (m2.has(q)) c += 3; if (pp.has(q)) c += 10; });
      }
      return c;
    };
    return { tables: N ? anneal(make, cost, cat) : [], notes };
  }

  function solve(P) {
    const cat = Object.fromEntries(P.map(p => [p.id, p.cat])), fx = fixedPairs(P);
    const t1 = planT1(P, cat, fx);
    const t2 = planT2(P, cat, fx, t1.tables);
    const w = planW(P, cat, t1.tables, t2.tables);
    return { t1, t2, w };
  }

  /* ---------- Ellenőrzés: figyelmeztetések az aktuális (akár kézzel módosított) beosztásra ---------- */
  function check(res, P, maxTables) {
    const cat = Object.fromEntries(P.map(p => [p.id, p.cat])), nm = Object.fromEntries(P.map(p => [p.id, p.name]));
    const fx = fixedPairs(P), out = { w: [], t1: [], t2: [], g: [] };
    const n = Math.max(res.w.tables.length, res.t1.tables.length, res.t2.tables.length);
    if (n > maxTables) out.g.push(`${n} asztal kell, de csak ${maxTables} áll rendelkezésre (a facilitátori asztalon felül).`);
    const where = tb => { const T = {}, U = {}; tb.forEach((t, ti) => t.u.forEach((u, ui) => u.m.forEach(id => { T[id] = ti; U[id] = ti * 16 + ui; }))); return { T, U }; };

    // 1. feladat
    res.t1.tables.forEach((t, i) => {
      const lab = `${i + 1}. asztal`;
      if (t.u.filter(u => u.m.length >= 3).length > 1) out.t1.push(`${lab}: két hármas pár ül egy asztalnál.`);
      if (t.u.length < 2) out.t1.push(`${lab}: csak egy pár ül itt (a párok száma nem osztható el kettesével).`);
      for (const u of t.u) {
        if (new Set(u.m.map(id => cat[id])).size > 1) out.t1.push(`${lab}: vegyes (MT–TJ) pár: ${u.m.map(id => nm[id]).join(', ')}.`);
        if (u.m.length === 1) out.t1.push(`${lab}: ${nm[u.m[0]]} pár nélkül maradt (nincs más ${cat[u.m[0]]}).`);
        if (u.m.length > 3) out.t1.push(`${lab}: ${u.m.length} fős pár.`);
      }
      const sz = ids(t).length; if (sz > 5) out.t1.push(`${lab}: ${sz} fő ül (max. 5).`);
    });
    { const { T, U } = where(res.t1.tables);
      for (const [a, b] of fx) if (cat[a] === cat[b] ? U[a] !== U[b] : T[a] !== T[b]) out.t1.push(`${nm[a]} és ${nm[b]} fix pár, de nem egy asztalnál ülnek.`); }

    // 2. feladat
    let mmT = 0;
    res.t2.tables.forEach((t, i) => {
      const lab = `${CH[i]} asztal`, k = t.u.map(u => { const c = new Set(u.m.map(id => cat[id])); return c.size > 1 ? 'x' : c.has('MT') ? 'm' : 'j'; });
      if (!k.some(x => x !== 'j')) out.t2.push(`${lab}: nincs mentortanár.`);
      if (t.u.filter(u => u.m.length >= 3).length > 1) out.t2.push(`${lab}: két hármas pár ül egy asztalnál.`);
      if (k.filter(x => x === 'm').length > 1) mmT++;
      t.u.forEach((u, ui) => { if (k[ui] === 'j') out.t2.push(`${lab}: TJ–TJ pár (${u.m.map(id => nm[id]).join(', ')}), mert kevesebb az MT.`); });
      if (t.u.length < 2) out.t2.push(`${lab}: csak egy pár ül itt.`);
    });
    if (mmT) out.t2.push(`${mmT} asztalnál két MT–MT pár ül, mert több az MT–MT pár, mint az MT–TJ pár.`);
    { const { U } = where(res.t2.tables);
      for (const [a, b] of fx) if (U[a] !== U[b]) out.t2.push(`${nm[a]} és ${nm[b]} fix pár, de nem egy párban vannak.`); }

    // Ráhangolódás / 3. feladat
    const tjp = new Set();
    for (const t of res.t1.tables) for (const u of t.u) eachPair(u.m, (a, b) => { if (cat[a] === 'TJ' && cat[b] === 'TJ') tjp.add(pk(a, b)); });
    res.w.tables.forEach((t, i) => {
      const l = ids(t), tj = l.filter(id => cat[id] === 'TJ'), lab = `„${LET[i]}” asztal`;
      if (l.length && (l.length < 3 || l.length > 4)) out.w.push(`${lab}: ${l.length} fő ül (3–4 helyett).`);
      if (l.length && !tj.length) out.w.push(`${lab}: nincs tanárjelölt (kevés a TJ az asztalokhoz).`);
      if (tj.length > 2) out.w.push(`${lab}: ${tj.length} tanárjelölt ül (max. 2), mert sok a TJ az asztalokhoz.`);
      eachPair(tj, (a, b) => { if (tjp.has(pk(a, b))) out.w.push(`${lab}: ${nm[a]} és ${nm[b]} TJ-pár (1. feladat), mégis egy asztalnál ülnek.`); });
    });
    return out;
  }

  function codes(res) {
    const c = {}, at = id => (c[id] = c[id] || {});
    res.w.tables.forEach((t, i) => t.u.forEach(u => u.m.forEach(id => { at(id).L = LET[i]; })));
    res.t1.tables.forEach((t, i) => t.u.forEach(u => u.m.forEach(id => { at(id).N = i + 1; })));
    res.t2.tables.forEach((t, i) => t.u.forEach((u, ui) => u.m.forEach(id => { at(id).C = CH[i]; at(id).col = ui ? 'k' : 'b'; })));
    return c;
  }

  g.Solver = { solve, check, codes, fixedPairs, LET, CH };
})(typeof window !== 'undefined' ? window : globalThis);
