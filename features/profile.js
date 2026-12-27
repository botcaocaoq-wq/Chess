// ===== ẢNH ĐẠI DIỆN =====
// chỉ chấp nhận ảnh nhỏ dạng data (tránh người khác chèn mã độc)
const AVATAR_OK = /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]{100,30000}$/;
// hạng Vàng (huy hiệu vàng, từ 1400 điểm ở bất kỳ loại cờ đang xem) viền vàng, còn lại viền nâu
const isGold = id => id !== "ai" && rating(id).elo >= 1400;
const avatar = (id, size = 32) => `<span class="rk ${isGold(id) ? "gold" : "wood"}">${crownWrap(id, avatarImage(id, size), size)}</span>`;
function avatarImage(id, size) {
  const a = users[id]?.avatar;
  if (a && AVATAR_OK.test(a)) return `<img class="ava" style="width:${size}px;height:${size}px" src="${a}" alt="">`;
  const letter = id === "ai" ? "AI" : esc((users[id]?.name || "?")[0].toUpperCase());
  return `<span class="ava" style="width:${size}px;height:${size}px;font-size:${size / 2}px">${letter}</span>`;
}
const saveAvatar = a => db.ref(`users/${uid}/avatar`).set(a).catch(fail);
$("btnAvatar").onclick = () => {
  modal(`<p><b>Đổi ảnh đại diện</b></p><p>Tải ảnh của bạn: <input type="file" id="avaFile" accept="image/*"></p>`,
    [["Đóng"], ["Bỏ ảnh", () => saveAvatar(null)]]);
  $("avaFile").onchange = e => {
    const file = e.target.files[0]; if (!file) return;
    const img = new Image();
    img.onload = () => { // cắt vuông và thu nhỏ còn 96×96
      const c = document.createElement("canvas"), s = Math.min(img.width, img.height); c.width = c.height = 96;
      const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 96, 96);
      x.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 96, 96);
      saveAvatar(c.toDataURL("image/jpeg", .85)); URL.revokeObjectURL(img.src); $("dlg").close();
    };
    img.onerror = () => fail("Không đọc được ảnh này");
    img.src = URL.createObjectURL(file);
  };
};
