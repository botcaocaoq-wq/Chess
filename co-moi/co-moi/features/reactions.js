// ===== EMOJI TRÊU ĐỐI THỦ =====
let lastEmoji = 0, sentAt = 0;
for (let i = 0; i < 8; i++) {
  const img = document.createElement("img"); img.src = `images/e${i}.png`; img.alt = "emoji " + (i + 1);
  img.onclick = () => {
    if (!G || now() - sentAt < 2000) return;
    sentAt = now(); const emo = { uid, e: i, t: now() };
    if (G.local) { G.emo = emo; showEmoji(); } else db.ref(`games/${gid}/emo`).set(emo).catch(fail);
  };
  $("emojis").append(img);
}
function showEmoji() {
  const m = G?.emo;
  if (!m || !Number.isInteger(m.e) || m.t === lastEmoji || now() - m.t > 8000) return;
  lastEmoji = m.t; play("emoji");
  const d = document.createElement("div"); d.className = "bubble";
  d.innerHTML = `<img src="images/e${+m.e}.png" alt=""><small>${esc(nameOf(m.uid))}</small>`;
  $("bubbles").append(d); setTimeout(() => d.remove(), 4000);
}
