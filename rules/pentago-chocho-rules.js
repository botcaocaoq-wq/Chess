// ===== PENTAGO (CỜ XOAY) VÀ CỜ CHÓ =====
function newPentago() { return base(6, 6); }
const ptFive = (b, p) => b.some((q, i) => q?.p === p && [[1, 0], [0, 1], [1, 1], [1, -1]].some(([dx, dy]) => [0, 1, 2, 3, 4].every(k => { const x = i % 6 + dx * k, y = (i / 6 | 0) + dy * k; return x >= 0 && x < 6 && y >= 0 && y < 6 && b[y * 6 + x]?.p === p; })));
function ptRotate(b, quad, ccw) {
  const ox = (quad % 2) * 3, oy = (quad >> 1) * 3, old = b.slice();
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) {
    const [nx, ny] = ccw ? [y, 2 - x] : [2 - y, x];
    b[(oy + ny) * 6 + ox + nx] = old[(oy + y) * 6 + ox + x];
  }
}
// nước đi "ô:góc:chiều"; nếu đặt là thắng luôn thì chỉ cần "ô"
function ptMoves(s) {
  return s.board.flatMap((q, i) => {
    if (q) return [];
    const b = s.board.slice(); b[i] = { p: s.turn };
    return ptFive(b, s.turn) ? [String(i)] : [0, 1, 2, 3].flatMap(k => [`${i}:${k}:0`, `${i}:${k}:1`]);
  });
}
function ptPlay(s, m) {
  if (s.winner !== null) return;
  const [i, quad, ccw] = m.split(":").map(Number);
  s.board[i] = { p: s.turn }; s.last = i; s.captured = false;
  if (quad >= 0) ptRotate(s.board, quad, ccw);
  const a = ptFive(s.board, 0), b = ptFive(s.board, 1);
  if (a || b) { s.winner = a && b ? -1 : a ? 0 : 1; s.why = a && b ? "Cả hai cùng đủ 5" : "Đủ 5 quân"; return; }
  if (s.board.every(Boolean)) { s.winner = -1; s.why = "Hết chỗ"; return; }
  s.turn = 1 - s.turn;
}
function ptDraw(box, s, myTurn, count) {
  const moves = myTurn ? ptMoves(s) : [];
  s.board.forEach((q, i) => {
    const x = i % 6, y = i / 6 | 0, pending = i === sel && !q;
    const c = div(box, "pg" + (x === 2 ? " gapr" : "") + (y === 2 ? " gapb" : ""), q || pending ? `<span class="pc p${q ? q.p : s.turn}${pending ? " ghost" : ""}"></span>` : "", () => {
      if (!myTurn || q) return;
      if (moves.includes(String(i))) return push(String(i), count);
      sel = i; redraw();
    });
    c.dataset.i = i;
    if (i === s.last) c.classList.add("last");
  });
  if (myTurn && typeof sel === "number" && !s.board[sel]) {
    const bar = div(box, "ptbar", "<small>Chọn góc để xoay:</small>");
    ["↖ Trên trái", "↗ Trên phải", "↙ Dưới trái", "↘ Dưới phải"].forEach((name, k) => [0, 1].forEach(ccw => addButton(bar, `${name} ${ccw ? "⟲" : "⟳"}`, () => push(`${sel}:${k}:${ccw}`, count))));
  }
}

// ----- CỜ CHÓ: 4 góc + tâm, cạnh trái là "cạnh có chó" nên không đi được -----
const CCHO_LINES = [[0, 2], [2, 8], [6, 8], [0, 4], [4, 8], [2, 4], [4, 6]];
function newCocho() { const s = base(3, 3); [6, 8].forEach(i => s.board[i] = { p: 0 }); [0, 2].forEach(i => s.board[i] = { p: 1 }); s.plies = 0; return s; }
function cchoMoves(s) {
  return CCHO_LINES.flatMap(([a, b]) => [[a, b], [b, a]]).filter(([a, b]) => s.board[a]?.p === s.turn && !s.board[b]).map(m => m.join("-"));
}
function cchoPlay(s, m) {
  if (s.winner !== null) return;
  const [i, j] = m.split("-").map(Number);
  s.board[j] = s.board[i]; s.board[i] = null; s.last = j; s.turn = 1 - s.turn;
  if (!cchoMoves(s).length) { s.winner = 1 - s.turn; s.why = "Đối thủ hết đường đi"; }
  else if (++s.plies >= 100) { s.winner = -1; s.why = "Quá 100 nước"; }
}
function cchoDraw(box, s, myTurn, count) {
  const moves = myTurn ? cchoMoves(s) : [];
  const flip = G.seats.indexOf(uid) === 1;
  const path = CCHO_LINES.map(l => "M" + l.map(i => (i % 3) + " " + (i / 3 | 0)).join("L")).join("");
  box.insertAdjacentHTML("beforeend", `<svg class="deco" viewBox="-.5 -.5 3 3"><rect class="frame" x="-.3" y="-.3" width="2.6" height="2.6" rx=".16"/>
    <g ${flip ? 'transform="rotate(180 1 1)"' : ""}><path class="pond" d="M-.02 .2Q-.42 1 -.02 1.8Q.3 1 -.02 .2Z"/></g>
    <path class="road" d="${path}"/>${[0, 2, 4, 6, 8].map(i => `<circle class="node" cx="${i % 3}" cy="${i / 3 | 0}" r=".23"/>`).join("")}
    <path class="pondDog" transform="translate(${flip ? 1.9 : -.22} .78) scale(.00063)" d="${ART["sitting-dog"].match(/ d="([^"]+)"/)[1]}"/>
    <text x="${flip ? 2.06 : -.06}" y="1.3">CHÓ</text></svg>`);
  viewOrder(9).forEach(i => {
    if (i % 2) return void div(box, "pt off");
    const q = s.board[i];
    pickMove(box, s, moves, i, div(box, "pt", q ? `<span class="pc p${q.p}">${gi("sitting-dog")}</span>` : ""), myTurn, count);
  });
}
Object.assign(EXTRA, {
  pentago: { name: "Pentago", colors: ["Đen", "Trắng"], cols: 6, init: newPentago, legal: ptMoves, play: ptPlay, draw: ptDraw,
    text: s => "Pentago. You are player 2. Move cell:quadrant:direction (0 cw, 1 ccw); cell=row*6+column.\n" + Array.from({ length: 6 }, (_, y) => s.board.slice(y * 6, y * 6 + 6).map(q => q ? q.p + 1 : ".").join(" ")).join("\n") },
  cocho: { name: "Cờ Chó", colors: ["Đỏ", "Đen"], cols: 3, init: newCocho, legal: cchoMoves, play: cchoPlay, draw: cchoDraw,
    text: s => "Vietnamese blocking game Co Cho on 5 points (0,2,4,6,8 of a 3x3 grid). You are player 2. Board: " + s.board.map((q, i) => q ? i + ":p" + (q.p + 1) : "").filter(Boolean).join(" ") }
});
