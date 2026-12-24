// ===== GHI NƯỚC ĐI =====
// thay đổi ván cờ an toàn (các máy không ghi đè nhau); ván với máy AI chỉ lưu tại chỗ
function update(fn) {
  if (G.local) { if (!G.result && fn(G) !== false) { sel = null; drawGame(); } return; }
  db.ref("games/" + gid).transaction(g => { if (!g) return g; if (g.result) return; return fn(g) === false ? undefined : g; }).catch(fail);
}
const push = (m, count) => update(g => {
  const a = g.moves || []; if (a.length !== count) return false;
  g.moves = [...a, m]; g.times = [...(g.times || []), now()]; delete g.draw; delete g.ok; if (m === "resume") delete g.dead;
});
const finish = (winners, why) => g => { g.result = winners.length ? winners.join(",") : "draw"; g.why = why; g.end = now(); };
const winners = seat => G.type === "go2" ? [G.seats[seat % 2], G.seats[seat % 2 + 2]] : [G.seats[seat]];

