// ===== LUẬT CÁC LOẠI CỜ KHÁC: caro, cờ lật, thả 4 cột, cờ đam =====
// turn: 0 = người đi trước, 1 = người đi sau. board[i]: null | {p:0|1, k:vua}
const DIRS8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const base = (cols, rows) => ({ cols, rows, board: Array(cols * rows).fill(null), turn: 0, winner: null, why: "", last: -1, captured: false });
const cellAt = (s, x, y) => x >= 0 && y >= 0 && x < s.cols && y < s.rows ? y * s.cols + x : -1;
// đếm số quân liên tiếp theo một hướng, trả về [số quân, ô kế tiếp]
function run(s, i, dx, dy) {
  let x = i % s.cols, y = (i / s.cols) | 0, n = 0, j;
  const p = s.board[i].p;
  while ((j = cellAt(s, x += dx, y += dy)) >= 0 && s.board[j]?.p === p) n++;
  return [n, j];
}
function lineWin(s, i, need, caro) {
  return DIRS8.filter((_, k) => k % 2 === 0 && k < 4).concat([[1, 1], [1, -1]]).some(([dx, dy]) => {
    const [a, e1] = run(s, i, dx, dy), [b, e2] = run(s, i, -dx, -dy);
    if (a + b + 1 < need) return false;
    const op = 1 - s.board[i].p;
    return !(caro && s.board[e1]?.p === op && s.board[e2]?.p === op); // caro: chặn 2 đầu không thắng
  });
}
function flips(s, i, p) {
  if (s.board[i]) return [];
  const all = [];
  for (const [dx, dy] of DIRS8) {
    let x = i % 8, y = (i / 8) | 0, j; const line = [];
    while ((j = cellAt(s, x += dx, y += dy)) >= 0 && s.board[j] && s.board[j].p !== p) line.push(j);
    if (line.length && j >= 0 && s.board[j]?.p === p) all.push(...line);
  }
  return all;
}
const revMoves = (s, p) => s.board.map((_, i) => flips(s, i, p).length ? i : -1).filter(i => i >= 0);
// cờ đam: nước đi là đường đi "từ-đến-..." ; bắt buộc ăn, ăn liên tiếp
function damPaths(s, i) {
  const q = s.board[i], dy = q.p === 0 ? [-1] : [1], ys = q.k ? [1, -1] : dy;
  const dirs = ys.flatMap(y => [[1, y], [-1, y]]), x = i % 8, y = (i / 8) | 0;
  const jumps = [];
  for (const [dx, d] of dirs) {
    const mid = cellAt(s, x + dx, y + d), to = cellAt(s, x + 2 * dx, y + 2 * d);
    if (to < 0 || !s.board[mid] || s.board[mid].p === q.p || s.board[to]) continue;
    const b = s.board.slice(); b[to] = b[i]; b[i] = b[mid] = null;
    const crowned = !q.k && ((to / 8) | 0) === (q.p === 0 ? 0 : 7);
    const next = crowned ? [] : damPaths({ ...s, board: b }, to).jumps;
    if (next.length) next.forEach(n => jumps.push(i + "-" + n)); else jumps.push(i + "-" + to);
  }
  const steps = dirs.map(([dx, d]) => cellAt(s, x + dx, y + d)).filter(j => j >= 0 && !s.board[j]).map(j => i + "-" + j);
  return { jumps, steps };
}
function damMoves(s) {
  const all = s.board.map((q, i) => q?.p === s.turn ? damPaths(s, i) : null).filter(Boolean);
  const jumps = all.flatMap(a => a.jumps);
  return jumps.length ? jumps : all.flatMap(a => a.steps);
}
const EXTRA = {
  caro: {
    name: "Cờ Caro", colors: ["X", "O"], init: () => base(15, 15),
    legal: s => s.board.map((q, i) => q ? null : String(i)).filter(Boolean),
    play(s, m) { const i = +m; s.board[i] = { p: s.turn }; s.last = i; if (lineWin(s, i, 5, true)) { s.winner = s.turn; s.why = "Đủ 5 quân liên tiếp"; } else if (s.board.every(Boolean)) { s.winner = -1; s.why = "Hết chỗ"; } s.turn ^= 1; }
  },
  four: {
    name: "Cờ Thả 4 Cột", colors: ["Đỏ", "Vàng"], init: () => base(7, 6),
    legal: s => [0, 1, 2, 3, 4, 5, 6].filter(c => !s.board[c]).map(String),
    play(s, m) { let y = 5; while (s.board[y * 7 + +m]) y--; const i = y * 7 + +m; s.board[i] = { p: s.turn }; s.last = i; if (lineWin(s, i, 4)) { s.winner = s.turn; s.why = "Đủ 4 quân liên tiếp"; } else if (s.board.every(Boolean)) { s.winner = -1; s.why = "Hết chỗ"; } s.turn ^= 1; }
  },
  reversi: {
    name: "Cờ Lật", colors: ["Đen", "Trắng"],
    init() { const s = base(8, 8);[[27, 1], [28, 0], [35, 0], [36, 1]].forEach(([i, p]) => s.board[i] = { p }); return s; },
    legal: s => revMoves(s, s.turn).map(String),
    play(s, m) {
      const i = +m, f = flips(s, i, s.turn); s.board[i] = { p: s.turn }; f.forEach(j => s.board[j] = { p: s.turn }); s.last = i; s.captured = true;
      if (revMoves(s, 1 - s.turn).length) s.turn ^= 1;
      else if (!revMoves(s, s.turn).length) { const n = [0, 1].map(p => s.board.filter(q => q?.p === p).length); s.winner = n[0] === n[1] ? -1 : n[0] > n[1] ? 0 : 1; s.why = `Đen ${n[0]} - Trắng ${n[1]}`; }
    }
  },
  dam: {
    name: "Cờ Đam", colors: ["Đỏ", "Đen"],
    init() { const s = base(8, 8); for (let i = 0; i < 64; i++) if ((i % 8 + (i >> 3)) % 2) { if (i < 24) s.board[i] = { p: 1 }; if (i >= 40) s.board[i] = { p: 0 }; } s.quiet = 0; return s; },
    legal: damMoves,
    play(s, m) {
      const path = m.split("-").map(Number), from = path[0], to = path[path.length - 1], q = s.board[from];
      s.captured = false;
      for (let k = 1; k < path.length; k++) if (Math.abs(path[k] - path[k - 1]) > 9) { s.board[(path[k] + path[k - 1]) / 2] = null; s.captured = true; }
      s.board[from] = null; s.board[to] = { p: q.p, k: q.k || (to >> 3) === (q.p === 0 ? 0 : 7) }; s.last = to;
      s.quiet = s.captured || !q.k ? 0 : s.quiet + 1; s.turn ^= 1;
      if (!damMoves(s).length) { s.winner = 1 - s.turn; s.why = "Đối thủ hết nước đi"; } else if (s.quiet >= 80) { s.winner = -1; s.why = "Quá lâu không ăn quân"; }
    }
  }
};
