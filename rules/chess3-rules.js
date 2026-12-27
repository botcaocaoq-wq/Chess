// ===== CỜ VUA 3 NGƯỜI (bàn lục giác 96 ô, kiểu Yalta) =====
// Mỗi người có nửa bàn 8×4: ô = người*32 + hàng*8 + cột (hàng 0 sát đáy, hàng 3 sát giữa bàn).
const C3_ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]], C3_DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const c3Pos = (k, r, f) => k * 32 + r * 8 + f;
const c3At = i => [i / 32 | 0, (i % 32) / 8 | 0, i % 8];
// đi một ô, trả về [ô mới, hướng hàng, hướng cột]; qua giữa bàn thì đổi nửa và đảo hướng
function c3Step(i, dr, df) {
  const [k, r, f] = c3At(i), g = f + df;
  if (g < 0 || g > 7 || r + dr < 0) return [];
  if (r + dr <= 3) return [[c3Pos(k, r + dr, g), dr, df]];
  const centre = f + g === 7 && (f === 3 || f === 4); // đi chéo đúng tâm thì sang được cả hai bên
  const to = centre ? [(k + 2) % 3, (k + 1) % 3] : [g >= 4 ? (k + 2) % 3 : (k + 1) % 3];
  return to.map(n => [c3Pos(n, 3, 7 - g), -1, -df]);
}
function newChess3() {
  const s = { board: Array(96).fill(null), turn: 0, out: [false, false, false], winner: null, why: "", last: -1, captured: false, check: false, plies: 0 };
  for (let p = 0; p < 3; p++) "RNBQKBNR".split("").forEach((t, f) => { s.board[c3Pos(p, 0, f)] = { p, t }; s.board[c3Pos(p, 1, f)] = { p, t: "P" }; });
  return s;
}
function c3Targets(b, i) {
  const q = b[i], [k, r] = c3At(i), out = new Set();
  const add = j => { if (!b[j] || b[j].p !== q.p) out.add(j); };
  const slide = (j, dr, df, seen) => c3Step(j, dr, df).forEach(([n, a, c]) => {
    const key = n + "," + a + "," + c;
    if (n === i || seen.has(key)) return;
    seen.add(key); add(n);
    if (!b[n]) slide(n, a, c, seen);
  });
  if (q.t === "R" || q.t === "Q") C3_ORTH.forEach(([a, c]) => slide(i, a, c, new Set()));
  if (q.t === "B" || q.t === "Q") C3_DIAG.forEach(([a, c]) => slide(i, a, c, new Set()));
  if (q.t === "K") C3_ORTH.concat(C3_DIAG).forEach(([a, c]) => c3Step(i, a, c).forEach(([n]) => add(n)));
  if (q.t === "N") for (const [a, c] of C3_ORTH) for (const [m, a1, c1] of c3Step(i, a, c)) for (const [n, a2, c2] of c3Step(m, a1, c1)) for (const side of [1, -1]) (a2 ? c3Step(n, 0, side) : c3Step(n, side, 0)).forEach(([j]) => add(j));
  if (q.t === "P") {
    const home = k === q.p, fwd = home ? 1 : -1;
    for (const [n, a, c] of c3Step(i, fwd, 0)) if (!b[n]) { out.add(n); if (home && r === 1) c3Step(n, a, c).forEach(([m]) => { if (!b[m]) out.add(m); }); }
    for (const side of [1, -1]) c3Step(i, fwd, side).forEach(([n]) => { if (b[n] && b[n].p !== q.p) out.add(n); });
  }
  return [...out];
}
function c3InCheck(b, p) {
  const k = b.findIndex(q => q && q.p === p && q.t === "K");
  return b.some((q, i) => q && q.p !== p && c3Targets(b, i).includes(k));
}
function c3Moves(s) {
  return s.board.flatMap((q, i) => q?.p === s.turn ? c3Targets(s.board, i).filter(j => {
    const b = s.board.slice(); b[j] = b[i]; b[i] = null;
    // ăn Vua đối thủ luôn được; còn lại không được để Vua mình bị chiếu
    return s.board[j]?.t === "K" || !c3InCheck(b, s.turn);
  }).map(j => i + "-" + j) : []);
}
function c3Remove(s, p) { s.out[p] = true; s.board.forEach((q, i) => { if (q?.p === p) s.board[i] = null; }); }
function c3Next(s) {
  for (;;) {
    const left = [0, 1, 2].filter(p => !s.out[p]);
    if (left.length === 1) { s.winner = left[0]; s.why = "Người sống sót cuối cùng"; return; }
    do s.turn = (s.turn + 1) % 3; while (s.out[s.turn]);
    if (c3Moves(s).length) break;
    c3Remove(s, s.turn); // hết nước đi (bị chiếu bí) thì bị loại
  }
  s.check = c3InCheck(s.board, s.turn);
}
function c3Play(s, m) {
  if (s.winner !== null) return;
  if (m.startsWith("x:")) { const p = +m.slice(2); c3Remove(s, p); const left = [0, 1, 2].filter(k => !s.out[k]); if (left.length === 1 || s.turn === p) c3Next(s); return; }
  const [i, j] = m.split("-").map(Number), q = s.board[i], taken = s.board[j], [k, r] = c3At(j);
  s.captured = !!taken; s.board[j] = q; s.board[i] = null; s.last = j;
  if (q.t === "P" && k !== q.p && r === 0) s.board[j] = { p: q.p, t: "Q" }; // tới đáy bàn đối phương thì phong Hậu
  if (taken?.t === "K") c3Remove(s, taken.p);
  if (++s.plies >= 450) { s.winner = -1; s.why = "Ván quá dài"; return; }
  c3Next(s);
}
function c3Draw(box, s, myTurn, count) {
  const moves = myTurn ? c3Moves(s) : [], me = Math.max(0, G.seats.indexOf(uid));
  const cells = s.board.map((q, i) => {
    const [k, r, f] = c3At(i), turn = ((k - me + 3) % 3) * 120;
    const pts = [[f - 4, r], [f - 3, r], [f - 3, r + 1], [f - 4, r + 1]].map(([u, v]) => hexPoint(u / 4, v / 4, turn));
    const mid = hexPoint((f - 3.5) / 4, (r + .5) / 4, turn);
    return `<g><polygon class="${(f + r) % 2 ? "l" : "d"}" points="${pts.join(" ")}"/>${q ? `<use href="images/pieces.svg#${"wxb"[q.p]}${q.t.toLowerCase()}" transform="translate(${mid[0] - .6} ${mid[1] - .6}) scale(.03)"/>` : ""}<circle class="dot" cx="${mid[0]}" cy="${mid[1]}" r=".22"/></g>`;
  });
  box.innerHTML = `<svg viewBox="-9 -7.9 18 15.8"><polygon class="rim" points="${hexOutline(1.08)}"/>${cells.join("")}</svg>`;
  box.querySelectorAll("g").forEach((g, i) => pickMove(box, s, moves, i, g, myTurn, count));
}
Object.assign(EXTRA, { chess3: { name: "Cờ Vua 3 Người", colors: ["Trắng", "Đỏ", "Đen"], cols: 8, init: newChess3, legal: c3Moves, play: c3Play, draw: c3Draw } });
