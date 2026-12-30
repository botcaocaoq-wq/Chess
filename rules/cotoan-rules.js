// ===== CỜ TOÁN VIỆT NAM (bàn 9×11, mỗi bên quân 0..9) =====
const TOAN_GOAL = 20; // đạt 20 điểm cũng thắng
function newCotoan() {
  const s = { cols: 9, board: Array(99).fill(null), turn: 0, winner: null, why: "", last: -1, captured: false, score: [0, 0], plies: 0 };
  for (let k = 0; k < 9; k++) { s.board[90 + k] = { p: 0, v: k + 1 }; s.board[8 - k] = { p: 1, v: k + 1 }; }
  s.board[9 * 9 + 4] = { p: 0, v: 0 }; s.board[9 + 4] = { p: 1, v: 0 };
  return s;
}
// các khoảng cách ăn quân tạo được từ quân a và quân đỡ b
function toanResults(a, b) {
  const r = [(a + b) % 10, (a * b) % 10];
  if (a > b) r.push(a - b);
  if (b > 0 && a > b) r.push(Math.floor(a / b), a % b);
  return r.filter(n => n > 0);
}
function toanTargets(s, i) {
  const q = s.board[i], out = new Set();
  if (!q.v) return [];
  const x0 = i % 9, y0 = i / 9 | 0;
  const at = (x, y) => x >= 0 && x < 9 && y >= 0 && y < 11 ? y * 9 + x : -1;
  for (const [dx, dy] of DIRS8) {
    // đi: tối đa bằng trị số, không nhảy qua quân
    for (let k = 1; k <= q.v; k++) { const j = at(x0 + dx * k, y0 + dy * k); if (j < 0 || s.board[j]) break; out.add(j); }
    // ăn: cần quân mình đứng liền trước theo hướng đó, địch cách quân đỡ đúng bằng kết quả phép tính
    const b = at(x0 + dx, y0 + dy);
    if (b < 0 || s.board[b]?.p !== q.p) continue;
    for (const n of toanResults(q.v, s.board[b].v)) {
      let k = 2, j = at(x0 + dx * k, y0 + dy * k);
      while (k < n + 1 && j >= 0 && !s.board[j]) { k++; j = at(x0 + dx * k, y0 + dy * k); }
      if (k === n + 1 && j >= 0 && s.board[j] && s.board[j].p !== q.p) out.add(j);
    }
  }
  return [...out];
}
const toanMoves = s => s.board.flatMap((q, i) => q?.p === s.turn ? toanTargets(s, i).map(j => i + "-" + j) : []);
function toanPlay(s, m) {
  if (s.winner !== null) return;
  const [i, j] = m.split("-").map(Number), taken = s.board[j];
  s.captured = !!taken; if (taken) s.score[s.turn] += taken.v;
  s.board[j] = s.board[i]; s.board[i] = null; s.last = j;
  if (taken && taken.v === 0) { s.winner = s.turn; s.why = "Bắt được quân 0"; return; }
  if (s.score[s.turn] >= TOAN_GOAL) { s.winner = s.turn; s.why = "Đạt " + TOAN_GOAL + " điểm"; return; }
  s.turn = 1 - s.turn;
  if (++s.plies >= 300) { s.winner = s.score[0] === s.score[1] ? -1 : s.score[0] > s.score[1] ? 0 : 1; s.why = "Hết 300 nước, tính điểm"; }
  else if (!toanMoves(s).length) { s.winner = 1 - s.turn; s.why = "Đối thủ hết nước đi"; }
}
// chấm trên quân: quân số mấy có bấy nhiêu chấm, quân 0 là vòng tròn
const TOAN_DOTS = [[], [4], [3, 5], [3, 4, 5], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8], [0, 2, 3, 4, 5, 6, 8], [0, 1, 2, 3, 5, 6, 7, 8], [0, 1, 2, 3, 4, 5, 6, 7, 8]];
const toanFace = v => `<svg viewBox="0 0 30 30">${v ? TOAN_DOTS[v].map(k => `<circle cx="${8 + (k % 3) * 7}" cy="${8 + (k / 3 | 0) * 7}" r="2.4"/>`).join("") : '<circle class="ring" cx="15" cy="15" r="6.5"/>'}</svg>`;
function toanDraw(box, s, myTurn, count) {
  const moves = myTurn ? toanMoves(s) : [];
  div(box, "info", `Điểm: ${EXTRA.cotoan.colors[0]} ${s.score[0]} · ${EXTRA.cotoan.colors[1]} ${s.score[1]} (đủ ${TOAN_GOAL} là thắng)`);
  const flip = G.seats.indexOf(uid) === 1;
  viewOrder(99).forEach((i, v) => {
    const q = s.board[i], x = i % 9, y = i / 9 | 0;
    const c = div(box, "tn" + ((x + y) % 2 ? " odd" : "") + (i === 85 || i === 13 ? " home" : ""), q ? `<span class="num p${q.p}" title="Quân ${q.v}">${toanFace(q.v)}</span>` : "");
    if (v % 9 === 0) c.insertAdjacentHTML("beforeend", `<em class="ry">${11 - y}</em>`);
    if ((v / 9 | 0) === 10) c.insertAdjacentHTML("beforeend", `<em class="rx">${"abcdefghi"[x]}</em>`);
    pickMove(box, s, moves, i, c, myTurn, count);
  });
}
Object.assign(EXTRA, {
  cotoan: { name: "Cờ Toán", colors: ["Đỏ", "Xanh"], cols: 9, init: newCotoan, legal: toanMoves, play: toanPlay, draw: toanDraw,
    text: s => "Vietnamese math chess. You are player 2 (b). Index=row*9+column. Capture the enemy 0.\n" + Array.from({ length: 11 }, (_, y) => s.board.slice(y * 9, y * 9 + 9).map(q => q ? (q.p ? "b" : "a") + q.v : "..").join(" ")).join("\n") }
});
