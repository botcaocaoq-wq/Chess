// ===== BÀN CARO, CỜ LẬT, THẢ 4 CỘT, CỜ ĐAM =====
function drawExtra(s, myTurn, count) {
  const box = $("extra"), rule = EXTRA[G.type]; box.innerHTML = ""; box.className = "board " + G.type;
  if (rule.draw) { box.style.gridTemplateColumns = `repeat(${rule.cols},1fr)`; box.style.aspectRatio = ""; return rule.draw(box, s, myTurn, count); }
  box.style.gridTemplateColumns = `repeat(${s.cols},1fr)`; box.style.aspectRatio = s.cols + "/" + s.rows;
  const legal = myTurn ? rule.legal(s) : [];
  const targets = G.type === "dam" && sel !== null ? legal.filter(m => +m.split("-")[0] === sel) : [];
  s.board.forEach((q, i) => {
    const d = document.createElement("div"), x = i % s.cols, y = (i / s.cols) | 0;
    d.dataset.i = i;
    if (G.type === "dam") d.className = (x + y) % 2 ? "d" : "l";
    if (q) d.innerHTML = `<span class="pc p${q.p}">${G.type === "caro" ? (q.p ? "O" : "X") : q.k ? "♛" : ""}</span>`;
    if (i === s.last) d.classList.add("last");
    if (i === sel) d.classList.add("sel");
    if (targets.some(m => +m.split("-").pop() === i) || (G.type === "reversi" && legal.includes(String(i)))) d.classList.add("hint");
    d.onclick = () => {
      if (!myTurn) return;
      if (G.type === "four") { if (legal.includes(String(x))) push(String(x), count); return; }
      if (G.type !== "dam") { if (legal.includes(String(i))) push(String(i), count); return; }
      const move = targets.find(m => +m.split("-").pop() === i);
      if (move) return push(move, count);
      sel = legal.some(m => +m.split("-")[0] === i) ? i : null; drawExtra(s, myTurn, count);
    };
    box.append(d);
  });
  if (G.type === "reversi") {
    const n = p => s.board.filter(q => q?.p === p).length;
    box.style.aspectRatio = "";
    box.insertAdjacentHTML("beforeend", `<div class="info score"><span class="dot p0"></span> Đen <b>${n(0)}</b><span class="gap"></span><span class="dot p1"></span> Trắng <b>${n(1)}</b></div>`);
  }
}
