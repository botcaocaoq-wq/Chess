// ===== BÀN CỜ TỶ PHÚ =====
const TP_PLAYER = ["#e0352f", "#1f63c4", "#2c9c4a", "#8a3fc4", "#e8820c", "#0f9c9c"];
// ô 0 ở góc dưới phải, đi theo chiều kim đồng hồ
const tpGrid = i => i <= 10 ? [11, 11 - i] : i <= 20 ? [11 - (i - 10), 1] : i <= 30 ? [1, 1 + (i - 20)] : [1 + (i - 30), 11];
const tpArt = t => t.t === "station" ? (t.name.startsWith("Ga") ? "steam-locomotive" : "bus") : t.t === "util" ? (t.name.includes("Điện") ? "light-bulb" : "tap") :
  t.t === "tax" ? (t.v > 100 ? "money-stack" : "diamond-ring") : { go: "flying-flag", chest: "chest", chance: "uncertainty", visit: "prisoner", park: "city-car", gojail: "police-officer-head" }[t.t];
const pawn = (p, cls = "") => `<svg class="pawn ${cls}" viewBox="0 0 24 30" style="color:${TP_PLAYER[p]}"><ellipse cx="12" cy="27" rx="9" ry="2.6" fill="#0005"/><path d="M4 27q0-4 5-6.5L10 13a6 6 0 1 1 4 0l1 7.5q5 2.5 5 6.5z" fill="currentColor" stroke="#fff" stroke-width="1.6"/><circle cx="10" cy="6" r="1.8" fill="#fff9"/><text x="12" y="25.5">${p + 1}</text></svg>`;
let tpLastPos = {};
function tpInfo(s, i) {
  const t = TP_TILES[i], own = s.owner[i];
  const color = t.t === "land" ? TP_GROUPS[t.group] : "#3d5a45";
  const rows = t.t === "land" ? [["Giá đất", t.price], ["Tiền thuê", Math.round(t.price / 10)], ["Đủ nhóm màu", Math.round(t.price / 10) * 2], ...[5, 15, 35, 50].map((k, n) => [n === 3 ? "Khách sạn" : `${n + 1} nhà`, Math.round(t.price / 10) * k]), ["Giá xây mỗi nhà", tpBuildCost(i)]] : t.price ? [["Giá mua", t.price]] : [];
  modal(`<div class="deed"><h3 style="background:${color}">${esc(t.name)}</h3>${rows.map(([a, b]) => `<div><span>${a}</span><b>${b}k</b></div>`).join("") || "<p>Ô đặc biệt</p>"}${own !== undefined ? `<p>Chủ: <b>${esc(nameOf(G.seats[own]))}</b></p>` : ""}</div>`, [["Đóng"]]);
}
function drawTp(s) {
  const box = $("monopoly"); box.innerHTML = "";
  const key = (gid || "local") + G.start, before = tpLastPos.key === key ? tpLastPos.pos : s.pos;
  TP_TILES.forEach((t, i) => {
    const [row, col] = tpGrid(i), d = document.createElement("div"), own = s.owner[i];
    const side = i % 10 === 0 ? "corner" : i < 10 ? "s-b" : i < 20 ? "s-l" : i < 30 ? "s-t" : "s-r";
    d.className = `tile t-${t.t} ${side}`; d.style.gridArea = `${row}/${col}`;
    const band = t.t === "land" ? `<i style="background:${TP_GROUPS[t.group]}">${s.level[i] === 4 ? gi("modern-city") : gi("house").repeat(s.level[i] || 0)}</i>` : "";
    const price = t.price ? `<small${own !== undefined ? ` class="owned" style="background:${TP_PLAYER[own]}"` : ""}>${own !== undefined ? "P" + (own + 1) : t.price + "k"}</small>` : "";
    d.innerHTML = `${band}<span class="body">${t.t === "land" ? "" : gi(tpArt(t))}<b>${t.name}</b>${price}</span>`;
    const here = s.pos.map((at, p) => at === i && !s.out[p] ? pawn(p, (before[p] !== at ? "jump " : "") + (p === s.turn ? "now" : "")) : "").join("");
    if (here) d.insertAdjacentHTML("beforeend", `<span class="tokens">${here}</span>`);
    if (own !== undefined) d.style.setProperty("--own", TP_PLAYER[own]), d.classList.add("has-owner");
    if (i === s.pos[s.turn] && !G.result) d.classList.add("active");
    d.onclick = () => tpInfo(s, i);
    box.append(d);
  });
  tpLastPos = { key, pos: s.pos.slice() };
  const mid = document.createElement("div"), last = s.log[s.log.length - 1] || "Đổ xúc xắc để bắt đầu";
  mid.className = "middle";
  mid.innerHTML = `${gi("village", "city")}<div class="deck chance">${gi("uncertainty")}<b>CƠ HỘI</b></div><div class="deck chest">${gi("chest")}<b>KHÍ VẬN</b></div>
    <h3>CỜ TỶ PHÚ</h3><p class="dice">${s.dice ? s.dice.map(die).join("") : die(1) + die(6)}</p>
    <div class="news">${esc(last)}</div><small>Vòng ${s.rounds + 1}/${TP_MAX_ROUNDS}</small>`;
  box.append(mid);
  // bảng người chơi dưới bàn
  const panel = $("tpPanel"); panel.hidden = false;
  panel.innerHTML = G.seats.map((id, p) => {
    const mine = Object.keys(s.owner).filter(i => s.owner[i] === p).map(Number);
    return `<div class="pcard${p === s.turn && !G.result ? " turn" : ""}${s.out[p] ? " out" : ""}" style="--c:${TP_PLAYER[p]}">${pawn(p)}<div><b>${esc(nameOf(id))}</b><span class="money">${s.out[p] ? "Phá sản" : s.cash[p] + "k"}</span>${s.jail[p] ? "<em>Đang ở tù</em>" : ""}
      <div class="props">${mine.map(i => `<i title="${TP_TILES[i].name}" style="background:${TP_TILES[i].t === "land" ? TP_GROUPS[TP_TILES[i].group] : "#555"}"></i>`).join("")}</div></div></div>`;
  }).join("") + (s.log.length ? `<div class="tplog">${s.log.slice().reverse().map(esc).join("<br>")}</div>` : "");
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
