// ===== MÁY CỜ VÂY (chạy nền bằng Web Worker): tìm kiếm Monte Carlo + RAVE =====
onmessage = e => {
  const { n, board, color, komi, legal, ms, passed, seed } = e.data, N = n * n;
  let x = (seed || 1) * 2654435761 >>> 0 || 1;
  const rand = k => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x % k; };
  const NB = [], DG = [];
  for (let i = 0; i < N; i++) {
    const a = i % n, b = i / n | 0, p = [], d = [];
    if (a > 0) p.push(i - 1); if (a < n - 1) p.push(i + 1); if (b > 0) p.push(i - n); if (b < n - 1) p.push(i + n);
    for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) if (a + dx >= 0 && a + dx < n && b + dy >= 0 && b + dy < n) d.push((b + dy) * n + a + dx);
    NB.push(p); DG.push(d);
  }
  const mark = new Int32Array(N), stack = new Int32Array(N), group = new Int32Array(N);
  let stamp = 0, gsize = 0, lib1 = -1;
  // đếm khí (dừng ở 3); ghi lại quân trong đám
  function libs(b, i) {
    stamp++; let top = 0, count = 0, first = -1; const c = b[i];
    stack[top++] = i; mark[i] = stamp; gsize = 0;
    while (top) {
      const p = stack[--top]; group[gsize++] = p;
      for (const q of NB[p]) {
        if (mark[q] === stamp) continue;
        if (b[q] === 0) { mark[q] = stamp; count++; if (first < 0) first = q; }
        else if (b[q] === c) { mark[q] = stamp; stack[top++] = q; }
      }
    }
    lib1 = first; return count;
  }
  // đặt quân; trả về false nếu tự sát hoặc ko
  function play(st, i, c) {
    const b = st.b;
    if (b[i] || i === st.ko) return false;
    b[i] = c; let taken = 0, one = -1;
    for (const q of NB[i]) if (b[q] === 3 - c && libs(b, q) === 0) { for (let k = 0; k < gsize; k++) b[group[k]] = 0; taken += gsize; one = group[0]; }
    const l = libs(b, i);
    if (l === 0) { b[i] = 0; return false; }
    st.ko = taken === 1 && gsize === 1 && l === 1 ? one : -1;
    return true;
  }
  function eye(b, i, c) {
    for (const q of NB[i]) if (b[q] !== c) return false;
    let bad = 0; for (const q of DG[i]) if (b[q] === 3 - c) bad++;
    return bad < (DG[i].length < 4 ? 1 : 2);
  }
  // nước khẩn cấp quanh nước vừa đi: bắt quân đang thiếu khí hoặc chạy quân mình
  function urgent(st, c, last) {
    if (last < 0) return -1;
    const b = st.b, list = [];
    for (const q of [last, ...NB[last]]) {
      if (!b[q]) continue;
      if (libs(b, q) !== 1) continue;
      const l = lib1;
      if (b[q] !== c) list.push(l);
      else { let free = 0; for (const r of NB[l]) if (!b[r]) free++; if (free >= 2) list.push(l); }
    }
    return list.length ? list[rand(list.length)] : -1;
  }
  const empties = new Int32Array(N);
  function randomMove(st, c, last) {
    const u = urgent(st, c, last);
    if (u >= 0 && play(st, u, c)) return u;
    // hay đánh gần nước vừa đi (hình 3×3)
    if (last >= 0 && rand(3)) {
      const near = [...NB[last], ...DG[last]];
      for (let k = 0; k < 3; k++) { const i = near[rand(near.length)]; if (!st.b[i] && !eye(st.b, i, c) && play(st, i, c)) { if (libs(st.b, i) > 1) return i; st.b[i] = 0; st.ko = -1; } }
    }
    let m = 0; for (let i = 0; i < N; i++) if (!st.b[i]) empties[m++] = i;
    while (m) {
      const k = rand(m), i = empties[k]; empties[k] = empties[--m];
      if (!eye(st.b, i, c) && play(st, i, c)) return i;
    }
    st.ko = -1; return -1;
  }
  function winner(b) {
    let score = -komi;
    for (let i = 0; i < N; i++) {
      if (b[i] === 1) score++; else if (b[i] === 2) score--;
      else { let B = 0, W = 0; for (const q of NB[i]) if (b[q] === 1) B = 1; else if (b[q] === 2) W = 1; if (B && !W) score++; else if (W && !B) score--; }
    }
    return score > 0 ? 1 : 2;
  }
  const root = Int8Array.from(board, v => v === "B" ? 1 : v === "W" ? 2 : 0), me = color === "B" ? 1 : 2;
  const node = () => ({ n: 0, kids: null, av: new Float32Array(N), aw: new Float32Array(N) });
  // ưu tiên ban đầu: ăn quân, cứu quân, tránh tự dâng, đường 3-4, gần quân khác
  function prior(st, c, i) {
    let v = 0;
    for (const q of NB[i]) if (st.b[q] && libs(st.b, q) === 1) v += st.b[q] !== c ? 1 + gsize * .3 : .6;
    const t = { b: st.b.slice(), ko: st.ko };
    if (!play(t, i, c)) return -9;
    if (libs(t.b, i) === 1 && v < 1) v -= 1.5;
    const a = i % n, b = i / n | 0, edge = Math.min(a, b, n - 1 - a, n - 1 - b);
    const near = [...NB[i], ...DG[i]].some(q => st.b[q]);
    if (!near) v += edge === 2 || edge === 3 ? .5 : edge === 0 ? -.8 : 0;
    else v += .3;
    return v;
  }
  function expand(nd, st, c, only) {
    nd.kids = [];
    for (let i = 0; i < N; i++) {
      if (st.b[i] || i === st.ko || (only && !only.has(i)) || eye(st.b, i, c)) continue;
      const v = prior(st, c, i); if (v < -8) continue;
      nd.kids.push({ i, node: node(), n: 8, w: 4 + Math.max(-3.5, Math.min(3.5, v * 2)) });
    }
  }
  const top = node(), start = { b: root, ko: -1 };
  expand(top, start, me, new Set(legal));
  if (!top.kids.length) return postMessage({ visits: {}, pass: true });
  const end = Date.now() + ms, owner = new Uint8Array(N); let sims = 0, wins = 0;
  while (Date.now() < end) {
    const st = { b: root.slice(), ko: -1 }, path = [], moves = []; let nd = top, c = me, last = -1;
    // đi xuống cây
    while (nd.kids && nd.kids.length) {
      let best = null, bv = -1;
      for (const k of nd.kids) {
        const an = nd.av[k.i], q = k.w / k.n, beta = an / (an + k.n + an * k.n / 800);
        const v = (1 - beta) * q + beta * (an ? nd.aw[k.i] / an : q) + .12 * Math.sqrt(Math.log(nd.n + 1) / k.n);
        if (v > bv) { bv = v; best = k; }
      }
      path.push({ nd, k: best, c, at: moves.length });
      if (!play(st, best.i, c)) { nd.kids.splice(nd.kids.indexOf(best), 1); path.pop(); continue; }
      moves.push([best.i, c]); last = best.i; nd = best.node; c = 3 - c;
      if (!nd.kids && nd.n >= 6) expand(nd, st, c);
      else if (!nd.kids) break;
    }
    // chơi ngẫu nhiên đến hết
    let passes = 0;
    for (let k = 0; k < N * 2 && passes < 2; k++) {
      const m = randomMove(st, c, last);
      if (m < 0) passes++; else { passes = 0; moves.push([m, c]); }
      last = m; c = 3 - c;
    }
    const w = winner(st.b); sims++; if (w === me) wins++;
    for (const p of path) {
      p.nd.n++; p.k.n++; if (w === p.c) p.k.w++;
      const seen = new Set();
      for (let k = p.at; k < moves.length; k++) {
        const [i, who] = moves[k]; if (seen.has(i)) continue; seen.add(i);
        if (who === p.c) { p.nd.av[i]++; if (w === p.c) p.nd.aw[i]++; }
      }
    }
  }
  const visits = {}; top.kids.forEach(k => visits[k.i] = k.n - 8);
  postMessage({ visits, winrate: sims ? wins / sims : .5, sims });
};
