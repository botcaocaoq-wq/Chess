// ===== CỜ TƯỚNG TAM QUỐC (3 người) =====
// Mỗi nước có nửa bàn 9×5 riêng: ô = nước*45 + hàng*9 + cột (hàng 0 sát đáy, hàng 4 sát sông).
// Qua sông: nửa bên phải sang nước bên phải, nửa bên trái sang nước bên trái, cột giữa đi được cả hai.
const TQ_ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const tqPos = (k, r, f) => k * 45 + r * 9 + f;
const tqAt = i => [i / 45 | 0, (i % 45) / 9 | 0, i % 9];
// đi một bước, trả về [ô mới, hướng hàng, hướng cột] (qua sông thì đảo hướng)
function tqStep(i, dr, df) {
  const [k, r, f] = tqAt(i), g = f + df;
  if (g < 0 || g > 8 || r + dr < 0) return [];
  if (r + dr <= 4) return [[tqPos(k, r + dr, g), dr, df]];
  const to = [];
  if (g >= 4) to.push((k + 2) % 3);
  if (g <= 4) to.push((k + 1) % 3);
  return to.map(n => [tqPos(n, 4, 8 - g), -1, -df]);
}
function newTamquoc() {
  const s = { board: Array(135).fill(null), turn: 0, out: [false, false, false], winner: null, why: "", last: -1, captured: false, check: false, plies: 0 };
  for (let p = 0; p < 3; p++) {
    "RHEAGAEHR".split("").forEach((t, f) => s.board[tqPos(p, 0, f)] = { p, t });
    [1, 7].forEach(f => s.board[tqPos(p, 2, f)] = { p, t: "C" });
    [0, 2, 4, 6, 8].forEach(f => s.board[tqPos(p, 3, f)] = { p, t: "S" });
  }
  return s;
}
function tqTargets(b, i) {
  const q = b[i], [k, r, f] = tqAt(i), out = new Set();
  const add = j => { if (!b[j] || b[j].p !== q.p) out.add(j); };
  // trượt theo đường thẳng; need = 0 là Xe, 1 là Pháo ăn quân qua ngòi
  const slide = (j, dr, df, cannon, seen, screened) => {
    for (const [n, a, c] of tqStep(j, dr, df)) {
      const key = n + "," + a + "," + c + "," + screened;
      if (n === i || seen.has(key)) continue;
      seen.add(key);
      const o = b[n];
      if (!o) { if (!screened) out.add(n); slide(n, a, c, cannon, seen, screened); }
      else if (cannon && !screened) slide(n, a, c, cannon, seen, true);
      else if (o.p !== q.p) out.add(n);
    }
  };
  if (q.t === "R" || q.t === "C") TQ_ORTH.forEach(([a, c]) => slide(i, a, c, q.t === "C", new Set(), false));
  if (q.t === "H") for (const [a, c] of TQ_ORTH) for (const [leg, la, lc] of tqStep(i, a, c)) {
    if (b[leg]) continue;
    for (const side of [1, -1]) for (const [n] of tqStep(leg, la || side, lc || side)) add(n);
  }
  if (q.t === "E" && k === q.p) for (const [a, c] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const y = r + 2 * a, x = f + 2 * c;
    if (y >= 0 && y <= 4 && x >= 0 && x <= 8 && !b[tqPos(k, r + a, f + c)]) add(tqPos(k, y, x));
  }
  const palace = (y, x) => y >= 0 && y <= 2 && x >= 3 && x <= 5;
  if (q.t === "A") for (const [a, c] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) if (palace(r + a, f + c)) add(tqPos(k, r + a, f + c));
  if (q.t === "G") {
    for (const [a, c] of TQ_ORTH) if (palace(r + a, f + c)) add(tqPos(k, r + a, f + c));
    // lộ mặt tướng: nhìn thẳng thấy tướng địch thì ăn được
    const look = (j, a, c) => tqStep(j, a, c).forEach(([n, x, y]) => { if (!b[n]) look(n, x, y); else if (b[n].t === "G" && b[n].p !== q.p) out.add(n); });
    look(i, 1, 0);
  }
  if (q.t === "S") {
    const moves = k === q.p ? [[1, 0]] : [[-1, 0], [0, 1], [0, -1]];
    moves.forEach(([a, c]) => tqStep(i, a, c).forEach(([n]) => add(n)));
  }
  return [...out];
}
function tqInCheck(b, p) {
  const k = b.findIndex(q => q && q.p === p && q.t === "G");
  return b.some((q, i) => q && q.p !== p && tqTargets(b, i).includes(k));
}
function tqMoves(s) {
  return s.board.flatMap((q, i) => q?.p === s.turn ? tqTargets(s.board, i).filter(j => {
    const b = s.board.slice(); b[j] = b[i]; b[i] = null;
    return s.board[j]?.t === "G" || !tqInCheck(b, s.turn);
  }).map(j => i + "-" + j) : []);
}
function tqRemove(s, p) { s.out[p] = true; s.board.forEach((q, i) => { if (q?.p === p) s.board[i] = null; }); }
function tqNext(s) {
  for (;;) {
    const left = [0, 1, 2].filter(p => !s.out[p]);
    if (left.length === 1) { s.winner = left[0]; s.why = "Người sống sót cuối cùng"; return; }
    do s.turn = (s.turn + 1) % 3; while (s.out[s.turn]);
    if (tqMoves(s).length) break;
    tqRemove(s, s.turn);
  }
  s.check = tqInCheck(s.board, s.turn);
}
function tqPlay(s, m) {
  if (s.winner !== null) return;
  if (m.startsWith("x:")) { const p = +m.slice(2); tqRemove(s, p); const left = [0, 1, 2].filter(k => !s.out[k]); if (left.length === 1 || s.turn === p) tqNext(s); return; }
  const [i, j] = m.split("-").map(Number), taken = s.board[j];
  s.captured = !!taken; s.board[j] = s.board[i]; s.board[i] = null; s.last = j;
  if (taken?.t === "G") tqRemove(s, taken.p);
  if (++s.plies >= 450) { s.winner = -1; s.why = "Ván quá dài"; return; }
  tqNext(s);
}
function tqDraw(box, s, myTurn, count) {
  const moves = myTurn ? tqMoves(s) : [], me = Math.max(0, G.seats.indexOf(uid));
  const turn = k => ((k - me + 3) % 3) * 120;
  const at = (k, r, f) => hexPoint((f - 4) / 4, r / 4 * .84, turn(k)); // chừa khoảng giữa làm sông
  const xy = i => at(...tqAt(i));
  const line = (a, b, cls = "") => `<line class="${cls}" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`;
  let lines = "";
  for (let k = 0; k < 3; k++) {
    for (let r = 0; r < 5; r++) for (let f = 0; f < 8; f++) lines += line(at(k, r, f), at(k, r, f + 1));
    for (let f = 0; f < 9; f++) {
      for (let r = 0; r < 4; r++) lines += line(at(k, r, f), at(k, r + 1, f));
      tqStep(tqPos(k, 4, f), 1, 0).forEach(([n]) => { if (k < (n / 45 | 0)) lines += line(at(k, 4, f), xy(n), "bridge"); });
    }
    for (const f of [3, 5]) lines += line(at(k, 0, f), at(k, 1, 4)) + line(at(k, 1, 4), at(k, 2, 8 - f));
  }
  // lãnh thổ ba nước, cung tướng và dòng sông ở giữa
  const poly = (cls, pts) => `<polygon class="${cls}" points="${pts.map(p => p.join()).join(" ")}"/>`;
  let land = "";
  for (let k = 0; k < 3; k++) {
    land += poly("land k" + k, [at(k, 0, 0), at(k, 0, 4), at(k, 0, 8), at(k, 4, 8), at(k, 4, 4), at(k, 4, 0)]);
    land += poly("palace", [at(k, 0, 3), at(k, 0, 5), at(k, 2, 5), at(k, 2, 4), at(k, 2, 3)]);
    const [x, y] = at(k, 1.5, 1.5), [x2, y2] = at(k, 1.5, 6.5);
    land += `<text class="realm k${k}" x="${x}" y="${y + .35}">${XQ_TQ[k].G}</text><text class="realm k${k}" x="${x2}" y="${y2 + .35}">${XQ_TQ[k].G}</text>`;
  }
  const river = `<polygon class="water" points="${[0, 1, 2].flatMap(k => [at(k, 4, 0), at(k, 4, 4), at(k, 4, 8)].map(p => p.join())).join(" ")}"/>`;
  box.innerHTML = `<svg viewBox="-9 -7.9 18 15.8"><defs><pattern id="tqWood" patternUnits="userSpaceOnUse" x="-9" y="-9" width="18" height="18"><image href="images/go.jpg" width="18" height="18" preserveAspectRatio="xMidYMid slice"/></pattern>
    <radialGradient id="tqDisc" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fffbea"/><stop offset=".7" stop-color="#f1d599"/><stop offset="1" stop-color="#b8863f"/></radialGradient></defs>
    <polygon class="rim" points="${hexOutline(1.09)}"/>${river}<text class="river" y=".25">楚河漢界</text>${land}${lines}${s.board.map((q, i) => `<g transform="translate(${xy(i)})"><circle class="spot" r=".42"/>${q ? `<circle class="side" cy=".08" r=".4"/><circle class="man p${q.p}" r=".4"/><circle class="ring r${q.p}" r=".3"/><text class="t${q.p}" y=".16">${XQ_TQ[q.p][q.t]}</text>` : ""}</g>`).join("")}</svg>`;
  box.querySelectorAll("g").forEach((g, i) => pickMove(box, s, moves, i, g, myTurn, count));
}
const XQ_TQ = [
  { R: "車", H: "馬", E: "相", A: "仕", G: "蜀", C: "炮", S: "兵" },
  { R: "車", H: "馬", E: "象", A: "士", G: "魏", C: "砲", S: "卒" },
  { R: "車", H: "馬", E: "象", A: "士", G: "吳", C: "砲", S: "勇" }];
Object.assign(EXTRA, { tamquoc: { name: "Cờ Tướng Tam Quốc", colors: ["Thục (đỏ)", "Ngụy (xanh)", "Ngô (đen)"], cols: 1, init: newTamquoc, legal: tqMoves, play: tqPlay, draw: tqDraw } });
