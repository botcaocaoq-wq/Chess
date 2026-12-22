let gameRef = null;
function openGame(id) {
  if (gameRef) gameRef.off();
  gid = id; G = null; sel = null; gameRef = null;
  if (!id) { $("game").hidden = true; $("lobby").hidden = false; return; }
  gameRef = db.ref("games/" + id); listeners.push(gameRef);
  gameRef.on("value", s => {
    if (!s.val()) return;
    const first = !G; G = s.val(); sel = null;
    if (first && $("dlg").open) $("dlg").close();
    $("lobby").hidden = true; $("game").hidden = false;
    db.ref("presence/" + uid + "/busy").set(!G.result);
    drawGame(); settle();
  }, fail);
}

// thay đổi ván cờ một cách an toàn (hai máy không ghi đè nhau)
const update = fn => db.ref("games/" + gid).transaction(g => { if (!g) return g; if (g.result) return; return fn(g) === false ? undefined : g; }).catch(fail);
const push = (m, count) => update(g => { const a = g.moves || []; if (a.length !== count) return false; g.moves = [...a, m]; delete g.draw; delete g.ok; if (m === "resume") delete g.dead; });

function replay() {
  const moves = G.moves || [];
  if (G.type === "chess") {
    const c = new Chess();
    moves.forEach(m => c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }));
    return c;
  }
  const s = newGo(G.size); moves.forEach(m => goPlay(s, m)); return s;
}

// cộng/trừ điểm Elo, mỗi ván chỉ tính một lần
function settle() {
  if (!G || !G.result || !users[uid]) return;
  const id = gid, g = G, first = g.p1 === uid;
  if (users[uid].done?.[id]) return;
  const s = g.result === "draw" ? .5 : g.result === uid ? 1 : 0;
  const mine = first ? g.r1 : g.r2, their = first ? g.r2 : g.r1;
  const delta = Math.round(32 * (s - 1 / (1 + 10 ** ((their - mine) / 400))));
  db.ref("users/" + uid).transaction(u => {
    if (!u) return u; if (u.done?.[id]) return;
    const r = u[g.type]; r.elo = Math.max(100, r.elo + delta); r[s === 1 ? "w" : s === 0 ? "l" : "d"]++;
    u.done = { ...u.done, [id]: true }; return u;
  }).catch(fail);
}

function drawGame() {
  const isChess = G.type === "chess", first = G.p1 === uid, opp = first ? G.p2 : G.p1;
  const st = replay(), count = (G.moves || []).length;
  const turn = isChess ? (st.turn() === "w" ? G.p1 : G.p2) : (st.turn === "B" ? G.p1 : G.p2);
  const scoring = !isChess && st.passes >= 2;

  // kết thúc ván theo luật cờ vua
  if (isChess && !G.result) {
    const end = st.in_checkmate() ? [turn === G.p1 ? G.p2 : G.p1, "Chiếu hết"]
      : st.in_stalemate() ? ["draw", "Hết nước đi (pat)"]
      : st.insufficient_material() ? ["draw", "Không đủ quân chiếu hết"]
      : st.in_threefold_repetition() ? ["draw", "Lặp thế cờ 3 lần"]
      : st.in_draw() ? ["draw", "Luật 50 nước"] : null;
    if (end) update(g => { g.result = end[0]; g.why = end[1]; });
  }

  const name = id => esc(users[id]?.name || "?");
  const col = isChess ? ["Trắng", "Đen"] : ["Đen", "Trắng"];
  $("players").innerHTML = `${col[0]}: <b>${name(G.p1)}</b> · ${col[1]}: <b>${name(G.p2)}</b>` +
    (isChess ? "" : `<br>Bắt quân: Đen ${st.caps.B}, Trắng ${st.caps.W} · Komi ${KOMI}`);
  let text = turn === uid ? "Lượt của bạn" : "Lượt đối thủ";
  if (isChess && st.in_check()) text += " · CHIẾU!";
  let score = null;
  if (scoring) {
    score = goScore(st, G.dead || {});
    text = `Tính điểm: Đen ${score.B}, Trắng ${score.W}. Bấm vào đám quân chết để đánh dấu, rồi cả hai bấm Đồng ý.` + (G.ok?.[uid] ? " (Bạn đã đồng ý)" : "");
  }
  if (G.result) text = (G.result === "draw" ? "Hòa" : G.result === uid ? "🏆 Bạn thắng" : "Bạn thua") + " · " + G.why;
  if (!G.result && !online[opp]) text += " · Đối thủ đang mất kết nối";
  $("status").textContent = text;

  const acts = [];
  if (G.result) acts.push(["Về sảnh", () => db.ref("userGame/" + uid).remove()]);
  else {
    if (!isChess && !scoring && turn === uid) acts.push(["Bỏ lượt", () => push("pass", count)]);
    if (scoring) {
      acts.push(["Đồng ý kết quả", () => update(g => {
        g.ok = { ...g.ok, [uid]: true };
        if (g.ok[g.p1] && g.ok[g.p2]) { const sc = goScore(replay(), g.dead || {}); g.result = sc.B > sc.W ? g.p1 : g.p2; g.why = `Đen ${sc.B} - Trắng ${sc.W}`; }
      })]);
      acts.push(["Không đồng ý, chơi tiếp", () => push("resume", count)]);
    }
    if (isChess) {
      if (G.draw === opp) acts.push(["Chấp nhận hòa", () => update(g => { g.result = "draw"; g.why = "Hai bên đồng ý hòa"; })]);
      else acts.push([G.draw === uid ? "Đã xin hòa..." : "Xin hòa", () => update(g => { g.draw = uid; })]);
    }
    acts.push(["Đầu hàng", () => modal("<p>Bạn chắc chắn đầu hàng?</p>", [["Đầu hàng", () => update(g => { g.result = opp; g.why = "Đối phương đầu hàng"; })], ["Không"]])]);
    if (!online[opp]) acts.push(["Nhận thắng (sau 60 giây)", () => setTimeout(() => { if (!online[opp]) update(g => { g.result = uid; g.why = "Đối thủ rời ván"; }); }, 60000)]);
  }
  $("actions").innerHTML = "";
  acts.forEach(([label, fn]) => { const b = document.createElement("button"); b.textContent = label; b.onclick = fn; $("actions").append(b); });

  $("chess").hidden = !isChess; $("goban").hidden = isChess;
  if (isChess) drawChess(st, turn === uid && !G.result, first, count);
  else drawGo(st, score, turn === uid && !G.result && !scoring, scoring && !G.result, count);
}
