// Luật cờ vây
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
function newGo(n) {
  const board = Array(n * n).fill(".");
  return { n, board, turn: "B", passes: 0, caps: { B: 0, W: 0 }, history: new Set([board.join("")]), last: -1 };
}
// trả về null nếu hợp lệ, ngược lại trả về lý do
function goPlay(s, m) {
  if (m === "resume") { s.passes = 0; return null; }
  const me = s.turn, op = me === "B" ? "W" : "B";
  if (m === "pass") { s.passes++; s.turn = op; s.last = -1; return null; }
  const i = +m;
  if (s.board[i] !== ".") return "Ô đã có quân";
  const b = s.board.slice(); b[i] = me; let taken = 0;
  for (const j of neighbors(i, s.n))
    if (b[j] === op) { const g = group(b, j, s.n); if (!g.libs) { g.stones.forEach(k => b[k] = "."); taken += g.stones.length; } }
  if (!group(b, i, s.n).libs) return "Nước tự sát không được phép";
  const key = b.join("");
  if (s.history.has(key)) return "Luật Ko: không được lặp lại thế cờ cũ";
  s.history.add(key); s.board = b; s.caps[me] += taken; s.passes = 0; s.turn = op; s.last = i;
  return null;
}
// luật tính điểm vùng (quân sống + đất), Trắng được cộng komi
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
