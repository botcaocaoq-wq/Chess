// ===== MỜI 1v1 VÀ PHÒNG NHIỀU NGƯỜI (cờ vây 2v2, cá ngựa) =====
const tcKind = type => type.startsWith("go") ? "go" : "chess";
const tcSelect = type => `<p>Đồng hồ: <select id="tc">${Object.keys(TC[tcKind(type)]).map(k => `<option ${k === TC_DEFAULT[tcKind(type)] ? "selected" : ""}>${k}</option>`).join("")}</select></p>`;
function choose(to) {
  if (online[to]?.busy) return modal("<p>Người này đang trong ván.</p>", [["Đóng"]]);
  const pick = (type, size) => () => modal(`<p>Mời <b>${esc(nameOf(to))}</b></p>${tcSelect(type)}`, [["Gửi lời mời", () => {
    db.ref(`invites/${to}/${uid}`).set({ type, size, tc: $("tc").value, ts: now() })
      .then(() => modal("<p>Đã gửi lời mời, chờ chấp nhận.</p>", [["Đóng"], ["Hủy lời mời", () => db.ref(`invites/${to}/${uid}`).remove()]])).catch(fail);
  }], ["Đóng"]]);
  modal(`<p>Chọn chế độ chơi với <b>${esc(nameOf(to))}</b></p>`, [["Cờ Vua", pick("chess", 8)], ["Cờ Tướng", pick("xq", 9)], ["Cờ Úp", pick("up", 9)], ["Cờ Vây 9×9", pick("go", 9)], ["Cờ Vây 13×13", pick("go", 13)], ["Cờ Vây 19×19", pick("go", 19)], ["Đóng"]]);
}
function showInvite(v) {
  if (!v || inGame()) return;
  const [from, inv] = Object.entries(v)[0];
  if (!users[from]) return setTimeout(() => uid && showInvite(v), 500);
  const ref = db.ref(`invites/${uid}/${from}`);
  if (!online[from] && now() - inv.ts > 60000) return ref.remove();
  play("notify");
  modal(`<p>📩 <b>${esc(nameOf(from))}</b> mời bạn chơi <b>${modeName(inv)}</b><br>Đồng hồ: ${esc(inv.tc)}</p>`,
    [["Chấp nhận", () => accept(from, inv)], ["Từ chối", () => ref.remove()]]);
}
async function accept(from, inv) {
  await db.ref(`invites/${uid}/${from}`).remove();
  if (!online[from] || online[from].busy) return modal("<p>Người mời không còn rảnh.</p>", [["Đóng"]]);
  await createGame(inv, Math.random() < .5 ? [uid, from] : [from, uid]);
}
async function createGame({ type, size, tc }, seats) {
  const id = db.ref("games").push().key;
  const g = { type, size, tc, seats, who: Object.fromEntries(seats.map(s => [s, true])), start: now() };
  if (type === "up") g.deck = xqDeck();
  if (NAMES[type]) g.elo = seats.map(s => users[s][type]?.elo || 1000);
  await db.ref("games/" + id).set(g);
  for (const s of seats) await db.ref("userGame/" + s).set(id);
}

