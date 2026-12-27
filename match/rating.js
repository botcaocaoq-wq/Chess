// ===== ĐIỂM XẾP HẠNG =====
// cộng/trừ điểm Elo (chỉ ván 1v1 với người), mỗi ván tính một lần
function settle() {
  if (!G || G.local || G.voided || !G.result || !G.elo || !users[uid]) return;
  const id = gid, g = G, me = g.seats.indexOf(uid);
  if (me < 0 || users[uid].done?.[id]) return;
  const s = g.result === "draw" ? .5 : g.result === uid ? 1 : 0;
  const delta = Math.round(32 * (s - 1 / (1 + 10 ** ((g.elo[1 - me] - g.elo[me]) / 400))));
  db.ref("users/" + uid).transaction(u => {
    if (!u) return u; if (u.done?.[id]) return;
    const r = u[g.type] ||= fresh(); r.elo = Math.max(100, r.elo + delta); r[s === 1 ? "w" : s === 0 ? "l" : "d"]++;
    u.streak = s === 1 ? (u.streak || 0) + 1 : 0;
    u.done = { ...u.done, [id]: true }; return u;
  }).catch(fail);
}

