// ===== PHÒNG NHIỀU NGƯỜI (cá ngựa, tỷ phú, vây 2v2) =====
function newRoom(type, variant = "") {
  if (type && !canPlay(type)) return blockedNotice();
  if (type === "go2") return modal(`<p>Bàn: <select id="size"><option>9</option><option>13</option><option selected>19</option></select></p>${tcSelect("go")}<p>Vào phòng xếp Đen, Trắng, Đen, Trắng. Mỗi người đánh 2 quân mỗi lượt.</p>`, [["Tạo phòng", () => makeRoom("go2", +$("size").value, 4, $("tc").value)], ["Đóng"]]);
  if (type === "chess3" || type === "tamquoc") return modal("<p>Trò này cần đúng 3 người (có thể thêm máy cho đủ).</p>", [["Tạo phòng", () => makeRoom(type, 14, 3, "")], ["Đóng"]]);
  if (type && ["ngua", "typhu", "tienlen", "baimau"].includes(type)) {
    if (isCard(type) && !isAdmin()) return;
    const [a, b] = seatRange(type);
    return modal(`<p>Số người tối đa: <select id="need">${range(b - a + 1).map(k => `<option ${a + k === Math.min(b, 4) ? "selected" : ""}>${a + k}</option>`).join("")}</select></p>`, [["Tạo phòng", () => makeRoom(type, 15, +$("need").value, "", variant)], ["Đóng"]]);
  }
  modal("<p>Tạo phòng nhiều người. Mọi người đang online sẽ nhận thông báo.</p>", [["Cá ngựa", () => newRoom("ngua")], ["Tỷ phú", () => newRoom("typhu")], ["Vua 3 người", () => newRoom("chess3")], ["Tam Quốc", () => newRoom("tamquoc")], ["Cờ vây 2v2", () => newRoom("go2")], ["Đóng"]]);
}
$("btnRoom").onclick = () => newRoom();
async function makeRoom(type, size, need, tc, variant = "") {
  if (rooms[uid]) return modal("<p>Bạn đang có một phòng chờ rồi.</p>", [["Đóng"]]);
  const r = db.ref("rooms/" + uid);
  await r.onDisconnect().remove();
  await r.set({ type, size, need, tc, variant, members: { [uid]: now() } }).catch(fail);
}
function addBot(host, kind) {
  const r = rooms[host]; if (!r || members(r).length >= r.need) return;
  let n = 1; while (r.members[kind + n]) n++;
  db.ref(`rooms/${host}/members/${kind + n}`).set(now()).catch(fail);
}
const members = r => Object.entries(r.members || {}).sort((a, b) => a[1] - b[1]).map(m => m[0]);
function drawRooms() {
  const box = $("rooms"); box.innerHTML = "";
  const list = Object.entries(rooms).filter(([, r]) => r.members && r.need);
  if (!list.length) box.innerHTML = "<p>Chưa có phòng nào.</p>";
  for (const [host, r] of list) {
    const ms = members(r), mine = ms.includes(uid), row = document.createElement("div");
    row.className = "item";
    row.innerHTML = `<span class="g"><b>${modeName(r)}</b> của ${esc(nameOf(host))}<br><small>${ms.map(m => esc(nameOf(m))).join(", ")} (${ms.length}/${r.need})</small></span>`;
    if (host === uid) {
      addButton(row, "Bắt đầu", async () => {
        const seats = members(rooms[uid]), min = r.type === "go2" ? 4 : seatRange(r.type)[0];
        if (seats.length < min) return modal(`<p>Cần ít nhất ${min} người.</p>`, [["Đóng"]]);
        const room = rooms[uid]; await db.ref("rooms/" + uid).remove(); await createGame(room, seats);
      });
      if (hasPerk() && ms.length < r.need) { addButton(row, "Thêm máy", () => addBot(host, "bot")); addButton(row, "Thêm đội 5 máy", () => addBot(host, "team")); }
      addButton(row, "Hủy phòng", () => db.ref("rooms/" + uid).remove());
    } else if (mine) addButton(row, "Rời phòng", () => db.ref(`rooms/${host}/members/${uid}`).remove());
    else if (ms.length < r.need) addButton(row, "Vào phòng", () => joinRoom(host));
    box.append(row);
    if (!lastRooms.has(host) && host !== uid && !mine && !inGame() && users[host] && !$("dlg").open) {
      lastRooms.add(host); play("notify"); notify(nameOf(host) + " rủ chơi " + modeName(r));
      modal(`<p><b>${esc(nameOf(host))}</b> rủ mọi người chơi <b>${modeName(r)}</b></p>`, [["Vào phòng", () => joinRoom(host)], ["Để sau"]]);
    }
  }
  lastRooms.forEach(h => { if (!rooms[h]) lastRooms.delete(h); });
}
function joinRoom(host) {
  if (rooms[host] && !canPlay(rooms[host].type)) return blockedNotice();
  db.ref("rooms/" + host).transaction(r => {
    if (!r) return r;
    if (Object.keys(r.members || {}).length >= r.need) return;
    r.members = { ...r.members, [uid]: now() }; return r;
  }).then(() => db.ref(`rooms/${host}/members/${uid}`).onDisconnect().remove()).catch(fail);
}
