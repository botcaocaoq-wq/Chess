// ===== CỜ TƯ LỆNH (bản rút gọn: chưa có cõng quân / xếp chồng) =====
// Bàn 11×12. Cột 0-1 là biển, cột 2 là bờ biển, sông nằm giữa hàng 5 và 6, cầu ở cột 5 và 7.
const TL_NAME = { C: "Tư Lệnh", I: "Bộ binh", T: "Xe tăng", M: "Dân quân", E: "Công binh", A: "Pháo", G: "Cao xạ", S: "Tên lửa", F: "Không quân", N: "Hải quân", H: "Sở chỉ huy" };
const TL_SHORT = { C: "TL", I: "BB", T: "XT", M: "DQ", E: "CB", A: "PB", G: "CX", S: "TLa", F: "KQ", N: "HQ", H: "SCH" };
const TL_RANGE = { C: 11, I: 1, T: 2, M: 1, E: 1, A: 3, G: 1, S: 2, F: 4, N: 4, H: 0 };
const TL_DIAG = "MAFN", TL_HEAVY = "AGS";
// vị trí bên Xanh (cột, hàng), bên Đỏ đối xứng qua sông
const TL_SETUP = { I: [[1, 4], [9, 4]], M: [[5, 4]], T: [[4, 3], [6, 3]], A: [[3, 3], [7, 3]], E: [[2, 4], [8, 4]], F: [[3, 2], [7, 2]], G: [[2, 2], [8, 2]], S: [[5, 2]], N: [[0, 1], [1, 3]], H: [[4, 1], [6, 1]], C: [[5, 0]] };
function newTulenh() {
  const s = { cols: 11, board: Array(132).fill(null), turn: 0, winner: null, why: "", last: -1, captured: false, check: false, plies: 0 };
  for (const [t, list] of Object.entries(TL_SETUP)) for (const [x, y] of list) { s.board[y * 11 + x] = { p: 1, t }; s.board[(11 - y) * 11 + x] = { p: 0, t }; }
  return s;
}
const tlCanStand = (t, x) => t === "F" ? true : t === "N" ? x <= 2 : x >= 2;
// ô (x,y) có nằm trong vùng phòng không của phe địch không
function tlFlak(b, side, x, y) {
  return b.some((q, i) => {
    if (!q || q.p === side || !"GSN".includes(q.t)) return false;
    const dx = Math.abs(i % 11 - x), dy = Math.abs((i / 11 | 0) - y);
    return q.t === "S" ? (dx === 0 && dy <= 2) || (dy === 0 && dx <= 2) || (dx === 1 && dy === 1) : dx + dy <= 1;
  });
}
function tlTargets(b, i) {
  const q = b[i], x0 = i % 11, y0 = i / 11 | 0, out = new Set();
  if (q.t === "H") return [];
  const range = TL_RANGE[q.t] + (q.h ? 1 : 0), diag = q.h || TL_DIAG.includes(q.t);
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].concat(diag ? [[1, 1], [1, -1], [-1, 1], [-1, -1]] : []);
  for (const [dx, dy] of dirs) {
    let blocked = false, flak = false;
    for (let k = 1; k <= range; k++) {
      const x = x0 + dx * k, y = y0 + dy * k;
      if (x < 0 || x > 10 || y < 0 || y > 11) break;
      const j = y * 11 + x, o = b[j];
      // quân nặng muốn qua sông mà không ăn quân thì phải đi thẳng qua cầu
      const river = TL_HEAVY.includes(q.t) && (y0 <= 5) !== (y <= 5) && !(dx === 0 && (x === 5 || x === 7));
      if (q.t === "F" && !q.h && tlFlak(b, q.p, x, y)) flak = true;
      if (o) {
        const gun = q.t === "N" && !tlCanStand("N", x) && k <= 3 + (q.h ? 1 : 0); // hải quân bắn lên bờ
        if (o.p !== q.p && !blocked && (tlCanStand(q.t, x) || gun) && !(q.t === "C" && k > 1)) out.add(j);
        else if (o.p !== q.p && blocked && q.t === "A") out.add(j); // pháo bắn vượt qua vật cản
        if (!"FNA".includes(q.t)) break;
        blocked = q.t === "A";
      } else if (!blocked && !river && tlCanStand(q.t, x) && !flak) out.add(j);
      if (q.t === "N" && x > 2 && k > 3) break;
    }
  }
  return [...out];
}
const tlCommander = (b, p) => b.findIndex(q => q && q.p === p && q.t === "C");
function tlInCheck(b, p) {
  const k = tlCommander(b, p), other = tlCommander(b, 1 - p);
  if (k < 0) return true;
  if (other >= 0 && other % 11 === k % 11) { // hai Tư Lệnh không được nhìn thẳng nhau
    let j = Math.min(k, other) + 11; while (j < Math.max(k, other) && !b[j]) j += 11;
    if (j === Math.max(k, other)) return true;
  }
  return b.some((q, i) => q && q.p !== p && tlTargets(b, i).includes(k));
}
// thực hiện nước đi trên một bàn cờ
function tlApply(b, i, j) {
  const q = b[i], o = b[j];
  if (o && !tlCanStand(q.t, j % 11)) b[j] = null; // bắn tại chỗ
  else if (o && q.t === "F" && !q.h && tlFlak(b, q.p, j % 11, j / 11 | 0)) { b[i] = null; b[j] = null; } // cảm tử trong vùng phòng không
  else { b[j] = q; b[i] = null; }
}
function tlMoves(s) {
  return s.board.flatMap((q, i) => q?.p === s.turn ? tlTargets(s.board, i).filter(j => {
    const b = s.board.slice(); tlApply(b, i, j);
    return s.board[j]?.t === "C" || !tlInCheck(b, s.turn);
  }).map(j => i + "-" + j) : []);
}
function tlDefeated(b, p) {
  const has = types => b.some(q => q && q.p === p && types.includes(q.t));
  return !has("C") ? "Mất Tư Lệnh" : !has("N") ? "Mất hết Hải quân" : !has("F") ? "Mất hết Không quân" : !has("AIT") ? "Mất hết Lục quân" : "";
}
function tlPlay(s, m) {
  if (s.winner !== null) return;
  const [i, j] = m.split("-").map(Number), p = s.turn;
  s.captured = !!s.board[j]; tlApply(s.board, i, j); s.last = j;
  const enemy = tlCommander(s.board, 1 - p);
  // quân nào chiếu được Tư Lệnh thì thành quân anh hùng
  if (enemy >= 0) s.board.forEach((q, k) => { if (q && q.p === p && tlTargets(s.board, k).includes(enemy)) s.board[k] = { ...q, h: true }; });
  for (const side of [1 - p, p]) { const why = tlDefeated(s.board, side); if (why) { s.winner = 1 - side; s.why = why; return; } }
  s.turn = 1 - p; s.check = tlInCheck(s.board, s.turn);
  if (++s.plies >= 400) { s.winner = -1; s.why = "Quá 400 nước"; }
  else if (!tlMoves(s).length) { s.winner = p; s.why = s.check ? "Chiếu bí" : "Đối thủ hết nước đi"; }
}
// hình vẽ trên quân (khung -1..1)
const TL_ICON = {
  C: "M0-.9L.22-.3H.86L.34.08L.53.7L0 .32L-.53.7L-.34.08L-.86-.3H-.22Z",
  I: "M-.2-.6a.22.22 0 1 0 .44 0a.22.22 0 1 0-.44 0ZM-.35-.3H.35L.3.25H.2L.25.75H.05L0 .35L-.05.75H-.25L-.2.25H-.3ZM.42-.8h.12v1.3H.42Z",
  T: "M-.8.1H.8L.65.55H-.65ZM-.35-.35H.3L.4.05H-.45ZM.25-.25H.95V-.1H.3Z",
  M: "M-.75.55L.55-.75L.72-.58L-.58.72ZM.75.55L-.55-.75L-.72-.58L.58.72Z",
  E: "M-.15-.8H.15V.3H.35L.25.75Q0 .95-.25.75L-.35.3H-.15Z",
  A: "M-.55.05L.65-.65L.8-.4L-.35.4ZM-.75.45a.33.33 0 1 0 .66 0a.33.33 0 1 0-.66 0Z",
  G: "M-.45-.8h.18v1h-.18ZM.27-.8h.18v1h-.18ZM-.65.2H.65L.5.55H-.5Z",
  S: "M0-.9Q.3-.55.25.1L.55.65H.15L0 .45L-.15.65H-.55L-.25.1Q-.3-.55 0-.9Z",
  F: "M0-.85L.13-.3L.9.15V.35L.13.12L.1.5L.35.7V.82L0 .72L-.35.82V.7L-.1.5L-.13.12L-.9.35V.15L-.13-.3Z",
  N: "M-.85.2H.85L.55.65H-.55ZM-.45-.15H.35V.2H-.45ZM-.08-.8H.08V-.15H-.08ZM.1-.75L.55-.55L.1-.4Z",
  H: "M-.75.6V.15Q0-.65.75.15V.6H.2V.2H-.2V.6ZM-.05-.9h.1v.6h-.1ZM.05-.9l.45.15-.45.2Z"
};
function tlDraw(box, s, myTurn, count) {
  const moves = myTurn ? tlMoves(s) : [], flip = G.seats.indexOf(uid) === 1;
  const sx = x => flip ? 10 - x : x, sy = y => flip ? 11 - y : y;
  const rect = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${c}"/>`;
  const seaX = flip ? 8.5 : -.5, coastX = flip ? 7.5 : 1.5;
  let bg = rect(-.6, -.6, 11.2, 12.2, "land") + rect(seaX, -.6, 2, 12.2, "sea") + rect(coastX, -.6, 1, 12.2, "coast");
  for (let x = 0; x <= 10; x++) bg += `<line x1="${x}" y1="0" x2="${x}" y2="11"/>`;
  for (let y = 0; y <= 11; y++) bg += `<line x1="0" y1="${y}" x2="10" y2="${y}"/>`;
  bg += rect(flip ? -.6 : 2.5, 5.28, flip ? 8.1 : 8.1, .44, "water");
  for (const x of [5, 7]) bg += rect(sx(x) - .28, 5.2, .56, .6, "bridge");
  const spots = s.board.map((q, i) => `<g transform="translate(${sx(i % 11)} ${sy(i / 11 | 0)})"><circle class="spot" r=".47"/>${q ? `<circle class="man p${q.p}${q.h ? " hero" : ""}" r=".45"/><path transform="translate(0 -.08) scale(.3)" d="${TL_ICON[q.t]}"/><text y=".34">${TL_SHORT[q.t]}</text><title>${TL_NAME[q.t]}</title>` : ""}</g>`);
  box.innerHTML = `<svg viewBox="-.6 -.6 11.2 12.2">${bg}${spots.join("")}</svg><p class="note">${Object.keys(TL_NAME).map(t => `${TL_SHORT[t]}: ${TL_NAME[t]}`).join(" · ")}</p>`;
  box.querySelectorAll("g").forEach((g, i) => pickMove(box, s, moves, i, g, myTurn, count));
}
Object.assign(EXTRA, {
  tulenh: { name: "Cờ Tư Lệnh", colors: ["Đỏ", "Xanh"], cols: 11, init: newTulenh, legal: tlMoves, play: tlPlay, draw: tlDraw,
    text: s => "Vietnamese Commander Chess. You are player 2 (b). Index=row*11+column.\n" + Array.from({ length: 12 }, (_, y) => s.board.slice(y * 11, y * 11 + 11).map(q => q ? (q.p ? "b" : "a") + q.t : "..").join(" ")).join("\n") }
});
