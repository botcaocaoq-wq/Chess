// ===== QUYỀN CHUỖI THẮNG (streak): gợi ý nước đi và gọi máy vào phòng =====
// Có chuỗi thắng từ 3 ván trở lên (hoặc là quản trị viên). Mất chuỗi là mất quyền.
let tip = null;
const hasPerk = () => isAdmin() || streakOf(uid) >= CROWN_AT;
function hintButton(act, st, count) {
  if (!hasPerk() || G.result || G.seats[seatNow(st)] !== uid || st.passes >= 2) return;
  act("Gợi ý (quyền streak)", async () => {
    const key = gameKey() + ":" + count;
    $("status").textContent = "Đội máy đang nghĩ giúp bạn...";
    const m = await botChoose(st, G.type !== "go", "Khó");
    if (!G || gameKey() + ":" + (G.moves || []).length !== key || m == null) return;
    tip = { key, m };
    // báo cho đối thủ biết để công bằng
    if (!G.local) db.ref(`games/${gid}/chat/${now()}_${Math.floor(Math.random() * 1e6)}`).set({ uid, t: now(), msg: "(đã dùng gợi ý của máy)" }).catch(() => { });
    drawGame();
  });
}
const PASS_TEXT = { pass: "bỏ lượt", s: "bỏ lượt / không mua", d: "rút 1 lá", b: "mua đất" };
// tô sáng nước được gợi ý trên bàn
function showTip(st, count) {
  if (!tip || tip.key !== gameKey() + ":" + count) return;
  const m = tip.m, type = G.type, say = t => $("status").textContent = "Gợi ý: " + t;
  if (PASS_TEXT[m]) return say(PASS_TEXT[m]);
  if (type === "chess") { [m.slice(0, 2), m.slice(2, 4)].forEach(q => $("chess").querySelector(`[data-sq=${q}]`)?.classList.add("tip")); return say(m.slice(0, 2) + " đến " + m.slice(2, 4)); }
  if (isXq(type)) {
    const cv = $("tuong"), x = cv.getContext("2d"), flip = G.seats.indexOf(uid) === 1;
    m.split("-").map(Number).forEach(i => { const j = flip ? 89 - i : i; x.strokeStyle = "#ff00aa"; x.lineWidth = 8; x.beginPath(); x.arc(90 * (j % 9 + 1), 90 * ((j / 9 | 0) + 1), 43, 0, 7); x.stroke(); });
    return say("đi quân trong vòng hồng");
  }
  if (type === "go" || type === "go2") {
    const cv = $("goban"), x = cv.getContext("2d"), gap = cv.width / (st.n + 1), i = +m;
    x.strokeStyle = "#ff00aa"; x.lineWidth = gap * .14; x.beginPath(); x.arc(gap * (i % st.n + 1), gap * ((i / st.n | 0) + 1), gap * .4, 0, 7); x.stroke();
    return say("đặt quân vào vòng hồng");
  }
  if (type === "tienlen" || type === "baimau") {
    const ids = m.split(":")[1].split(",");
    ids.forEach(c => { const el = $("cards").querySelector(`.hand3d [data-c="${c}"]`); if (el) { el.classList.add("tip"); if (type === "tienlen") { el.classList.add("sel"); cardSel.add(+c); } } });
    return say("đánh các lá viền hồng" + (m.split(":")[2] !== undefined ? ", chọn màu " + BM_COLORS[+m.split(":")[2]] : ""));
  }
  if (type === "ngua") { if (m[0] === "r") return say("đổ xúc xắc"); $("ngua").querySelector(`[data-h="${st.turn}-${m.slice(1)}"]`)?.classList.add("tip"); return say("đi con ngựa viền hồng"); }
  if (type === "typhu") return say(m[0] === "h" ? "xây nhà ở " + TP_TILES[+m.slice(2)].name : "đổ xúc xắc");
  if (type === "gammon") return say(m[0] === "r" ? "đổ xúc xắc" : "đi quân còn " + m.split(":")[1] + " bước bằng số " + m.split(":")[2]);
  const cells = type === "four" ? [st.board.map((q, i) => !q && i % 7 === +m ? i : -1).filter(i => i >= 0).pop()] : m.split(/[-*:]/).slice(0, type === "pentago" || type === "xo" || type === "caro" || type === "reversi" ? 1 : type === "dam" ? 20 : 2).map(v => parseInt(v, 10));
  cells.forEach(i => $("extra").querySelector(`[data-i="${i}"]`)?.classList.add("tip"));
  say(type === "shogi" && /\*/.test(m) ? "thả quân " + m[0] + " vào ô viền hồng" : "xem ô viền hồng");
}
