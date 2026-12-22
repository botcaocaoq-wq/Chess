function choose(to) {
  if (online[to]?.busy) return modal("<p>Người này đang trong ván.</p>", [["Đóng"]]);
  const send = (type, size) => () => db.ref(`invites/${to}/${uid}`).set({ type, size, ts: Date.now() })
    .then(() => modal(`<p>Đã gửi lời mời, chờ ${esc(users[to].name)} chấp nhận.</p>`, [["Đóng"], ["Hủy lời mời", () => db.ref(`invites/${to}/${uid}`).remove()]])).catch(fail);
  modal(`<p>Chọn chế độ chơi với <b>${esc(users[to].name)}</b></p>`, [["Cờ Vua", send("chess", 8)], ["Cờ Vây 9×9", send("go", 9)], ["Cờ Vây 13×13", send("go", 13)], ["Cờ Vây 19×19", send("go", 19)], ["Đóng"]]);
}

function showInvite(v) {
  if (!v || (G && !G.result)) return;
  const [from, inv] = Object.entries(v)[0];
  if (!users[from]) return setTimeout(() => uid && showInvite(v), 500);
  const ref = db.ref(`invites/${uid}/${from}`);
  if (!online[from] && Date.now() - inv.ts > 60000) return ref.remove();
  const mode = inv.type === "chess" ? "Cờ Vua" : `Cờ Vây ${inv.size}×${inv.size}`;
  modal(`<p>📩 <b>${esc(users[from].name)}</b> mời bạn chơi <b>${mode}</b></p>`,
    [["Chấp nhận", () => accept(from, inv)], ["Từ chối", () => ref.remove()]]);
}

async function accept(from, inv) {
  await db.ref(`invites/${uid}/${from}`).remove();
  if (!online[from] || online[from].busy) return modal("<p>Người mời không còn rảnh.</p>", [["Đóng"]]);
  const id = db.ref("games").push().key;
  const [p1, p2] = Math.random() < .5 ? [uid, from] : [from, uid];
  await db.ref("games/" + id).set({ type: inv.type, size: inv.size, p1, p2, r1: users[p1][inv.type].elo, r2: users[p2][inv.type].elo });
  await db.ref("userGame/" + from).set(id);
  await db.ref("userGame/" + uid).set(id);
}
