// ===== LUẬT CỜ GÁNH (bàn 5×5) =====
function newGanh() {
  const s = { board: Array(25).fill(null), turn: 0, winner: null, why: "", last: -1, captured: false, plies: 0 };
  [20, 21, 22, 23, 24, 15, 19, 10].forEach(i => s.board[i] = { p: 0 });
  [0, 1, 2, 3, 4, 5, 9, 14].forEach(i => s.board[i] = { p: 1 });
  return s;
}
// các điểm nối trực tiếp: ngang, dọc; chéo chỉ ở điểm có (x+y) chẵn
function ganhNear(i) {
  const x = i % 5, y = (i / 5) | 0, dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].concat((x + y) % 2 ? [] : [[1, 1], [-1, -1], [1, -1], [-1, 1]]);
  return dirs.map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => a >= 0 && a < 5 && b >= 0 && b < 5).map(([a, b]) => b * 5 + a);
}
const ganhMoves = s => s.board.flatMap((q, i) => q?.p === s.turn ? ganhNear(i).filter(j => !s.board[j]).map(j => i + "-" + j) : []);
function ganhPlay(s, m) {
  const [i, j] = m.split("-").map(Number), me = s.turn;
  s.board[j] = s.board[i]; s.board[i] = null; s.last = j; s.captured = false;
  const flip = k => { s.board[k] = { p: me }; s.captured = true; };
  const near = ganhNear(j);
  for (const a of near) { // gánh: hai quân địch ở hai phía đối diện
    const b = 2 * j - a;
    if (b > a && near.includes(b) && s.board[a]?.p === 1 - me && s.board[b]?.p === 1 - me) { flip(a); flip(b); }
  }
  const seen = new Set(); // vây: nhóm quân địch không còn đường đi
  s.board.forEach((q, k) => {
    if (q?.p !== 1 - me || seen.has(k)) return;
    const group = [k]; seen.add(k); let free = false;
    for (let n = 0; n < group.length; n++) for (const t of ganhNear(group[n])) {
      if (!s.board[t]) free = true;
      else if (s.board[t].p === 1 - me && !seen.has(t)) { seen.add(t); group.push(t); }
    }
    if (!free) group.forEach(flip);
  });
  s.turn = 1 - me; s.plies++;
  const count = [0, 1].map(p => s.board.filter(q => q?.p === p).length);
  if (!count[1 - me]) { s.winner = me; s.why = "Ăn hết quân"; }
  else if (!ganhMoves(s).length) { s.winner = me; s.why = "Đối thủ hết nước đi"; }
  else if (s.plies >= 200) { s.winner = count[0] === count[1] ? -1 : count[0] > count[1] ? 0 : 1; s.why = `Hết 200 nước: ${count[0]} - ${count[1]}`; }
}
