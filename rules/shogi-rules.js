// ===== LUẬT SHOGI (cờ tướng Nhật) =====
const SG_STEPS = { K: [[0, -1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1], [1, 1], [-1, 1]], G: [[0, -1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1]], S: [[0, -1], [1, -1], [-1, -1], [1, 1], [-1, 1]], N: [[1, -2], [-1, -2]], P: [[0, -1]] };
const SG_SLIDES = { R: [[0, 1], [0, -1], [1, 0], [-1, 0]], B: [[1, 1], [1, -1], [-1, 1], [-1, -1]], L: [[0, -1]] };
function newShogi() {
  const s = { board: Array(81).fill(null), turn: 0, hands: [{}, {}], winner: null, why: "", last: -1, captured: false, keys: [], checks: [] };
  const put = (p, t, x, y) => s.board[y * 9 + x] = { p, t };
  for (const [p, back, mid, pawn] of [[0, 8, 7, 6], [1, 0, 1, 2]]) {
    "LNSGKGSNL".split("").forEach((t, x) => put(p, t, x, back));
    put(p, "B", p ? 7 : 1, mid); put(p, "R", p ? 1 : 7, mid);
    for (let x = 0; x < 9; x++) put(p, "P", x, pawn);
  }
  s.keys.push(sgKey(s));
  return s;
}
const sgKey = s => s.turn + s.board.map(q => q ? q.p + q.t + (q.pro ? "+" : "") : ".").join("") + JSON.stringify(s.hands);
function sgTargets(b, i) {
  const q = b[i], x = i % 9, y = (i / 9) | 0, f = q.p ? -1 : 1, out = [];
  const add = (a, c) => { if (a < 0 || a > 8 || c < 0 || c > 8) return false; const o = b[c * 9 + a]; if (!o || o.p !== q.p) out.push(c * 9 + a); return !o; };
  let steps = SG_STEPS[q.t] || [], slides = SG_SLIDES[q.t] || [];
  if (q.pro) {
    if (q.t === "R" || q.t === "B") steps = q.t === "R" ? SG_SLIDES.B : SG_SLIDES.R;
    else { steps = SG_STEPS.G; slides = []; }
  }
  steps.forEach(([dx, dy]) => add(x + dx, y + dy * f));
  slides.forEach(([dx, dy]) => { let a = x + dx, c = y + dy * f; while (add(a, c)) { a += dx; c += dy * f; } });
  return out;
}
function sgInCheck(b, p) {
  const k = b.findIndex(q => q && q.p === p && q.t === "K");
  return b.some((q, i) => q && q.p !== p && sgTargets(b, i).includes(k));
}
const sgZone = (p, i) => p ? i >= 54 : i < 27;
const sgLastRanks = (p, i, n) => p ? ((i / 9) | 0) >= 9 - n : ((i / 9) | 0) < n;
const sgStuck = (t, p, i) => ((t === "P" || t === "L") && sgLastRanks(p, i, 1)) || (t === "N" && sgLastRanks(p, i, 2));
function sgApply(s, m) {
  const b = s.board.slice(), hands = [{ ...s.hands[0] }, { ...s.hands[1] }], p = s.turn;
  let to, captured = false;
  if (m[1] === "*") { to = +m.slice(2); b[to] = { p, t: m[0] }; hands[p][m[0]]--; }
  else {
    const [from, dest] = m.split("-"); to = parseInt(dest, 10);
    if (b[to]) { captured = true; hands[p][b[to].t] = (hands[p][b[to].t] || 0) + 1; }
    b[to] = m.endsWith("+") ? { p, t: b[+from].t, pro: true } : b[+from]; b[+from] = null;
  }
  return { board: b, hands, turn: 1 - p, to, captured };
}
// các nước đi hợp lệ; first=true thì dừng ngay khi tìm được một nước
function sgMoves(s, first, skipDropMate) {
  const p = s.turn, out = [];
  const ok = m => { if (!sgInCheck(sgApply(s, m).board, p)) out.push(m); return first && out.length; };
  for (let i = 0; i < 81; i++) {
    const q = s.board[i];
    if (!q || q.p !== p) continue;
    for (const j of sgTargets(s.board, i)) {
      const can = !q.pro && !"KG".includes(q.t) && (sgZone(p, i) || sgZone(p, j));
      if (can && ok(i + "-" + j + "+")) return out;
      if (!(can && sgStuck(q.t, p, j)) && ok(i + "-" + j)) return out;
    }
  }
  for (const t of Object.keys(s.hands[p])) {
    if (!s.hands[p][t]) continue;
    for (let j = 0; j < 81; j++) {
      if (s.board[j] || sgStuck(t, p, j)) continue;
      if (t === "P" && s.board.some((q, i) => q && q.p === p && q.t === "P" && !q.pro && i % 9 === j % 9)) continue; // không được 2 Tốt một cột
      const n = out.length;
      if (ok(t + "*" + j) && first) return out;
      if (t === "P" && out.length > n && !skipDropMate) { // cấm thả Tốt chiếu bí
        const next = sgApply(s, "P*" + j);
        if (sgInCheck(next.board, next.turn) && !sgMoves(next, true, true).length) out.pop();
      }
    }
  }
  return out;
}
function sgPlay(s, m) {
  const n = sgApply(s, m);
  Object.assign(s, { board: n.board, hands: n.hands, turn: n.turn, last: n.to, captured: n.captured });
  const check = sgInCheck(s.board, s.turn);
  s.check = check; s.checks.push(check); s.keys.push(sgKey(s));
  if (!sgMoves(s, true).length) { s.winner = 1 - s.turn; s.why = check ? "Chiếu bí" : "Hết nước đi"; return; }
  const seen = s.keys.map((k, i) => k === s.keys[s.keys.length - 1] ? i : -1).filter(i => i >= 0);
  if (seen.length >= 4) {
    let perpetual = true;
    for (let i = s.checks.length - 1; i >= seen[0]; i -= 2) if (!s.checks[i]) perpetual = false;
    s.winner = perpetual ? s.turn : -1; s.why = perpetual ? "Chiếu dai" : "Lặp thế cờ 4 lần";
  }
}
