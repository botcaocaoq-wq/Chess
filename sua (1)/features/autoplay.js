// ===== TỰ ĐÁNH (chỉ quản trị viên) =====
// Đi ngẫu nhiên, không tính toán gì, không dùng AI. Chỉ đi thay cho chính quản trị viên.
let autoOn = false, autoGame = null, autoTimer = null;
const pickOne = a => a[Math.floor(Math.random() * a.length)];
function randomMove(st) {
  const type = G.type;
  if (isCard(type)) return pickOne(EXTRA[type].legal(st));
  if (type === "chess") return pickOne(st.moves({ verbose: true }).map(m => m.from + m.to + (m.promotion || "")));
  if (isXq(type)) return pickOne(xqAllMoves(st));
  if (type === "go" || type === "go2") {
    const free = st.board.map((c, i) => c === "." && !goPlay(goCopy(st), i) ? String(i) : null).filter(Boolean);
    return !free.length || (G.moves || []).length > st.n * st.n ? "pass" : pickOne(free);
  }
  if (type === "ngua") { if (!st.die) return "r" + (1 + Math.floor(Math.random() * 6)); const h = pickOne(nguaMoves(st)); return h === undefined ? null : "m" + h; }
  if (type === "typhu") return st.phase === "buy" ? pickOne(["b", "s"]) : `r:${1 + Math.floor(Math.random() * 6)}:${1 + Math.floor(Math.random() * 6)}:${Math.floor(Math.random() * TP_CARDS.length)}`;
  if (type === "gammon" && !st.dice.length) return rollMove();
  return pickOne(EXTRA[type].legal(st));
}
const gameKey = () => G.local ? "local:" + G.start : gid;
function autoButton(act) {
  if (autoGame !== gameKey()) { autoOn = false; autoGame = gameKey(); }
  if (!isAdmin() || G.result) return;
  act(autoOn ? "Tắt tự đánh" : "Tự đánh (ngẫu nhiên)", () => { autoOn = !autoOn; sel = null; drawGame(); });
}
function autoTurn(st, myTurn, count) {
  clearTimeout(autoTimer);
  if (!autoOn || !myTurn || !isAdmin()) return;
  const key = gameKey();
  autoTimer = setTimeout(() => {
    if (!autoOn || !G || G.result || gameKey() !== key || (G.moves || []).length !== count) return;
    const move = randomMove(st);
    if (move != null) push(move, count);
  }, 900);
}
