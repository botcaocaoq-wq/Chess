// ===== LUẬT BACKGAMMON =====
// Người 0 đi từ ô 23 về 0, người 1 đi từ 0 lên 23. rel = số ô còn lại tính theo người chơi (24 = đang ở thanh giữa)
const gmAbs = (p, rel) => p ? 23 - rel : rel;
function newGammon() {
  const s = { pts: Array(24).fill(null), bar: [0, 0], off: [0, 0], turn: 0, dice: [], shown: null, winner: null, why: "", captured: false, last: -1 };
  for (const p of [0, 1]) [[23, 2], [12, 5], [7, 3], [5, 5]].forEach(([rel, n]) => s.pts[gmAbs(p, rel)] = { p, n });
  return s;
}
function gmApply(s, rel, die) {
  const p = s.turn, n = { ...s, pts: s.pts.map(x => x && { ...x }), bar: s.bar.slice(), off: s.off.slice(), captured: false };
  if (rel === 24) n.bar[p]--; else { const a = gmAbs(p, rel); if (--n.pts[a].n === 0) n.pts[a] = null; }
  const to = rel - die;
  if (to < 0) { n.off[p]++; n.last = -1; return n; }
  const a = gmAbs(p, to);
  if (n.pts[a] && n.pts[a].p !== p) { n.bar[1 - p]++; n.pts[a] = null; n.captured = true; }
  n.pts[a] = { p, n: (n.pts[a]?.n || 0) + 1 }; n.last = a;
  return n;
}
function gmSources(s, die) {
  const p = s.turn, has = rel => s.pts[gmAbs(p, rel)]?.p === p;
  const open = to => { const x = s.pts[gmAbs(p, to)]; return !x || x.p === p || x.n < 2; };
  if (s.bar[p]) return open(24 - die) ? [24] : [];
  let far = -1;
  for (let r = 23; r >= 0; r--) if (has(r)) { far = r; break; }
  const out = [];
  for (let r = 0; r < 24; r++) {
    if (!has(r)) continue;
    const to = r - die;
    if (to >= 0) { if (open(to)) out.push(r); }
    else if (far <= 5 && (to === -1 || r === far)) out.push(r); // đưa quân ra
  }
  return out;
}
const gmWithout = (dice, d) => { const c = dice.slice(); c.splice(c.indexOf(d), 1); return c; };
// số xúc xắc dùng được nhiều nhất (bắt buộc phải dùng nhiều nhất có thể)
function gmMaxUse(s, dice) {
  let best = 0;
  for (const d of new Set(dice)) for (const r of gmSources(s, d)) {
    best = Math.max(best, 1 + gmMaxUse(gmApply(s, r, d), gmWithout(dice, d)));
    if (best === dice.length) return best;
  }
  return best;
}
function gmMoves(s) {
  if (!s.dice.length) return ["roll"];
  const need = gmMaxUse(s, s.dice);
  let out = [];
  for (const d of new Set(s.dice)) for (const r of gmSources(s, d))
    if (1 + gmMaxUse(gmApply(s, r, d), gmWithout(s.dice, d)) === need) out.push(`m:${r}:${d}`);
  if (need === 1 && new Set(s.dice).size > 1) { // chỉ đi được một thì phải dùng số lớn hơn
    const big = Math.max(...out.map(m => +m.split(":")[2]));
    out = out.filter(m => +m.split(":")[2] === big);
  }
  return out;
}
function gmPlay(s, m) {
  const [k, a, b] = m.split(":");
  const pass = () => { s.dice = []; s.turn = 1 - s.turn; };
  if (k === "r") {
    s.dice = a === b ? [+a, +a, +a, +a] : [+a, +b]; s.shown = [+a, +b]; s.captured = false;
    if (!gmMaxUse(s, s.dice)) pass();
  } else {
    const rest = gmWithout(s.dice, +b);
    Object.assign(s, gmApply(s, +a, +b), { dice: rest });
    if (s.off[s.turn] === 15) { s.winner = s.turn; s.why = "Đưa hết quân ra ngoài"; }
    else if (!rest.length || !gmMaxUse(s, rest)) pass();
  }
}
