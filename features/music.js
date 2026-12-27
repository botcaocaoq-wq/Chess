// ===== NHẠC (phát bằng trình phát YouTube) =====
const MUSIC_BG = "MNb6hEKAS08", MUSIC_WIN = "kPdf02bVy68";
let musicOn = false, winTimer = null;
function player(id, loop) {
  $("player").innerHTML = `<iframe width="220" height="200" title="nhạc" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin" src="https://www.youtube.com/embed/${id}?autoplay=1&playsinline=1${loop ? `&loop=1&playlist=${id}` : ""}"></iframe>`;
}
function setMusic(on) {
  musicOn = on; clearTimeout(winTimer);
  if (on) player(MUSIC_BG, true); else $("player").innerHTML = "";
  $("btnMusic").textContent = on ? "Tắt nhạc nền" : "Bật nhạc nền";
}
function winMusic() {
  if (muted) return;
  clearTimeout(winTimer); player(MUSIC_WIN);
  winTimer = setTimeout(() => setMusic(musicOn), 20000);
}
$("btnMusic").onclick = () => setMusic(!musicOn);
setMusic(false);
