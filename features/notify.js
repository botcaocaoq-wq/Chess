// ===== THÔNG BÁO NGOÀI MÀN HÌNH =====
// Hiện khi bạn đang ở tab khác hoặc thu nhỏ trình duyệt (web vẫn phải đang mở).
function notify(text) {
  if (!document.hidden || !("Notification" in window) || Notification.permission !== "granted") return;
  try { const n = new Notification("Chess World", { body: text, tag: text }); n.onclick = () => { window.focus(); n.close(); }; } catch { }
}
const notifyLabel = () => $("btnNotify").textContent = "Notification" in window && Notification.permission === "granted" ? "Đã bật thông báo" : "Bật thông báo";
$("btnNotify").onclick = async () => {
  if (!("Notification" in window)) return fail("Trình duyệt này không hỗ trợ thông báo");
  await Notification.requestPermission(); notifyLabel();
  if (Notification.permission === "denied") fail("Bạn đã chặn thông báo. Bấm biểu tượng cạnh thanh địa chỉ để cho phép lại.");
};
notifyLabel();
