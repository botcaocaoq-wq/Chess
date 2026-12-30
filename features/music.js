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
// nhạc nền chung của server do quản trị viên tải lên
const MUSIC_DEFAULT = "audio/background.mp3", MUSIC_LIMIT = 7 * 1024 * 1024;
let musicVer = null;
function useMusic(src) { const playing = !bgm.paused; bgm.src = src; if (playing || musicOn) bgm.play().catch(() => { }); }
function watchMusic() {
  quiet("config/musicVer", async v => {
    if (v === musicVer) return;
    if (!v) { if (musicVer) useMusic(MUSIC_DEFAULT); musicVer = v; return; }
    musicVer = v;
    const data = (await db.ref("config/music").once("value")).val();
    if (musicVer === v && /^data:audio\//.test(data || "")) useMusic(data);
  });
}
function musicMenu() {
  modal(`<p><b>Đổi nhạc nền cho cả server</b></p><p>Chọn file mp3 (tối đa 7 MB): <input type="file" id="musicFile" accept="audio/*"></p><p id="musicMsg"></p>`,
    [["Dùng lại nhạc gốc", async () => { try { await db.ref("config/music").remove(); await db.ref("config/musicVer").remove(); } catch (e) { fail(e); } }], ["Quay lại", openAdmin]]);
  $("musicFile").onchange = e => {
    const file = e.target.files[0]; if (!file) return;
    if (!file.type.startsWith("audio/") || file.size > MUSIC_LIMIT) return $("musicMsg").textContent = "Chỉ nhận file nhạc dưới 7 MB.";
    const reader = new FileReader();
    reader.onload = async () => {
      $("musicMsg").textContent = "Đang tải lên...";
      try { await db.ref("config/music").set(reader.result); await db.ref("config/musicVer").set(now()); $("musicMsg").textContent = "Xong. Mọi người sẽ nghe bài mới."; }
      catch { $("musicMsg").textContent = "Không tải lên được. Kiểm tra đã dán rules.json mới chưa."; }
    };
    reader.readAsDataURL(file);
  };
}
// trình duyệt chỉ cho phát nhạc sau khi người dùng bấm vào trang
function kick(e) {
  if (e.target?.id === "btnMusic") return;
  if (musicOn && bgm.paused) bgm.play().then(() => document.removeEventListener("click", kick, true)).catch(() => { });
}
document.addEventListener("click", kick, true);
$("btnMusic").onclick = () => { if (musicOn && bgm.paused) setMusic(true); else setMusic(!musicOn); };
$("btnMusic").textContent = musicOn ? "Tắt nhạc nền" : "Bật nhạc nền";
