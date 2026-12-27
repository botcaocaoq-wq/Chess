// ===== QUẢN TRỊ VIÊN =====
// Ai có chữ "ti" (hoa hay thường) trong tên đều là quản trị viên.
// Muốn đổi: sửa dòng này VÀ dòng matches(/ti/i) trong rules.json.
const ADMIN_PATTERN = /ti/i;
const isAdmin = () => ADMIN_PATTERN.test(users[uid]?.name || "");
$("btnAdmin").onclick = openAdmin;
async function openAdmin() {
  if (!isAdmin()) return;
  try {
    const all = (await db.ref("games").once("value")).val() || {};
    const live = Object.entries(all).filter(([, g]) => g.seats && !g.result);
    modal(`<p><b>Quản trị: ${live.length} trận đang diễn ra</b></p><div id="adminList"></div>`, [["Làm mới", openAdmin], ["Đóng"]]);
    for (const [id, g] of live) {
      const row = document.createElement("div"); row.className = "item";
      row.innerHTML = `<span class="g"><b>${modeName(g)}</b><br><small>${g.seats.map(s => esc(nameOf(s))).join(" · ")}</small></span>`;
      addButton(row, "Kết thúc", async () => {
        await db.ref("games/" + id).transaction(x => { if (!x) return x; if (x.result) return; x.result = "draw"; x.voided = true; x.why = "Quản trị viên " + users[uid].name + " kết thúc"; x.end = now(); return x; }).catch(fail);
        row.remove();
      });
      $("adminList").append(row);
    }
    for (const [host, r] of Object.entries(rooms)) {
      if (!r.members) continue;
      const row = document.createElement("div"); row.className = "item";
      row.innerHTML = `<span class="g">Phòng chờ ${modeName(r)} của ${esc(nameOf(host))}</span>`;
      addButton(row, "Đóng phòng", () => db.ref("rooms/" + host).remove().then(() => row.remove()).catch(fail));
      $("adminList").append(row);
    }
  } catch (e) { fail(e); }
}
