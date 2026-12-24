// ===== ẢNH ĐẠI DIỆN =====
// chỉ chấp nhận ảnh có sẵn hoặc ảnh nhỏ dạng data (tránh người khác chèn mã độc)
const AVATAR_OK = /^(e[0-7]\.png|ngua[0-3]\.png|data:image\/jpeg;base64,[A-Za-z0-9+/=]{100,30000})$/;
function avatar(id, size = 32) {
  const a = users[id]?.avatar;
  if (a && AVATAR_OK.test(a)) return `<img class="ava" style="width:${size}px;height:${size}px" src="${a.startsWith("data:") ? a : "anh/" + a}" alt="">`;
  const letter = id === "ai" ? "🤖" : esc((users[id]?.name || "?")[0].toUpperCase());
  return `<span class="ava" style="width:${size}px;height:${size}px;font-size:${size / 2}px">${letter}</span>`;
}
const saveAvatar = a => db.ref(`users/${uid}/avatar`).set(a).catch(fail);
$("btnAvatar").onclick = () => {
  const presets = [0, 1, 2, 3, 4, 5, 6, 7].map(i => `e${i}.png`).concat([0, 1, 2, 3].map(i => `ngua${i}.png`));
  modal(`<p><b>Chọn ảnh đại diện</b></p><div class="row">${presets.map(p => `<img class="ava pick" data-a="${p}" src="anh/${p}" alt="">`).join("")}</div>
    <p>Hoặc tải ảnh của bạn: <input type="file" id="avaFile" accept="image/*"></p>`, [["Đóng"], ["Bỏ ảnh", () => saveAvatar(null)]]);
  $("dlgBody").querySelectorAll(".pick").forEach(el => el.onclick = () => { saveAvatar(el.dataset.a); $("dlg").close(); });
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
