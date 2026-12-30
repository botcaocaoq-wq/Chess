// ===== CỜ XO (bàn n×n, n do người chơi nhập, 3 đến 50) =====
const XO_MAX = 50, XO_DEFAULT = 15;
const xoSize = v => Math.max(3, Math.min(XO_MAX, Math.floor(+v) || XO_DEFAULT));
const xoNeed = n => n === 3 ? 3 : n <= 5 ? 4 : 5;
function newXo() { const n = xoSize(G.size), s = base(n, n); s.need = xoNeed(n); return s; }
const xoMoves = s => s.board.map((q, i) => q ? null : String(i)).filter(Boolean);
function xoPlay(s, m) {
  const i = +m; if (s.winner !== null || s.board[i]) return;
  s.board[i] = { p: s.turn }; s.last = i;
  if (lineWin(s, i, s.need)) { s.winner = s.turn; s.why = "Đủ " + s.need + " ô thẳng hàng"; }
  else if (s.board.every(Boolean)) { s.winner = -1; s.why = "Hết chỗ"; }
  s.turn ^= 1;
}
function xoDraw(box, s, myTurn, count) {
  box.style.setProperty("--n", s.cols);
  s.board.forEach((q, i) => {
    const c = div(box, "xc", q ? (q.p ? '<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="3.3"/></svg>' : '<svg viewBox="0 0 10 10"><path d="M2 2L8 8M8 2L2 8"/></svg>') : "", () => { if (myTurn && !s.board[i]) push(String(i), count); });
    c.dataset.i = i; if (q) c.classList.add("p" + q.p);
    if (i === s.last) c.classList.add("last");
  });
}
Object.assign(EXTRA, { xo: { name: "Cờ XO", colors: ["X", "O"], cols: 15, init: newXo, legal: xoMoves, play: xoPlay, draw: xoDraw } });
