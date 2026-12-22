$("tabChess").onclick = () => setTab("chess");
$("tabGo").onclick = () => setTab("go");
function setTab(t) { tab = t; $("tabChess").classList.toggle("on", t === "chess"); $("tabGo").classList.toggle("on", t === "go"); drawLobby(); }

function stop() {
  listeners.forEach(r => r.off()); listeners = []; uid = gid = G = null; users = {}; online = {};
  if ($("dlg").open) $("dlg").close();
  $("login").hidden = false; $("lobby").hidden = $("game").hidden = true;
}

function start(u) {
  stop(); uid = u.uid; $("login").hidden = true; $("lobby").hidden = false; $("pass").value = "";
  watch("users", v => { users = Object.fromEntries(Object.entries(v || {}).filter(([, u]) => u.name && u.chess && u.go)); announce(); drawLobby(); settle(); });
  watch(".info/connected", c => { if (c) { announced = false; announce(); } });
  watch("presence", v => { online = v || {}; drawLobby(); if (G) drawGame(); });
  watch("invites/" + uid, showInvite);
  watch("userGame/" + uid, openGame);
}
let announced = false;
function announce() {
  if (announced || !users[uid]) return;
  announced = true;
  const r = db.ref("presence/" + uid);
  r.onDisconnect().remove().then(() => r.set({ name: users[uid].name, busy: !!(G && !G.result) })).catch(fail);
}

function drawLobby() {
  const me = users[uid]; if (!me) return;
  $("me").innerHTML = badge(me[tab].elo) + `<b>${esc(me.name)}</b> ${me[tab].elo} điểm · ${me[tab].w} thắng, ${me[tab].l} thua, ${me[tab].d} hòa`;
  const others = Object.entries(online).filter(([id]) => id !== uid && users[id]);
  $("online").innerHTML = others.map(([id, p]) => `<div class="item player" data-id="${esc(id)}">${badge(users[id][tab].elo)}<span class="g">${esc(users[id].name)}</span><small>${p.busy ? "đang chơi" : "🟢 rảnh"}</small></div>`).join("") || "<p>Chưa có ai khác online.</p>";
  $("online").querySelectorAll(".player").forEach(e => e.onclick = () => choose(e.dataset.id));
  $("rank").innerHTML = Object.values(users).sort((a, b) => b[tab].elo - a[tab].elo).slice(0, 50)
    .map((p, i) => `<div class="item">${i + 1}. ${badge(p[tab].elo)}<span class="g">${esc(p.name)}</span><b>${p[tab].elo}</b></div>`).join("");
}
