// ===== QUẢN LÝ VÁN ĐẤU =====
let gameRef = null, clocks = null, watching = false;
// quản trị viên vào xem ván của người khác (chỉ xem, không can thiệp được)
function watchGame(id) {
  if (inGame() && !watching) return modal("<p>Bạn đang trong ván, không xem ván khác được.</p>", [["Đóng"]]);
  openGame(id, true);
}
function stopWatch() { watching = false; openGame(null); db.ref("userGame/" + uid).once("value").then(s => s.val() && openGame(s.val())); }
function openGame(id, spectate = false) {
  if (G?.local && !spectate) return;
  if (watching && !id && !spectate && gameRef) { if (G) return; }
  if (gameRef) gameRef.off();
  watching = spectate; gid = id; G = null; sel = null; gameRef = null;
  if (!id) return showLobby();
  gameRef = db.ref("games/" + id); listeners.push(gameRef);
  gameRef.on("value", s => {
    const g = s.val();
    if (!g || !g.seats) return watching ? stopWatch() : db.ref("userGame/" + uid).remove();
    const first = !G; if (first || (g.moves || []).length !== (G.moves || []).length) sel = null; G = g;
    if (first) { if ($("dlg").open) $("dlg").close(); $("lobby").hidden = true; $("game").hidden = false; }
    if (!watching) db.ref("presence/" + uid + "/busy").set(!G.result);
    drawGame(); settle();
  }, fail);
}
function showLobby() { $("game").hidden = true; $("lobby").hidden = false; }
function leaveGame() {
  if (G?.local) { G = null; $("err").textContent = ""; showLobby(); db.ref("userGame/" + uid).once("value").then(s => openGame(s.val())); }
  else db.ref("userGame/" + uid).remove();
}
