// ===== QUẢN LÝ VÁN ĐẤU =====
let gameRef = null, clocks = null;
function openGame(id) {
  if (G?.local) return;
  if (gameRef) gameRef.off();
  gid = id; G = null; sel = null; gameRef = null;
  if (!id) return showLobby();
  gameRef = db.ref("games/" + id); listeners.push(gameRef);
  gameRef.on("value", s => {
    const g = s.val();
    if (!g || !g.seats) return db.ref("userGame/" + uid).remove();
    const first = !G; if (first || (g.moves || []).length !== (G.moves || []).length) sel = null; G = g;
    if (first) { if ($("dlg").open) $("dlg").close(); $("lobby").hidden = true; $("game").hidden = false; }
    db.ref("presence/" + uid + "/busy").set(!G.result);
    drawGame(); settle();
  }, fail);
}
function showLobby() { $("game").hidden = true; $("lobby").hidden = false; }
function leaveGame() {
  if (G?.local) { G = null; $("err").textContent = ""; showLobby(); db.ref("userGame/" + uid).once("value").then(s => openGame(s.val())); }
  else db.ref("userGame/" + uid).remove();
}
