// ===== DANH SÁCH TRÒ CHƠI VÀ TÌM KIẾM =====
const CATALOG = [["chess", "Cờ Vua"], ["xq", "Cờ Tướng"], ["up", "Cờ Úp"], ["go", "Cờ Vây"], ["caro", "Cờ Caro (gomoku)"], ["dam", "Cờ Đam (checkers)"], ["reversi", "Cờ Lật (othello, reversi)"], ["four", "Cờ Thả 4 Cột (connect four)"], ["shogi", "Shogi (cờ tướng Nhật)"], ["jungle", "Cờ Thú (jungle chess)"], ["ganh", "Cờ Gánh"], ["gammon", "Backgammon"], ["chess3", "Cờ Vua 3 Người"], ["tamquoc", "Cờ Tướng Tam Quốc (3 người)"], ["pentago", "Pentago (cờ xoay)"], ["cocho", "Cờ Chó"], ["cotoan", "Cờ Toán Việt Nam"], ["tulenh", "Cờ Tư Lệnh"], ["ngua", "Cờ Cá Ngựa"], ["typhu", "Cờ Tỷ Phú (monopoly)"], ["go2", "Cờ Vây đội 2v2"]];
const MULTI = ["ngua", "typhu", "go2", "chess3", "tamquoc"];
const plain = t => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
function drawCatalog() {
  const q = plain($("gameSearch").value.trim()), box = $("gameList"); box.innerHTML = "";
  CATALOG.filter(([, n]) => plain(n).includes(q)).forEach(([type, name]) => addButton(box, name, () => pickGame(type)));
  if (!box.children.length) box.textContent = "Không tìm thấy trò chơi.";
}
function pickGame(type) {
  if (MULTI.includes(type)) return newRoom(type);
  const others = Object.keys(online).filter(id => id !== uid && users[id] && !online[id].busy);
  modal(`<p><b>${CATALOG.find(c => c[0] === type)[1]}</b></p><p>${others.length ? "Bấm tên để mời:" : "Chưa có ai rảnh. Bạn có thể đấu với máy AI."}</p><div class="row" id="pickList"></div>`,
    [["Đấu máy AI", () => openAI(type)], ["Đóng"]]);
  others.forEach(id => addButton($("pickList"), users[id].name, () => askInvite(id, type)));
}
$("gameSearch").oninput = drawCatalog;
drawCatalog();
