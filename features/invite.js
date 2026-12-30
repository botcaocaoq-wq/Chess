// ===== MỜI CHƠI 1v1 =====
const tcKind = type => type.startsWith("go") ? "go" : "chess";
const tcSelect = type => `<p>Đồng hồ: <select id="tc">${Object.keys(TC[tcKind(type)]).map(k => `<option ${k === TC_DEFAULT[tcKind(type)] ? "selected" : ""}>${k}</option>`).join("")}</select></p>`;
function askInvite(to, type) {
  if (!canPlay(type)) return blockedNotice();
  modal(`<p>Mời <b>${esc(nameOf(to))}</b> chơi <b>${type === "go" ? "Cờ Vây" : NAMES[type]}</b></p>` +
    (type === "xo" ? `<p>Số ô mỗi cạnh (3-${XO_MAX}): <input id="xoN" type="number" min="3" max="${XO_MAX}" value="${XO_DEFAULT}" style="width:80px"></p>` : "") +
    (type === "go" ? `<p>Bàn: <select id="size"><option>9</option><option>13</option><option selected>19</option></select></p>` : "") + tcSelect(type),
    [["Gửi lời mời", () => {
      const size = type === "go" ? +$("size").value : type === "xo" ? xoSize($("xoN").value) : type === "chess" ? 8 : 9;
      db.ref(`invites/${to}/${uid}`).set({ type, size, tc: $("tc").value, ts: now() })
        .then(() => modal("<p>Đã gửi lời mời, chờ chấp nhận.</p>", [["Đóng"], ["Hủy lời mời", () => db.ref(`invites/${to}/${uid}`).remove()]])).catch(fail);
    }], ["Đóng"]]);
}
function choose(to) {
  if (online[to]?.busy) return modal("<p>Người này đang trong ván.</p>", [["Đóng"]]);
  modal(`<p>Chọn trò chơi với <b>${esc(nameOf(to))}</b></p><div class="row" id="pickList"></div>`, [["Đóng"]]);
  CATALOG.filter(([t]) => !MULTI.includes(t)).forEach(([t, n]) => addButton($("pickList"), n, () => askInvite(to, t)));
}
function showInvite(v) {
  if (!v || inGame()) return;
  const [from, inv] = Object.entries(v)[0];
  if (!users[from]) return users[uid] ? db.ref(`invites/${uid}/${from}`).remove() : setTimeout(() => uid && showInvite(v), 500);
  const ref = db.ref(`invites/${uid}/${from}`);
  if (!online[from] && now() - inv.ts > 60000) return ref.remove();
  play("notify"); notify(nameOf(from) + " mời bạn chơi " + modeName(inv));
  modal(`<p><b>${esc(nameOf(from))}</b> mời bạn chơi <b>${modeName(inv)}</b>${inv.type === "xo" ? " " + xoSize(inv.size) + "×" + xoSize(inv.size) : ""}<br>Đồng hồ: ${esc(inv.tc)}</p>`,
    [["Chấp nhận", () => accept(from, inv)], ["Từ chối", () => ref.remove()]]);
}
async function accept(from, inv) {
  if (!canPlay(inv.type)) return blockedNotice();
  await db.ref(`invites/${uid}/${from}`).remove();
  if (!online[from] || online[from].busy) return modal("<p>Người mời không còn rảnh.</p>", [["Đóng"]]);
  await createGame(inv, Math.random() < .5 ? [uid, from] : [from, uid]);
}
async function createGame({ type, size, tc, variant }, seats) {
  const id = db.ref("games").push().key, people = seats.filter(s => !isBot(s));
  const g = { type, size, tc, seats, host: uid, who: Object.fromEntries(people.map(s => [s, true])), start: now() };
  if (type === "up") g.deck = xqDeck();
  if (isCard(type)) { g.deck = newDeck(type); g.variant = variant || ""; }
  if (NAMES[type] && people.length === seats.length) g.elo = seats.map(s => users[s][type]?.elo || 1000);
  await db.ref("games/" + id).set(g);
  for (const s of people) await db.ref("userGame/" + s).set(id);
}
