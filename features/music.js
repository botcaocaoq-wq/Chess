// ===== NHẠC NỀN (file audio/background.mp3) =====
const bgm = new Audio("audio/background.mp3");
bgm.loop = true; bgm.volume = .5; bgm.preload = "none";
let musicOn = true, duck = null;
try { musicOn = localStorage.getItem("music") !== "off"; } catch { }
function setMusic(on) {
  musicOn = on;
  try { localStorage.setItem("music", on ? "on" : "off"); } catch { }
  if (on) bgm.play().catch(() => { }); else bgm.pause();
  $("btnMusic").textContent = on ? "Tắt nhạc nền" : "Bật nhạc nền";
}
// thắng trận: hạ nhạc nền để nghe tiếng kèn chiến thắng
function winMusic() {
  if (muted) return;
  clearTimeout(duck); bgm.volume = .08; play("fanfare");
  duck = setTimeout(() => bgm.volume = .5, 3500);
}
// trình duyệt chỉ cho phát nhạc sau khi người dùng bấm vào trang
function kick(e) {
  if (e.target?.id === "btnMusic") return;
  if (musicOn && bgm.paused) bgm.play().then(() => document.removeEventListener("click", kick, true)).catch(() => { });
}
document.addEventListener("click", kick, true);
$("btnMusic").onclick = () => { if (musicOn && bgm.paused) setMusic(true); else setMusic(!musicOn); };
$("btnMusic").textContent = musicOn ? "Tắt nhạc nền" : "Bật nhạc nền";
