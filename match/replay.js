// ===== DỰNG LẠI THẾ CỜ =====
// dựng lại thế cờ và đồng hồ từ danh sách nước đi
function replay() {
  const moves = G.moves || [], times = G.times || [];
  const tc = isMulti(G.type) ? null : TC[tcKind(G.type)][G.tc];
  const clk = tc ? [newClock(tc), newClock(tc)] : null;
  let st, t = G.start;
  const sideNow = () => G.type === "chess" ? (st.turn() === "w" ? 0 : 1) : isXq(G.type) ? (st.turn === "r" ? 0 : 1) : EXTRA[G.type] ? st.turn : (st.turn === "B" ? 0 : 1);
  if (G.type === "chess") st = new Chess();
  else if (isXq(G.type)) st = newXq(G.deck);
  else if (G.type === "ngua") st = newNgua(G.seats.length);
  else if (G.type === "typhu") st = newTp(G.seats.length);
  else if (EXTRA[G.type]) st = EXTRA[G.type].init();
  else st = newGo(G.size, G.type === "go2" ? 2 : 1);
  moves.forEach((m, i) => {
    if (G.type === "ngua") return nguaPlay(st, m);
    if (G.type === "typhu") return tpPlay(st, m);
    const side = sideNow();
    if (clk && m !== "resume" && useTime(clk[side], tc, (times[i] || t) - t)) clk[side].main += (tc.inc || 0) * 1000;
    t = times[i] || t;
    if (G.type === "chess") st.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
    else if (isXq(G.type)) xqPlay(st, m);
    else if (EXTRA[G.type]) EXTRA[G.type].play(st, m);
    else goPlay(st, m);
  });
  const scoring = !!st.passes && st.passes >= 2;
  clocks = clk && { tc, clk, side: sideNow(), since: t, running: !G.result && !scoring };
  return st;
}
const seatNow = st => G.type === "chess" ? (st.turn() === "w" ? 0 : 1) : isXq(G.type) ? (st.turn === "r" ? 0 : 1) : isMulti(G.type) || EXTRA[G.type] ? st.turn : goSeat(st, G.seats.length);

