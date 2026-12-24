// ===== LUẬT CỜ TƯỚNG VÀ CỜ ÚP =====
// Bàn 9×10, ô = y*9+x, y=0 là phía Đen. Quân: K Tướng, A Sĩ, E Tượng, H Mã, R Xe, C Pháo, P Tốt.
const XQ_START = (() => {
  const list = [];
  const add = (c, t, x, y) => list.push({ c, t, i: y * 9 + x });
  for (const [c, back, cannon, pawn] of [["r", 9, 7, 6], ["b", 0, 2, 3]]) {
    "RHEAKAEHR".split("").forEach((t, x) => add(c, t, x, back));
    add(c, "C", 1, cannon); add(c, "C", 7, cannon);
    for (let x = 0; x < 9; x += 2) add(c, "P", x, pawn);
  }
  return list;
})();
// cờ úp: xáo 15 quân (trừ Tướng) của mỗi bên
function xqDeck() {
  const one = () => { const a = "AAEEHHRRCCPPPPP".split(""); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a.join(""); };
  return { r: one(), b: one() };
}
function newXq(deck) {
  const board = Array(90).fill(null), used = { r: 0, b: 0 };
  for (const p of XQ_START)
    board[p.i] = deck && p.t !== "K" ? { c: p.c, t: deck[p.c][used[p.c]++], as: p.t, down: true } : { c: p.c, t: p.t };
  const s = { board, turn: "r", up: !!deck, last: null, captured: false, quiet: 0, keys: [], checks: [] };
  s.keys.push(xqKey(s));
  return s;
}
const xqKey = s => s.turn + s.board.map(p => p ? p.c + (p.down ? "?" + p.as : p.t) : ".").join("");
function xqTargets(s, i) {
  const p = s.board[i], t = p.down ? p.as : p.t, x = i % 9, y = (i / 9) | 0, out = [];
  const free = s.up && !p.down; // Sĩ, Tượng đã lật trong cờ úp được đi khắp bàn
  const inside = (a, b) => a >= 0 && a < 9 && b >= 0 && b < 10;
  const at = (a, b) => s.board[b * 9 + a];
  const add = (a, b) => { if (inside(a, b) && (!at(a, b) || at(a, b).c !== p.c)) out.push(b * 9 + a); };
  const palace = (a, b) => a >= 3 && a <= 5 && (p.c === "r" ? b >= 7 : b <= 2);
  const own = b => p.c === "r" ? b >= 5 : b <= 4;
  const straight = [[1, 0], [-1, 0], [0, 1], [0, -1]], diag = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  if (t === "K") straight.forEach(([dx, dy]) => palace(x + dx, y + dy) && add(x + dx, y + dy));
  if (t === "A") diag.forEach(([dx, dy]) => (free || palace(x + dx, y + dy)) && add(x + dx, y + dy));
  if (t === "E") diag.forEach(([dx, dy]) => { const a = x + 2 * dx, b = y + 2 * dy; if (inside(a, b) && (free || own(b)) && !at(x + dx, y + dy)) add(a, b); });
  if (t === "H") straight.forEach(([dx, dy]) => {
    if (!inside(x + dx, y + dy) || at(x + dx, y + dy)) return;
    for (const k of [-1, 1]) add(x + 2 * dx + (dx ? 0 : k), y + 2 * dy + (dy ? 0 : k));
  });
  if (t === "R" || t === "C") straight.forEach(([dx, dy]) => {
    let a = x + dx, b = y + dy, jumped = false;
    for (; inside(a, b); a += dx, b += dy) {
      const q = at(a, b);
      if (t === "R") { add(a, b); if (q) break; }
      else if (!jumped) { if (q) jumped = true; else out.push(b * 9 + a); }
      else if (q) { add(a, b); break; }
    }
  });
  if (t === "P") { add(x, y + (p.c === "r" ? -1 : 1)); if (!own(y)) { add(x - 1, y); add(x + 1, y); } }
  return out;
}
function xqInCheck(s, c) {
  const k = s.board.findIndex(p => p && p.c === c && p.t === "K" && !p.down);
  const other = s.board.findIndex(p => p && p.c !== c && p.t === "K" && !p.down);
  if (k % 9 === other % 9) { // hai Tướng không được đối mặt
    let blocked = false;
    for (let i = Math.min(k, other) + 9; i < Math.max(k, other); i += 9) if (s.board[i]) blocked = true;
    if (!blocked) return true;
  }
  return s.board.some((p, i) => p && p.c !== c && xqTargets(s, i).includes(k));
}
function xqMovesFrom(s, i) {
  const p = s.board[i];
  if (!p || p.c !== s.turn) return [];
  return xqTargets(s, i).filter(j => {
    const b = s.board.slice(); b[j] = b[i]; b[i] = null; // quân úp chưa lật khi xét chiếu
    return !xqInCheck({ ...s, board: b }, p.c);
  });
}
const xqAllMoves = s => s.board.flatMap((p, i) => xqMovesFrom(s, i).map(j => i + "-" + j));
function xqPlay(s, m) {
  const [i, j] = m.split("-").map(Number), p = s.board[i], taken = s.board[j];
  s.quiet = taken || p.down ? 0 : s.quiet + 1;
  s.board[j] = p.down ? { c: p.c, t: p.t } : p; s.board[i] = null; // đi xong thì lật quân
  s.captured = !!taken; s.last = [i, j]; s.turn = s.turn === "r" ? "b" : "r";
  s.checks.push(xqInCheck(s, s.turn)); s.keys.push(xqKey(s));
}
// trả về [bên thắng 0=Đỏ, 1=Đen, -1=hòa ; lý do] hoặc null
function xqEnd(s) {
  const loser = s.turn === "r" ? 0 : 1;
  if (!xqAllMoves(s).length) return [1 - loser, xqInCheck(s, s.turn) ? "Chiếu bí" : "Hết nước đi"];
  const key = s.keys[s.keys.length - 1], seen = s.keys.map((k, n) => k === key ? n : -1).filter(n => n >= 0);
  if (seen.length >= 3) {
    const n = s.checks.length, always = start => { for (let k = n - 1 - start; k >= seen[0]; k -= 2) if (!s.checks[k]) return false; return true; };
    const lastMover = 1 - loser, a = always(0), b = always(1);
    if (a && !b) return [1 - lastMover, "Chiếu dai"];
    if (b && !a) return [lastMover, "Chiếu dai"];
    return [-1, "Lặp thế cờ 3 lần"];
  }
  if (s.quiet >= 120) return [-1, "60 nước không ăn quân"];
  if (!s.board.some(p => p && (p.down || "RHCP".includes(p.t)))) return [-1, "Không còn quân tấn công"];
  return null;
}
