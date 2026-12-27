// ===== CHAT TRONG VÁN =====
function showChat() {
  const list = Object.values(G?.chat || {}).sort((a, b) => a.t - b.t).slice(-50), box = $("chatLog");
  const key = (gid || "") + G.start + ":" + list.length;
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  box.innerHTML = list.map(m => `<div><b>${esc(nameOf(m.uid))}:</b> ${esc(String(m.msg).slice(0, 120))}</div>`).join("");
  box.scrollTop = box.scrollHeight;
  const last = list[list.length - 1];
  if (last && last.uid !== uid && now() - last.t < 5000) { play("emoji"); notify(nameOf(last.uid) + ": " + String(last.msg).slice(0, 120)); }
}
$("chatForm").onsubmit = e => {
  e.preventDefault();
  const msg = $("chatInput").value.trim().slice(0, 120);
  if (!msg || !G) return;
  const m = { uid, t: now(), msg }, key = m.t + "_" + Math.floor(Math.random() * 1e6);
  $("chatInput").value = "";
  if (G.local) { G.chat = { ...G.chat, [key]: m }; showChat(); }
  else db.ref(`games/${gid}/chat/${key}`).set(m).catch(fail);
};
