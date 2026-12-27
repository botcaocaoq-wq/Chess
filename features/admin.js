// ===== QUẢN TRỊ VIÊN =====
// Muốn làm quản trị viên phải nhập đúng khóa. Khóa KHÔNG nằm trong mã web:
// máy chủ Firebase (Realtime Database > Rules) tự kiểm tra khóa.
let adminOk = false;
const isAdmin = () => adminOk;
// nghe dữ liệu, bỏ qua lỗi quyền (khi chưa dán luật mới)
const quiet = (path, fn) => { const r = db.ref(path); r.on("value", s => fn(s.val()), () => { }); listeners.push(r); };
function watchAccount() {
  adminOk = false;
  quiet("admins/" + uid, v => { adminOk = !!v; if (G) drawGame(); });
  quiet("banned/" + uid, v => { if (v) auth.signOut().then(() => fail("Tài khoản này đã bị quản trị viên xóa.")); });
}
$("btnAdmin").onclick = () => adminOk ? openAdmin() : askKey();
function askKey() {
  modal(`<p><b>Nhập khóa quản trị viên</b></p><p><input id="adminKey" type="password" autocomplete="off" placeholder="Khóa"></p>`,
    [["Xác nhận", async () => {
      const key = $("adminKey").value.trim(); if (!key) return;
      try { await db.ref("admins/" + uid).set(key); adminOk = true; openAdmin(); }
      catch { modal("<p>Sai khóa, hoặc chưa dán file rules.json mới vào Firebase.</p>", [["Thử lại", askKey], ["Đóng"]]); }
    }], ["Đóng"]]);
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
    catch (e) { b.disabled = false; b.textContent = "Xóa"; armed = false; b.classList.remove("danger"); fail(e); modal("<p>Không xóa được. Kiểm tra đã dán rules.json mới vào Firebase chưa.</p>", [["Đóng"]]); }
  });
}
async function openAdmin() {
  if (!isAdmin()) return;
  try {
    const all = (await db.ref("games").once("value")).val() || {};
    const accounts = (await db.ref("users").once("value")).val() || {};
    const live = Object.entries(all).filter(([, g]) => g.seats && !g.result);
    modal(`<p><b>Quản trị: ${live.length} trận đang diễn ra</b></p><div id="adminList"></div>
      <p><b>Tài khoản</b></p><input id="adminSearch" placeholder="Tìm tên..."><div id="adminUsers"></div>`, [["Làm mới", openAdmin], ["Đóng"]]);
    for (const [id, g] of live) {
      const row = document.createElement("div"); row.className = "item";
      row.innerHTML = `<span class="g"><b>${modeName(g)}</b><br><small>${g.seats.map(s => esc(nameOf(s))).join(" · ")}</small></span>`;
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
    for (const [id, u] of Object.entries(accounts).filter(([id]) => id !== uid).sort((a, b) => String(a[1].name).localeCompare(String(b[1].name)))) {
      const row = document.createElement("div"); row.className = "item"; row.dataset.name = String(u.name || id).toLowerCase();
      row.innerHTML = `<span class="g">${esc(u.name || "(không tên)")}<br><small>${online[id] ? "đang online" : "offline"}</small></span>`;
      deleteButton(row, id);
      $("adminUsers").append(row);
    }
    $("adminSearch").oninput = () => { const q = $("adminSearch").value.trim().toLowerCase(); [...$("adminUsers").children].forEach(r => r.hidden = !r.dataset.name.includes(q)); };
  } catch (e) { fail(e); }
}
