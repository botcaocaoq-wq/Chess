// ===== NÚT HƯỚNG DẪN (mỗi tài khoản xem được 1 lần cho mỗi loại cờ) =====
// Nội dung lấy từ luat.html nên chỉ cần sửa luật ở một chỗ.
const tutSeen = {};
function tutorialButton(box, type) {
  const key = type === "go2" ? "go" : type;
  if (tutSeen[uid + key] || users[uid]?.tut?.[key]) return;
  const b = addButton(box, "Hướng dẫn (xem 1 lần)", async () => {
    b.disabled = true;
    try {
      const page = new DOMParser().parseFromString(await (await fetch("luat.html")).text(), "text/html");
      const rule = page.getElementById(key);
      if (!rule) throw new Error("Không tìm thấy hướng dẫn.");
      modal(`<h3>${rule.querySelector("summary").innerHTML}</h3>${rule.querySelector("ul").outerHTML}`, [["Đã hiểu"]]);
      tutSeen[uid + key] = true; b.remove();
      db.ref(`users/${uid}/tut/${key}`).set(true).catch(fail);
    } catch (e) { b.disabled = false; fail(e); }
  });
}
