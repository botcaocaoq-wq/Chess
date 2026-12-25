// ===== LUẬT CỜ VÂY =====
const KOMI = 7.5;
function neighbors(i, n) {
  const x = i % n, y = (i / n) | 0, r = [];
  if (x > 0) r.push(i - 1); if (x < n - 1) r.push(i + 1);
  if (y > 0) r.push(i - n); if (y < n - 1) r.push(i + n);
  return r;
}
function group(b, i, n) {
  const stones = [i], seen = new Set(stones), libs = new Set();
  for (let k = 0; k < stones.length; k++)
    for (const j of neighbors(stones[k], n)) {
      if (b[j] === ".") libs.add(j);
      else if (b[j] === b[i] && !seen.has(j)) { seen.add(j); stones.push(j); }
    }
  return { stones, libs: libs.size };
}
// per = số nước mỗi người đi trong một lượt (1v1: 1, đánh đội 2v2: 2)
function newGo(n, per = 1) {
  const board = Array(n * n).fill(".");
  return { n, per, ply: 0, board, turn: "B", passes: 0, caps: { B: 0, W: 0 }, history: new Set([board.join("")]), last: -1 };
}
// vị trí người chơi đang tới lượt: 1v1 là 0,1; 2v2 là 0,1,2,3 (chẵn = Đen)
const goSeat = (s, count) => Math.floor(s.ply / s.per) % count;
function goAdvance(s, skip) {
  s.ply = skip ? (Math.floor(s.ply / s.per) + 1) * s.per : s.ply + 1;
  s.turn = Math.floor(s.ply / s.per) % 2 ? "W" : "B";
}
// trả về null nếu hợp lệ, ngược lại trả về lý do
function goPlay(s, m) {
  if (m === "resume") { s.passes = 0; return null; }
  if (m === "pass") { s.passes++; s.last = -1; goAdvance(s, true); return null; }
  const me = s.turn, op = me === "B" ? "W" : "B", i = +m;
  if (s.board[i] !== ".") return "Ô đã có quân";
  const b = s.board.slice(); b[i] = me; let taken = 0;
  for (const j of neighbors(i, s.n))
    if (b[j] === op) { const g = group(b, j, s.n); if (!g.libs) { g.stones.forEach(k => b[k] = "."); taken += g.stones.length; } }
  if (!group(b, i, s.n).libs) return "Nước tự sát không được phép";
  const key = b.join("");
  if (s.history.has(key)) return "Luật Ko: không được lặp lại thế cờ cũ";
  s.history.add(key); s.board = b; s.caps[me] += taken; s.passes = 0; s.last = i;
  goAdvance(s, false);
  return null;
}
const goCopy = s => ({ ...s, board: s.board.slice(), caps: { ...s.caps }, history: new Set(s.history) });
// tính điểm vùng (quân sống + đất), Trắng được cộng komi
function goScore(s, dead) {
  const b = s.board.map((c, i) => dead[i] ? "." : c), score = { B: 0, W: KOMI }, seen = new Set(), owner = {};
  for (let i = 0; i < b.length; i++) {
    if (b[i] !== ".") { score[b[i]]++; continue; }
    if (seen.has(i)) continue;
    const area = [i], edge = new Set(); seen.add(i);
    for (let k = 0; k < area.length; k++)
      for (const j of neighbors(area[k], s.n)) {
        if (b[j] !== ".") edge.add(b[j]);
        else if (!seen.has(j)) { seen.add(j); area.push(j); }
      }
    if (edge.size === 1) { const c = [...edge][0]; score[c] += area.length; area.forEach(k => owner[k] = c); }
  }
  return { ...score, owner };
}
