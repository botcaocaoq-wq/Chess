// ===== SẢNH CHỜ =====
let announced = false, lastRooms = new Set();
function announce() {
  if (announced || !users[uid]) return;
  announced = true;
  const r = db.ref("presence/" + uid);
  r.onDisconnect().remove().then(() => r.set({ name: users[uid].name, busy: inGame() })).catch(fail);
}
function stop() {
  listeners.forEach(r => r.off()); listeners = []; uid = gid = G = null; users = {}; online = {}; rooms = {};
  if ($("dlg").open) $("dlg").close();
  $("login").hidden = false; $("lobby").hidden = $("game").hidden = true;
}
function start(u) {
  stop(); uid = u.uid; announced = false; lastRooms = new Set(); $("login").hidden = true; $("lobby").hidden = false; $("pass").value = "";
  watch(".info/serverTimeOffset", v => offset = v || 0);
  watch("users", v => { users = Object.fromEntries(Object.entries(v || {}).filter(([, u]) => u.name && u.chess && u.go)); announce(); drawLobby(); drawRooms(); settle(); });
  watch(".info/connected", c => { if (c) { announced = false; announce(); } });
  watch("presence", v => { online = v || {}; drawLobby(); if (G) drawGame(); });
  watch("invites/" + uid, showInvite);
  watch("rooms", v => { rooms = v || {}; drawRooms(); });
  watch("userGame/" + uid, openGame);
}
$("tabChess").onclick = () => setTab("chess");
$("tabGo").onclick = () => setTab("go");
$("tabXq").onclick = () => setTab("xq");
$("tabUp").onclick = () => setTab("up");
function setTab(t) { tab = t; [["tabChess", "chess"], ["tabGo", "go"], ["tabXq", "xq"], ["tabUp", "up"]].forEach(([id, k]) => $(id).classList.toggle("on", t === k)); drawLobby(); }
const rating = id => users[id]?.[tab] || fresh();
function drawLobby() {
  const me = users[uid]; if (!me) return;
  $("me").innerHTML = avatar(uid, 46) + badge(rating(uid).elo) + `<b>${esc(me.name)}</b> ${rating(uid).elo} điểm · ${rating(uid).w} thắng, ${rating(uid).l} thua, ${rating(uid).d} hòa`;
  const others = Object.entries(online).filter(([id]) => id !== uid && users[id]);
  $("online").innerHTML = others.map(([id, p]) => `<div class="item player" data-id="${esc(id)}">${avatar(id)}${badge(rating(id).elo)}<span class="g">${esc(users[id].name)}</span><small>${p.busy ? "đang chơi" : "🟢 rảnh"}</small></div>`).join("") || "<p>Chưa có ai khác online.</p>";
  $("online").querySelectorAll(".player").forEach(e => e.onclick = () => choose(e.dataset.id));
  $("rank").innerHTML = Object.keys(users).sort((a, b) => rating(b).elo - rating(a).elo).slice(0, 50)
    .map((id, i) => `<div class="item">${i + 1}. ${avatar(id)}${badge(rating(id).elo)}<span class="g">${esc(users[id].name)}</span><b>${rating(id).elo}</b></div>`).join("");
}
