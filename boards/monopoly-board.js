// ===== BÀN CỜ TỶ PHÚ =====
const TP_PLAYER = ["#e0352f", "#1f63c4", "#2c9c4a", "#8a3fc4"];
// ô 0 ở góc dưới phải, đi theo chiều kim đồng hồ
const tpGrid = i => i <= 10 ? [11, 11 - i] : i <= 20 ? [11 - (i - 10), 1] : i <= 30 ? [1, 1 + (i - 20)] : [1 + (i - 30), 11];
const tpArt = t => t.t === "station" ? (t.name.startsWith("Ga") ? "steam-locomotive" : "bus") : t.t === "util" ? (t.name.includes("Điện") ? "light-bulb" : "tap") :
  t.t === "tax" ? (t.v > 100 ? "money-stack" : "diamond-ring") : { go: "flying-flag", chest: "chest", chance: "uncertainty", visit: "prisoner", park: "city-car", gojail: "police-officer-head" }[t.t];
function drawTp(s) {
  const box = $("monopoly"); box.innerHTML = "";
  TP_TILES.forEach((t, i) => {
    const [row, col] = tpGrid(i), d = document.createElement("div"), own = s.owner[i];
    d.className = "tile t-" + t.t + (i % 10 === 0 ? " corner" : i < 10 ? " s-b" : i < 20 ? " s-l" : i < 30 ? " s-t" : " s-r"); d.style.gridArea = `${row}/${col}`; d.title = t.name + (t.price ? ` · giá ${t.price}k` : "");
    if (own !== undefined) d.style.boxShadow = `inset 0 0 0 3px ${TP_PLAYER[own]}`;
    d.innerHTML = (t.t === "land" ? `<i style="background:${TP_GROUPS[t.group]}">${s.level[i] === 4 ? gi("modern-city") : gi("house").repeat(s.level[i] || 0)}</i>` : gi(tpArt(t))) +
      `<b>${t.name}</b>` + (t.price ? `<small>${t.price}k</small>` : "") +
      `<span class="tokens">${s.pos.map((at, p) => at === i && !s.out[p] ? `<u style="background:${TP_PLAYER[p]}">${p + 1}</u>` : "").join("")}</span>`;
    d.onclick = () => modal(`<p><b>${esc(t.name)}</b>${t.price ? `<br>Giá ${t.price}k` : ""}${own !== undefined ? `<br>Chủ: ${esc(nameOf(G.seats[own]))}<br>Tiền thuê: ${t.t === "util" ? "theo xúc xắc" : tpRent(s, i, 0) + "k"}` : ""}</p>`, [["Đóng"]]);
    box.append(d);
  });
  const mid = document.createElement("div"); mid.className = "middle";
  mid.innerHTML = `${gi("village", "city")}<h3>CỜ TỶ PHÚ</h3>` + G.seats.map((id, p) => `<div style="color:${TP_PLAYER[p]}">${p === s.turn && !G.result ? "▶ " : ""}${p + 1}. ${esc(nameOf(id))}: ${s.out[p] ? "phá sản" : s.cash[p] + "k"}${s.jail[p] ? " (ở tù)" : ""}</div>`).join("") +
    `<p class="dice">${s.dice ? s.dice.map(die).join("") : ""}</p><small>${s.log.map(esc).join("<br>")}</small><small>Vòng ${s.rounds + 1}/${TP_MAX_ROUNDS}</small>`;
  box.append(mid);
}
function tpActions(s, act, count) {
  const rnd = n => Math.floor(Math.random() * n);
  if (s.phase === "buy") {
    const t = TP_TILES[s.pos[s.turn]];
    act(`Mua ${t.name} (${t.price}k)`, () => push("b", count)); act("Không mua", () => push("s", count));
  } else {
    act("Đổ xúc xắc", () => push(`r:${1 + rnd(6)}:${1 + rnd(6)}:${rnd(TP_CARDS.length)}`, count));
    tpBuildable(s).forEach(i => act(`Xây ${TP_TILES[i].name} (${tpBuildCost(i)}k)`, () => push("h:" + i, count)));
  }
}
