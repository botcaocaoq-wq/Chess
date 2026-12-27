// ===== LUẬT CỜ THÚ (bàn 7×9) =====
// hạng: 1 Chuột, 2 Mèo, 3 Chó, 4 Sói, 5 Báo, 6 Cọp, 7 Sư Tử, 8 Voi
const JG_ICON = ["", "鼠", "貓", "狗", "狼", "豹", "虎", "獅", "象"];
const JG_NAME = ["", "Chuột", "Mèo", "Chó", "Sói", "Báo", "Cọp", "Sư Tử", "Voi"];
const jgWater = (x, y) => y >= 3 && y <= 5 && (x === 1 || x === 2 || x === 4 || x === 5);
const JG_DEN = [59, 3]; // hang của người chơi 0 (dưới) và 1 (trên)
const JG_TRAP = [[58, 60, 52], [2, 4, 10]];
function newJungle() {
  const s = { board: Array(63).fill(null), turn: 0, winner: null, why: "", last: -1, captured: false, quiet: 0 };
  [[0, 0, 7], [6, 0, 6], [1, 1, 3], [5, 1, 2], [0, 2, 1], [2, 2, 5], [4, 2, 4], [6, 2, 8]].forEach(([x, y, r]) => {
    s.board[y * 7 + x] = { p: 1, r }; s.board[(8 - y) * 7 + 6 - x] = { p: 0, r };
  });
  return s;
}
function jgMoves(s) {
  const out = [];
  s.board.forEach((q, i) => {
    if (!q || q.p !== s.turn) return;
    const x = i % 7, y = (i / 7) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      let a = x + dx, b = y + dy;
      if (a < 0 || a > 6 || b < 0 || b > 8) continue;
      if (jgWater(a, b)) {
        if (q.r === 6 || q.r === 7) { // Cọp, Sư Tử nhảy qua sông, trừ khi có Chuột chắn
          let blocked = false;
          while (jgWater(a, b)) { if (s.board[b * 7 + a]) blocked = true; a += dx; b += dy; }
          if (blocked) continue;
        } else if (q.r !== 1) continue;
      }
      const j = b * 7 + a, o = s.board[j];
      if (j === JG_DEN[q.p]) continue;
      if (o) {
        if (o.p === q.p || jgWater(x, y) !== jgWater(a, b)) continue;
        const trapped = JG_TRAP[q.p].includes(j);
        const beats = trapped || (q.r === 1 && o.r === 8) || (q.r >= o.r && !(q.r === 8 && o.r === 1));
        if (!beats) continue;
      }
      out.push(i + "-" + j);
    }
  });
  return out;
}
function jgPlay(s, m) {
  const [i, j] = m.split("-").map(Number), q = s.board[i];
  s.captured = !!s.board[j]; s.quiet = s.captured ? 0 : s.quiet + 1;
  s.board[j] = q; s.board[i] = null; s.last = j; s.turn = 1 - q.p;
  if (j === JG_DEN[1 - q.p]) { s.winner = q.p; s.why = "Vào được hang đối thủ"; }
  else if (!jgMoves(s).length) { s.winner = q.p; s.why = "Đối thủ hết quân hoặc hết nước"; }
  else if (s.quiet >= 100) { s.winner = -1; s.why = "Quá lâu không ăn quân"; }
}
