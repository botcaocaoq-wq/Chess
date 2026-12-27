// ===== PHÒNG NHIỀU NGƯỜI (cá ngựa, tỷ phú, vây 2v2) =====
function newRoom(type) {
  if (type === "go2") return modal(`<p>Bàn: <select id="size"><option>9</option><option>13</option><option selected>19</option></select></p>${tcSelect("go")}<p>Vào phòng xếp Đen, Trắng, Đen, Trắng. Mỗi người đánh 2 quân mỗi lượt.</p>`, [["Tạo phòng", () => makeRoom("go2", +$("size").value, 4, $("tc").value)], ["Đóng"]]);
  if (type === "chess3" || type === "tamquoc") return modal("<p>Trò này cần đúng 3 người.</p>", [["Tạo phòng", () => makeRoom(type, 14, 3, "")], ["Đóng"]]);
  if (type === "ngua" || type === "typhu") return modal(`<p>Số người chơi: <select id="need"><option>2</option><option selected>3</option><option>4</option></select></p>`, [["Tạo phòng", () => makeRoom(type, 15, +$("need").value, "")], ["Đóng"]]);
  modal("<p>Tạo phòng nhiều người. Mọi người đang online sẽ nhận thông báo.</p>", [["Cá ngựa", () => newRoom("ngua")], ["Tỷ phú", () => newRoom("typhu")], ["Vua 3 người", () => newRoom("chess3")], ["Tam Quốc", () => newRoom("tamquoc")], ["Cờ vây 2v2", () => newRoom("go2")], ["Đóng"]]);
}
$("btnRoom").onclick = () => newRoom();
async function makeRoom(type, size, need, tc) {
  if (rooms[uid]) return;
  const r = db.ref("rooms/" + uid);
  await r.onDisconnect().remove();
  await r.set({ type, size, need, tc, members: { [uid]: now() } }).catch(fail);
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
        const seats = members(rooms[uid]), min = r.type === "go2" ? 4 : r.type === "chess3" || r.type === "tamquoc" ? 3 : 2;
        if (seats.length < min) return modal(`<p>Cần ít nhất ${min} người.</p>`, [["Đóng"]]);
        const room = rooms[uid]; await db.ref("rooms/" + uid).remove(); await createGame(room, seats);
      });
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
  db.ref("rooms/" + host).transaction(r => {
    if (!r) return r;
    if (Object.keys(r.members || {}).length >= r.need) return;
    r.members = { ...r.members, [uid]: now() }; return r;
  }).then(() => db.ref(`rooms/${host}/members/${uid}`).onDisconnect().remove()).catch(fail);
}
