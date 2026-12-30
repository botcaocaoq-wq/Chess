// ===== ÂM THANH TRONG VÁN =====
// phát âm thanh khi có nước mới hoặc ván kết thúc
let heard = null;
function gameSounds(st, count, me) {
  const key = (gid || "") + G.start, done = !!G.result;
  if (!heard || heard.key !== key) { heard = { key, count, done, caps: 0 }; if (!count) play("notify"); return; }
  const caps = st.caps ? st.caps.B + st.caps.W : 0;
  if (done && !heard.done) { const won = G.result.split(",").includes(uid); play(G.result === "draw" || me < 0 ? "notify" : won ? "win" : "lose"); if (won) winMusic(); notify("Ván đấu đã kết thúc"); }
  else if (count > heard.count) {
    if (seatNow(st) === me) notify("Đến lượt bạn");
    const m = G.moves[count - 1];
    if (G.type === "ngua") play(m[0] === "r" ? "dice" : st.note === "Đá ngựa!" ? "capture" : "move");
    else if (G.type === "chess") play(st.in_check() ? "check" : st.history({ verbose: true }).pop()?.captured ? "capture" : "move");
    else if (isXq(G.type)) play(xqInCheck(st, st.turn) ? "check" : st.captured ? "capture" : "move");
    else if (G.type === "typhu") play(m[0] === "r" ? "dice" : "move");
    else if (isCard(G.type)) play(st.captured ? "capture" : "move");
    else if (EXTRA[G.type]) play(m[0] === "r" && G.type === "gammon" ? "dice" : st.check ? "check" : st.captured && G.type !== "reversi" ? "capture" : "move");
    else play(caps > heard.caps ? "capture" : "move");
  }
  heard = { key, count, done, caps };
}
