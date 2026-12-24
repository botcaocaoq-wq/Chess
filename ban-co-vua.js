// ===== BÀN CỜ VUA =====
const PIECE = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟\uFE0E" };
function drawChess(c, myTurn, white, count) {
  const box = $("chess"); box.innerHTML = "";
  const last = (G.moves || [])[count - 1] || "";
  const targets = sel ? c.moves({ square: sel, verbose: true }) : [];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const f = white ? x : 7 - x, r = white ? 8 - y : y + 1, sq = "abcdefgh"[f] + r, p = c.get(sq), d = document.createElement("div");
    d.className = (x + y) % 2 ? "d" : "l"; d.dataset.sq = sq;
    d.style.backgroundPosition = `${x * 100 / 7}% ${y * 100 / 7}%`;
    if (p) d.innerHTML = `<span class="p ${p.color}">${PIECE[p.type]}</span>`;
    if (x === 0) d.insertAdjacentHTML("beforeend", `<i class="rank">${r}</i>`);
    if (y === 7) d.insertAdjacentHTML("beforeend", `<i class="file">${"abcdefgh"[f]}</i>`);
    if (sq === sel) d.classList.add("sel");
    if (targets.some(m => m.to === sq)) d.classList.add("hint");
    if (last.slice(0, 2) === sq || last.slice(2, 4) === sq) d.classList.add("last");
    if (p && p.type === "k" && p.color === c.turn() && c.in_check()) d.classList.add("chk");
    d.onclick = () => {
      if (!myTurn) return;
      const move = targets.find(m => m.to === sq);
      if (move) {
        if (!move.promotion) return push(sel + sq, count);
        const from = sel;
        return modal("<p>Phong cấp thành:</p>", [["Hậu", "q"], ["Xe", "r"], ["Tượng", "b"], ["Mã", "n"]].map(([l, k]) => [l, () => push(from + sq + k, count)]));
      }
      sel = p && p.color === c.turn() ? sq : null; drawChess(c, myTurn, white, count);
    };
    box.append(d);
  }
}
