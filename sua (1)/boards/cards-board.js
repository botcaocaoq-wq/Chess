// ===== BÀN BÀI 3D =====
const SUIT = ["♠", "♣", "♦", "♥"], RANKS = ["3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A", "2"];
let cardSel = new Set(), cardKey = "", dealt = "";
// vị trí các chất trên lá số (cột %, hàng %)
const PIPS = { A: [[50, 50]], 2: [[50, 18], [50, 82]], 3: [[50, 18], [50, 50], [50, 82]], 4: [[28, 18], [72, 18], [28, 82], [72, 82]] };
PIPS[5] = [...PIPS[4], [50, 50]];
PIPS[6] = [[28, 18], [72, 18], [28, 50], [72, 50], [28, 82], [72, 82]];
PIPS[7] = [...PIPS[6], [50, 34]]; PIPS[8] = [...PIPS[7], [50, 66]];
PIPS[9] = [[28, 16], [72, 16], [28, 39], [72, 39], [50, 50], [28, 61], [72, 61], [28, 84], [72, 84]];
PIPS[10] = [[28, 16], [72, 16], [50, 27], [28, 39], [72, 39], [28, 61], [72, 61], [50, 73], [28, 84], [72, 84]];
function tlFace(id) {
  const r = RANKS[tlRank(id)], s = SUIT[tlSuit(id)];
  const corner = `<span class="cn">${r}<b>${s}</b></span><span class="cn br">${r}<b>${s}</b></span>`;
  const mid = PIPS[r] ? `<span class="pips${r === "A" ? " ace" : ""}">${PIPS[r].map(([x, y]) => `<i style="left:${x}%;top:${y}%"${y > 50 ? ' class="dn"' : ""}>${s}</i>`).join("")}</span>`
    : `<span class="court c${r}">${gi(r === "J" ? "horse-head" : r === "Q" ? "diamond-ring" : "trophy-cup")}<b>${r}</b><em>${s}</em></span>`;
  return `<span class="face front ${tlRed(id) ? "red" : "black"}">${corner}${mid}</span>`;
}
const BM_SYMBOL = { cam: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M6.5 17.5l11-11"/></svg>', dao: '<svg viewBox="0 0 24 24"><path d="M4 9h13l-4-4M20 15H7l4 4"/></svg>', doi: '<span class="quad4"><i></i><i></i><i></i><i></i></span>' };
function bmFace(id) {
  const c = bmCard(id), sym = BM_SYMBOL[c.kind] || (c.kind === "+4" ? `${BM_SYMBOL.doi}<b>+4</b>` : c.kind);
  const small = c.kind === "cam" ? "Ø" : c.kind === "dao" ? "⇄" : c.kind === "doi" ? "✦" : c.kind;
  return `<span class="face front bm k${c.color < 0 ? "w" : c.color}"><span class="cn">${small}</span><span class="cn br">${small}</span><span class="gem"></span><span class="val">${sym}</span></span>`;
}
const cardHTML = (type, id, cls = "", style = "") => `<span class="card3d ${type} ${cls}" data-c="${id}" style="${style}"><span class="flip">${type === "tienlen" ? tlFace(id) : bmFace(id)}<span class="face back">${type === "tienlen" ? gi("horse-head") : "<b>BÀI<br>MÀU</b>"}</span></span></span>`;
const cardBack = (type, style = "") => `<span class="card3d ${type} down" style="${style}"><span class="flip"><span class="face back">${type === "tienlen" ? gi("horse-head") : "<b>BÀI<br>MÀU</b>"}</span></span></span>`;

function drawCards(s, myTurn, count) {
  const box = $("cards"), type = G.type, me = G.seats.indexOf(uid), n = G.seats.length, watching = me < 0;
  const key = (gid || "local") + G.start;
  if (cardKey !== key + ":" + count) { cardSel = new Set(); cardKey = key + ":" + count; }
  const fresh = dealt !== key; dealt = key;
  const base = Math.max(0, me);
  // người khác ngồi quanh bàn
  const others = range(n).map(k => (base + k) % n).filter(p => p !== me).map(p => {
    const k = s.hands[p].length;
    return `<div class="seat${p === s.turn && !G.result ? " turn" : ""}">${avatar(G.seats[p], 30)}<b>${esc(nameOf(G.seats[p]))}</b><small>${s.out[p] ? "đã rời" : k + " lá"}${type === "tienlen" && s.passed[p] ? " · bỏ lượt" : ""}</small>
      <div class="fan">${range(Math.min(k, 13)).map(i => cardBack(type, `--i:${i - (Math.min(k, 13) - 1) / 2}`)).join("")}</div></div>`;
  }).join("");
  let center = "";
  if (type === "tienlen") {
    center = s.table ? `<div class="played">${s.table.cards.map((c, i) => cardHTML(type, c, "", `--i:${i - (s.table.cards.length - 1) / 2}`)).join("")}</div><small>${esc(nameOf(G.seats[s.table.by]))} vừa đánh</small>`
      : `<small>Bàn trống, ${s.turn === me ? "bạn" : esc(nameOf(G.seats[s.turn]))} được đánh bộ bất kỳ</small>`;
  } else {
    const top = s.discard[s.discard.length - 1];
    center = `<div class="piles"><div class="stack" id="bmDraw">${cardBack(type)}<small>Còn ${s.pile.length}</small></div><div class="played">${cardHTML(type, top, "", "--i:0")}</div></div>
      <small>Màu: <span class="colorTag k${s.color}">${BM_COLORS[s.color]}</span> · chiều ${s.dir > 0 ? "xuôi" : "ngược"}${s.note ? " · " + s.note : ""}</small>`;
  }
  const hand = watching ? [] : s.hands[me].slice();
  if (type === "baimau") hand.sort((a, b) => a - b);
  box.className = "table3d " + type + (fresh ? " dealing" : "");
  box.innerHTML = `<div class="seats">${others}</div><div class="felt">${center}</div>
    <div class="hand3d">${hand.map((c, i) => cardHTML(type, c, (cardSel.has(c) ? "sel " : "") + (myTurn && type === "baimau" && bmCan(s, c) && (s.drawn === null || s.drawn === c) ? "can" : ""), `--i:${i - (hand.length - 1) / 2};--d:${i}`)).join("")}</div>
    <div class="row cardbtns"></div>${watching ? "<small>Bạn đang xem, bài của người chơi được úp.</small>" : ""}`;
  const bar = box.querySelector(".cardbtns");
  if (myTurn && type === "tienlen") {
    addButton(bar, "Đánh", () => { const cards = [...cardSel].sort((a, b) => a - b), why = tienlenCheck(s, cards); if (why) return $("err").textContent = why; $("err").textContent = ""; push("p:" + cards.join(","), count); }).className = "go";
    if (s.table) addButton(bar, "Bỏ lượt", () => push("s", count));
  }
  if (myTurn && type === "baimau") {
    if (s.drawn === null) addButton(bar, "Rút 1 lá", () => push("d", count)); else addButton(bar, "Giữ lá, qua lượt", () => push("s", count));
    const d = $("bmDraw"); if (d && s.drawn === null) d.onclick = () => push("d", count);
  }
  box.querySelectorAll(".hand3d .card3d").forEach(el => el.onclick = () => {
    if (!myTurn) return;
    const id = +el.dataset.c;
    if (type === "tienlen") { cardSel.has(id) ? cardSel.delete(id) : cardSel.add(id); return el.classList.toggle("sel"); }
    if (!bmCan(s, id) || (s.drawn !== null && s.drawn !== id)) return $("err").textContent = "Lá này không đánh được";
    $("err").textContent = "";
    if (bmCard(id).color >= 0) return push("p:" + id, count);
    modal("<p>Chọn màu tiếp theo:</p>", BM_COLORS.map((name, c) => [name, () => push(`p:${id}:${c}`, count)]));
  });
}
