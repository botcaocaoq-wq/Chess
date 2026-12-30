// ===== HIỂN THỊ VÁN =====
function drawGame() {
  const st = replay(), count = (G.moves || []).length, type = G.type;
  const me = G.seats.indexOf(uid), seat = seatNow(st), myTurn = !G.result && seat === me, watching = me < 0;
  $("chatForm").hidden = watching;
  const isGo = type === "go" || type === "go2", scoring = isGo && st.passes >= 2;
  if ((type === "chess" || isXq(type)) && !G.result) { const e = type === "chess" ? chessEnd(st) : xqEnd(st); if (e) return update(finish(e[0] < 0 ? [] : winners(e[0]), e[1])); }
  if (EXTRA[type] && !G.result && st.winner !== null) return update(finish(st.winner < 0 ? [] : winners(st.winner), st.why));
  if (isMulti(type) && !G.result && st.winner !== null && st.winner >= 0) return update(finish([G.seats[st.winner]], st.out.filter(o => !o).length === 1 ? "Các đối thủ đã rời ván" : type === "typhu" ? (st.rounds >= TP_MAX_ROUNDS ? "Giàu nhất sau " + TP_MAX_ROUNDS + " vòng" : "Đối thủ phá sản") : "Về đích"));

  if (isMulti(type) && !G.result && !watching && G.seats.some(isBot) && !G.seats.some((id, i) => !isBot(id) && !st.out[i])) return update(finish([], "Không còn người chơi"));

  const mark = i => !G.result && i === seat && !scoring ? "▶ " : "";
  const colors = type === "typhu" ? G.seats.map((_, i) => "P" + (i + 1)) : type === "chess" || isXq(type) || EXTRA[type] ? sideColors(type) : type === "ngua" ? st.colors.map(c => NGUA_NAMES[c]) : ["Đen", "Trắng", "Đen", "Trắng"];
  $("players").innerHTML = G.seats.map((id, i) => `<span class="who">${mark(i)}${avatar(id, 30)} ${colors[i]}: <b>${esc(nameOf(id))}</b></span>`).join(" ") +
    (isGo ? `<br>Bắt quân: Đen ${st.caps.B}, Trắng ${st.caps.W} · Komi ${KOMI}` : "");
  let text = myTurn ? "Lượt của bạn" : "Lượt của " + esc(nameOf(G.seats[seat]));
  if (type === "go2" && myTurn) text += ` (quân ${st.ply % 2 + 1}/2)`;
  if ((type === "chess" && st.in_check()) || (isXq(type) && xqInCheck(st, st.turn)) || (["shogi", "chess3", "tamquoc", "tulenh"].includes(type) && st.check)) text += " · CHIẾU!";
  if (type === "ngua" && st.note) text = st.note + " · " + text;
  let score = null;
  if (scoring) {
    score = goScore(st, G.dead || {});
    text = `Tính điểm: Đen ${score.B}, Trắng ${score.W}. Bấm vào đám quân chết để đánh dấu, rồi mọi người bấm Đồng ý.` + (G.ok?.[uid] ? " (Bạn đã đồng ý)" : "");
  }
  if (G.result) text = (G.result === "draw" ? "Hòa" : G.result.split(",").includes(uid) ? "Bạn thắng" : "Bạn thua") + " · " + esc(G.why);
  const gone = G.local || watching ? [] : G.seats.map((id, i) => !isBot(id) && !online[id] && !(isMulti(type) && st.out[i]) && id !== uid ? i : -1).filter(i => i >= 0);
  if (!G.result && gone.length) text += " · Mất kết nối: " + gone.map(i => esc(nameOf(G.seats[i]))).join(", ");
  $("status").innerHTML = text;

  const box = $("actions"); box.innerHTML = "";
  const act = (l, f) => addButton(box, l, f);
  const lose = (i, why) => update(isMulti(type) ? g => { g.moves = [...(g.moves || []), (type === "ngua" ? "x" : "x:") + i]; g.times = [...(g.times || []), now()]; } : finish(winners((i + 1) % 2), why));
  if (watching) act("Thoát xem", stopWatch);
  else if (G.result || (isMulti(type) && st.out[me])) act("Về sảnh", leaveGame);
  else {
    if (type === "ngua" && myTurn && !st.die) act("Đổ xúc xắc", () => push("r" + (1 + Math.floor(Math.random() * 6)), count));
    if (type === "typhu" && myTurn) tpActions(st, act, count);
    if (type === "gammon" && myTurn && !st.dice.length) act("Đổ xúc xắc", () => push(rollMove(), count));
    if (isGo && !scoring && myTurn) act("Bỏ lượt", () => push("pass", count));
    if (scoring) {
      act("Đồng ý kết quả", () => update(g => {
        g.ok = { ...g.ok, [uid]: true }; g.seats.filter(isBot).forEach(s => g.ok[s] = true);
        if (g.seats.every(s => g.ok[s])) { const sc = goScore(st, g.dead || {}); finish(winners(sc.B > sc.W ? 0 : 1), `Đen ${sc.B} - Trắng ${sc.W}`)(g); }
      }));
      act("Không đồng ý, chơi tiếp", () => push("resume", count));
    }
    if ((type === "chess" || isXq(type) || (EXTRA[type] && !isMulti(type))) && !G.local && !G.seats.some(isBot)) {
      if (G.draw && G.draw !== uid) act("Chấp nhận hòa", () => update(g => { finish([], "Hai bên đồng ý hòa")(g); }));
      else act(G.draw === uid ? "Đã xin hòa..." : "Xin hòa", () => update(g => { g.draw = uid; }));
    }
    act(isMulti(type) ? "Rời ván" : "Đầu hàng", () => modal("<p>Bạn chắc chắn muốn bỏ cuộc?</p>", [["Bỏ cuộc", () => lose(me, "Đối phương đầu hàng")], ["Không"]]));
    gone.forEach(i => act(`Loại ${nameOf(G.seats[i])} (chờ 60 giây)`, () => setTimeout(() => { if (G && !G.result && !online[G.seats[i]]) lose(i, "Đối thủ rời ván"); }, 60000)));
  }
  if (!watching) { autoButton(act); hintButton(act, st, count); tutorialButton(box, type); }
  $("tuong").parentElement.hidden = !isXq(type); $("chess").parentElement.hidden = type !== "chess"; $("goban").parentElement.hidden = !isGo; $("extra").parentElement.hidden = !EXTRA[type] || isCard(type); $("cards").parentElement.hidden = !isCard(type); $("monopoly").parentElement.hidden = type !== "typhu"; $("tpPanel").hidden = type !== "typhu"; $("ngua").parentElement.hidden = type !== "ngua";
  $("dice").innerHTML = type === "ngua" && (G.moves || []).some(m => m[0] === "r") ? die(+G.moves.filter(m => m[0] === "r").pop()[1]) : "";
  if (type === "chess") drawChess(st, myTurn, me !== 1, count);
  else if (isXq(type)) drawXq(st, myTurn, me === 1, count);
  else if (isGo) drawGo(st, score, myTurn && !scoring, scoring && !G.result && !watching, count);
  else if (isCard(type)) drawCards(st, myTurn, count);
  else if (type === "ngua") drawNgua(st, myTurn, count);
  else if (type === "typhu") drawTp(st, count);
  else drawExtra(st, myTurn, count);
  showTip(st, count);
  gameSounds(st, count, me);
  showChat(); tickClocks(); aiTurn(st, count); autoTurn(st, myTurn && !scoring, count);
}

