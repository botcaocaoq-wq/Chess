// ===== QUẢN TRỊ VIÊN =====
// Muốn làm quản trị viên phải nhập đúng khóa. Khóa KHÔNG nằm trong mã web:
// máy chủ Firebase (Realtime Database > Rules) tự kiểm tra khóa.
let adminOk = false, superOk = false, blocked = {};
const isAdmin = () => adminOk;
// nghe dữ liệu, bỏ qua lỗi quyền (khi chưa dán luật mới)
const quiet = (path, fn) => { const r = db.ref(path); r.on("value", s => fn(s.val()), () => { }); listeners.push(r); };
function watchAccount() {
  adminOk = superOk = false; blocked = {};
  quiet("admins/" + uid, v => { adminOk = !!v; if (G) drawGame(); });
  quiet("supers/" + uid, v => superOk = !!v);
  quiet("blocked/" + uid, v => blocked = v || {});
  quiet("banned/" + uid, v => { if (v) auth.signOut().then(() => fail("Tài khoản này đã bị quản trị viên xóa.")); });
  watchMusic();
}
// trò chơi bị quản trị viên cấm
const canPlay = type => !blocked[type];
const blockedNotice = () => modal("<p>Quản trị viên đã cấm bạn chơi loại này.</p>", [["Đóng"]]);

$("btnAdmin").onclick = () => adminOk ? openAdmin() : askKey();
function askKey() {
  modal(`<p><b>Nhập khóa quản trị viên</b></p><p><input id="adminKey" type="password" autocomplete="off" placeholder="Khóa"></p>`,
    [["Xác nhận", async () => {
      const key = $("adminKey").value.trim(); if (!key) return;
      try { await db.ref("admins/" + uid).set(key); adminOk = true; openAdmin(); }
      catch { if (await becomeSuper(key)) openAdmin(); else modal("<p>Sai khóa, hoặc chưa dán file rules.json mới vào Firebase.</p>", [["Thử lại", askKey], ["Đóng"]]); }
    }], ["Đóng"]]);
}
// mã cấp quyền: người có mã này được trao / gỡ quyền quản trị cho người khác
async function becomeSuper(key) {
  try { await db.ref("supers/" + uid).set(key); await db.ref("admins/" + uid).set(true); superOk = adminOk = true; return true; }
  catch { return false; }
}
function askSuper() {
  modal(`<p><b>Mã cấp quyền admin</b></p><p><input id="superKey" type="password" autocomplete="off" placeholder="Mã"></p>`,
    [["Xác nhận", async () => { if (await becomeSuper($("superKey").value.trim())) openAdmin(); else modal("<p>Sai mã.</p>", [["Thử lại", askSuper], ["Đóng"]]); }], ["Đóng"]]);
}
async function endGame(id) {
  await db.ref("games/" + id).transaction(x => { if (!x) return x; if (x.result) return; x.result = "draw"; x.voided = true; x.why = "Quản trị viên " + users[uid].name + " kết thúc"; x.end = now(); return x; });
}
async function removeAccount(id) {
  await db.ref("banned/" + id).set(true);
  const all = (await db.ref("games").once("value")).val() || {};
  for (const [g, x] of Object.entries(all)) if (!x.result && x.seats?.includes(id)) await endGame(g);
  for (const [host, r] of Object.entries(rooms)) if (host !== id && r.members?.[id]) await db.ref(`rooms/${host}/members/${id}`).remove();
  for (const p of ["rooms/", "invites/", "userGame/", "presence/", "users/"]) await db.ref(p + id).remove();
}
// nút xóa: phải bấm 2 lần
function deleteButton(row, id) {
  let armed = false, timer;
  const b = addButton(row, "Xóa", async () => {
    if (!armed) {
      armed = true; b.textContent = "Bấm lần nữa để xóa"; b.classList.add("danger");
      timer = setTimeout(() => { armed = false; b.textContent = "Xóa"; b.classList.remove("danger"); }, 4000);
      return;
    }
    clearTimeout(timer); b.disabled = true; b.textContent = "Đang xóa...";
    try { await removeAccount(id); row.remove(); }
    catch (e) { fail(e); modal("<p>Không xóa được. Kiểm tra đã dán rules.json mới vào Firebase chưa.</p>", [["Đóng"]]); }
  });
}
const RANKED = () => Object.entries(NAMES);
// sửa điểm xếp hạng và chuỗi thắng
function editUser(id, u) {
  const show = () => { const r = u[$("edType").value] || fresh(); ["elo", "w", "l", "d"].forEach(k => $("ed_" + k).value = r[k]); };
  const num = k => Math.max(0, Math.min(99999, Math.round(+$("ed_" + k).value) || 0));
  modal(`<p><b>Sửa điểm: ${esc(u.name || id)}</b></p>
    <p>Loại cờ: <select id="edType">${RANKED().map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></p>
    <div class="edit">${[["elo", "Điểm"], ["w", "Thắng"], ["l", "Thua"], ["d", "Hòa"], ["streak", "Chuỗi thắng (streak)"]].map(([k, v]) => `<label>${v}<input id="ed_${k}" type="number" min="0"></label>`).join("")}</div>
    <p><small>Streak từ 3 trở lên: có vương miện, được dùng gợi ý và gọi máy.</small></p>`,
    [["Lưu", async () => {
      const type = $("edType").value, rec = { elo: num("elo"), w: num("w"), l: num("l"), d: num("d") }, streak = num("streak");
      try { await db.ref(`users/${id}/${type}`).set(rec); await db.ref(`users/${id}/streak`).set(streak); openAdmin(); }
      catch (e) { fail(e); }
    }], ["Quay lại", openAdmin]]);
  $("edType").onchange = show; $("ed_streak").value = u.streak || 0; show();
}
// cấm một người chơi một số loại cờ
async function blockUser(id, u) {
  const now_ = (await db.ref("blocked/" + id).once("value")).val() || {};
  modal(`<p><b>Cấm chơi: ${esc(u.name || id)}</b></p><p><small>Đánh dấu loại muốn cấm.</small></p>
    <div class="checks">${CATALOG.filter(([t]) => t !== "go2").concat([["tienlen", "Tiến Lên"], ["baimau", "Bài Màu"]]).map(([t, n]) => `<label><input type="checkbox" value="${t}" ${now_[t] ? "checked" : ""}> ${n}</label>`).join("")}</div>`,
    [["Lưu", async () => {
      const set = {};
      $("dlgBody").querySelectorAll("input:checked").forEach(c => { set[c.value] = true; if (c.value === "go") set.go2 = true; });
      try { await db.ref("blocked/" + id).set(Object.keys(set).length ? set : null); openAdmin(); } catch (e) { fail(e); }
    }], ["Quay lại", openAdmin]]);
}
// bài: chỉ quản trị viên tạo phòng hoặc chơi với máy
function cardMenu() {
  const games = [["tienlen", "nam", "Tiến Lên miền Nam"], ["tienlen", "bac", "Tiến Lên miền Bắc"], ["baimau", "", "Bài Màu"]];
  modal(`<p><b>Đánh bài</b></p><p>Trò: <select id="cgType">${games.map((g, i) => `<option value="${i}">${g[2]}</option>`).join("")}</select></p><p id="cgHint"></p>`,
    [["Tạo phòng mời người", () => { const [t, v] = games[$("cgType").value]; newRoom(t, v); }],
    ["Chơi với máy", () => { const [t, v] = games[$("cgType").value]; botCards(t, v); }], ["Quay lại", openAdmin]]);
  const hint = () => { const [a, b] = seatRange(games[$("cgType").value][0]); $("cgHint").textContent = `Từ ${a} đến ${b} người.`; };
  $("cgType").onchange = hint; hint();
}
function botCards(type, variant) {
  const [a, b] = seatRange(type);
  modal(`<p>Số người cả bàn: <select id="cgN">${range(b - a + 1).map(k => `<option ${a + k === 4 ? "selected" : ""}>${a + k}</option>`).join("")}</select></p>`,
    [["Chơi", () => startAI(type, 15, +$("cgN").value, "bot", variant)], ["Đóng"]]);
}
async function openAdmin() {
  if (!isAdmin()) return;
  try {
    const all = (await db.ref("games").once("value")).val() || {};
    const accounts = (await db.ref("users").once("value")).val() || {};
    const admins = superOk ? (await db.ref("admins").once("value")).val() || {} : {};
    const live = Object.entries(all).filter(([, g]) => g.seats && !g.result);
    modal(`<div class="row" id="adminTools"></div><p><b>${live.length} trận đang diễn ra</b></p><div id="adminList"></div>
      <p><b>Tài khoản</b></p><input id="adminSearch" placeholder="Tìm tên..."><div id="adminUsers"></div>`, [["Làm mới", openAdmin], ["Đóng"]]);
    addButton($("adminTools"), "Đánh bài", cardMenu).className = "go";
    addButton($("adminTools"), "Đổi nhạc nền server", musicMenu);
    addButton($("adminTools"), superOk ? "Đã có mã cấp quyền" : "Mã cấp quyền admin", () => !superOk && askSuper());
    for (const [id, g] of live) {
      const row = document.createElement("div"); row.className = "item";
      row.innerHTML = `<span class="g"><b>${modeName(g)}</b><br><small>${g.seats.map(s => esc(nameOf(s))).join(" · ")}</small></span>`;
      if (!g.seats.includes(uid)) addButton(row, "Xem", () => { $("dlg").close(); watchGame(id); });
      addButton(row, "Kết thúc", () => endGame(id).then(() => row.remove()).catch(fail));
      $("adminList").append(row);
    }
    for (const [host, r] of Object.entries(rooms)) {
      if (!r.members) continue;
      const row = document.createElement("div"); row.className = "item";
      row.innerHTML = `<span class="g">Phòng chờ ${modeName(r)} của ${esc(nameOf(host))}</span>`;
      addButton(row, "Đóng phòng", () => db.ref("rooms/" + host).remove().then(() => row.remove()).catch(fail));
      $("adminList").append(row);
    }
    for (const [id, u] of Object.entries(accounts).sort((a, b) => String(a[1].name).localeCompare(String(b[1].name)))) {
      const row = document.createElement("div"); row.className = "item wrap"; row.dataset.name = String(u.name || id).toLowerCase();
      row.innerHTML = `<span class="g">${esc(u.name || "(không tên)")}${id === uid ? " (bạn)" : ""}<br><small>${online[id] ? "đang online" : "offline"}${admins[id] ? " · admin" : ""}</small></span>`;
      addButton(row, "Sửa điểm", () => editUser(id, u));
      if (id !== uid) {
        addButton(row, "Cấm", () => blockUser(id, u));
        if (superOk) addButton(row, admins[id] ? "Gỡ admin" : "Cấp admin", () => db.ref("admins/" + id).set(admins[id] ? null : true).then(openAdmin).catch(fail));
        deleteButton(row, id);
      }
      $("adminUsers").append(row);
    }
    $("adminSearch").oninput = () => { const q = $("adminSearch").value.trim().toLowerCase(); [...$("adminUsers").children].forEach(r => r.hidden = !r.dataset.name.includes(q)); };
  } catch (e) { fail(e); }
}
