// ===== BÀN SHOGI, CỜ THÚ, CỜ GÁNH, BACKGAMMON =====
const SG_CHAR = { K: ["王将", "玉将"], R: ["飛車", "龍王"], B: ["角行", "龍馬"], G: ["金将"], S: ["銀将", "成銀"], N: ["桂馬", "成桂"], L: ["香車", "成香"], P: ["歩兵", "と金"] };
const sgText = t => [...t].map(c => `<i>${c}</i>`).join("");
const JG_ART = ["", "mouse", "cat", "labrador-head", "wolf-head", "feline", "tiger-head", "lion", "elephant-head"];
const div = (box, cls, html = "", click) => { const d = document.createElement("div"); d.className = cls; d.innerHTML = html; if (click) d.onclick = click; box.append(d); return d; };
// người đi sau nhìn bàn cờ lật ngược lại
const viewOrder = n => { const a = [...Array(n).keys()]; return G.seats.indexOf(uid) === 1 ? a.reverse() : a; };
const redraw = () => drawGame();

function sgDraw(box, s, myTurn, count) {
  const me = G.seats.indexOf(uid) === 1 ? 1 : 0, legal = myTurn ? sgMoves(s) : [];
  const from = typeof sel === "number" ? sel + "-" : typeof sel === "string" ? sel + "*" : null;
  const targets = from ? legal.filter(m => m.startsWith(from)) : [];
  const hand = p => {
    const row = div(box, "hand", `<small>Quân bắt được (${p === me ? "bạn" : "đối thủ"}):</small>`);
    Object.entries(s.hands[p]).filter(([, n]) => n).forEach(([t, n]) => {
      div(row, "sg" + (p === me && sel === t ? " sel" : ""), `${sgText(SG_CHAR[t][0])}<sub>${n}</sub>`, () => { if (myTurn && p === s.turn) { sel = sel === t ? null : t; redraw(); } });
    });
  };
  hand(1 - me);
  viewOrder(81).forEach((i, v) => {
    const q = s.board[i], c = div(box, "cell9", q ? `<span class="sg${q.p !== me ? " opp" : ""}${q.pro ? " pro" : ""}">${sgText(q.t === "K" ? SG_CHAR.K[q.p] : SG_CHAR[q.t][q.pro ? 1 : 0])}</span>` : "", () => {
      if (!myTurn) return;
      const here = targets.filter(m => parseInt(m.split(/[-*]/)[1], 10) === i);
      if (here.length === 2) return modal("<p>Phong cấp quân này?</p>", [["Phong cấp", () => push(here.find(m => m.endsWith("+")), count)], ["Giữ nguyên", () => push(here.find(m => !m.endsWith("+")), count)]]);
      if (here.length) return push(here[0], count);
      sel = q && q.p === s.turn ? i : null; redraw();
    });
    c.dataset.i = i;
    if ([2, 5].includes(v % 9) && [2, 5].includes(v / 9 | 0)) c.classList.add("star");
    if (i === s.last) c.classList.add("last");
    if (i === sel) c.classList.add("sel");
    if (targets.some(m => parseInt(m.split(/[-*]/)[1], 10) === i)) c.classList.add("hint");
  });
  hand(me);
}
// cờ thú và cờ gánh: chọn quân rồi chọn ô đến
function pickMove(box, s, moves, i, cell, myTurn, count) {
  const targets = sel !== null ? moves.filter(m => +m.split("-")[0] === sel) : [];
  cell.dataset.i = i;
  if (i === s.last) cell.classList.add("last");
  if (i === sel) cell.classList.add("sel");
  if (targets.some(m => +m.split("-")[1] === i)) cell.classList.add("hint");
  cell.onclick = () => {
    if (!myTurn) return;
    const move = targets.find(m => +m.split("-")[1] === i);
    if (move) return push(move, count);
    sel = moves.some(m => +m.split("-")[0] === i) ? i : null; redraw();
  };
}
function jgDraw(box, s, myTurn, count) {
  const moves = myTurn ? jgMoves(s) : [];
  viewOrder(63).forEach(i => {
    const q = s.board[i], x = i % 7, y = (i / 7) | 0, trap = JG_TRAP.flat().includes(i), den = JG_DEN.includes(i);
    const c = div(box, "jg" + (jgWater(x, y) ? " water" : "") + (trap ? " trap" : "") + (den ? " den" : ""),
      q ? `<span class="beast p${q.p}">${gi(JG_ART[q.r])}<small>${JG_NAME[q.r]}</small><b>${q.r}</b></span>` : den ? gi("cave-entrance", "mark") : trap ? gi("wolf-trap", "mark") : "");
    pickMove(box, s, moves, i, c, myTurn, count);
  });
}
function ganhDraw(box, s, myTurn, count) {
  const moves = myTurn ? ganhMoves(s) : [];
  const lines = [0, 1, 2, 3, 4].map(k => `M${k} 0V4M0 ${k}H4`).join("") + "M0 0L4 4M4 0L0 4M2 0L0 2L2 4L4 2Z";
  box.insertAdjacentHTML("beforeend", `<svg viewBox="-.5 -.5 5 5"><path d="${lines}"/></svg>`);
  viewOrder(25).forEach(i => {
    const q = s.board[i], c = div(box, "pt", q ? `<span class="pc p${q.p}"></span>` : "");
    pickMove(box, s, moves, i, c, myTurn, count);
  });
}
function gmDraw(box, s, myTurn, count) {
  const me = G.seats.indexOf(uid) === 1 ? 1 : 0, moves = myTurn && s.dice.length ? gmMoves(s) : [];
  const chips = (p, n) => `<span class="chip p${p}"></span>`.repeat(Math.min(n, 5)) + (n > 5 ? `<b>${n}</b>` : "");
  const target = m => { const [, r, d] = m.split(":").map(Number); return r - d < 0 ? "off" : gmAbs(s.turn, r - d); };
  const source = m => { const r = +m.split(":")[1]; return r === 24 ? "bar" : gmAbs(s.turn, r); };
  const picked = sel !== null ? moves.filter(m => source(m) === sel) : [];
  const click = where => () => {
    if (!myTurn) return;
    const move = picked.find(m => target(m) === where);
    if (move) return push(move, count);
    sel = moves.some(m => source(m) === where) ? where : null; redraw();
  };
  const hint = where => (sel === where ? " sel" : "") + (picked.some(m => target(m) === where) ? " hint" : "");
  const order = me ? [...Array(24).keys()].map(i => 23 - i) : [...Array(24).keys()];
  const top = order.slice(12), bottom = order.slice(0, 12).reverse();
  const point = (i, cls) => { const x = s.pts[i]; div(box, `point ${cls}${i % 2 ? " odd" : ""}${hint(i)}`, x ? chips(x.p, x.n) : "", click(i)).dataset.i = i; };
  top.forEach(i => point(i, "up"));
  div(box, "gmid", `<div class="${"gmbar" + hint("bar")}" id="gmBar">Thanh giữa: ${chips(0, s.bar[0])}${chips(1, s.bar[1])}</div>
    <div class="dice">${(s.shown || []).map(d => "⚀⚁⚂⚃⚄⚅"[d - 1]).join(" ")}</div><small>${s.dice.length ? "Còn đi: " + s.dice.join(", ") : ""}</small>
    <div class="${"gmoff" + hint("off")}" id="gmOff">Đã ra: ${EXTRA.gammon.colors[0]} ${s.off[0]} · ${EXTRA.gammon.colors[1]} ${s.off[1]}</div>`);
  $("gmBar").onclick = click("bar"); $("gmOff").onclick = click("off");
  bottom.forEach(i => point(i, "down"));
}
const rollMove = () => `r:${1 + Math.floor(Math.random() * 6)}:${1 + Math.floor(Math.random() * 6)}`;

// ghép vào danh sách trò chơi chung
Object.assign(EXTRA, {
  shogi: { name: "Shogi", colors: ["Tiên", "Hậu"], cols: 9, init: newShogi, legal: s => sgMoves(s), play: sgPlay, draw: sgDraw,
    text: s => "Shogi. You are Gote (player 1, top). Squares are index=row*9+column. P*40 means drop a pawn, + means promote. Board (lowercase = yours):\n" + Array.from({ length: 9 }, (_, y) => s.board.slice(y * 9, y * 9 + 9).map(q => !q ? "." : (q.pro ? "+" : "") + (q.p ? q.t.toLowerCase() : q.t)).join(" ")).join("\n") },
  jungle: { name: "Cờ Thú", colors: ["Đỏ", "Xanh"], cols: 7, init: newJungle, legal: jgMoves, play: jgPlay, draw: jgDraw,
    text: s => "Jungle chess (Dou Shou Qi). You are player 1 (top, shown b1..b8). Index=row*7+column, enemy den is index 59.\n" + Array.from({ length: 9 }, (_, y) => s.board.slice(y * 7, y * 7 + 7).map(q => q ? (q.p ? "b" : "a") + q.r : "..").join(" ")).join("\n") },
  ganh: { name: "Cờ Gánh", colors: ["Đỏ", "Đen"], cols: 5, init: newGanh, legal: ganhMoves, play: ganhPlay, draw: ganhDraw,
    text: s => "Vietnamese Co Ganh. You are player 2. Index=row*5+column.\n" + Array.from({ length: 5 }, (_, y) => s.board.slice(y * 5, y * 5 + 5).map(q => q ? q.p + 1 : ".").join(" ")).join("\n") },
  gammon: { name: "Backgammon", colors: ["Trắng", "Đỏ"], cols: 12, init: newGammon, legal: gmMoves, play: gmPlay, draw: gmDraw,
    text: s => `Backgammon. You are player 1. A move m:r:d moves your checker that has r points to go (24 = bar) using die d. Dice: ${s.dice}. Points (owner:count): ` + s.pts.map((x, i) => x ? `${i}=${x.p}:${x.n}` : "").filter(Boolean).join(" ") }
});
