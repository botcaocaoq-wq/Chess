// ===== TÍNH GIỜ =====
const sideColors = t => EXTRA[t] ? EXTRA[t].colors : t === "chess" ? ["Trắng", "Đen"] : isXq(t) ? ["Đỏ", "Đen"] : ["Đen", "Trắng"];
function tickClocks() {
  if (!G || !clocks) return $("clocks").textContent = "";
  const { tc, clk, side, since, running } = clocks, labels = sideColors(G.type);
  const spent = i => running && i === side ? now() - since : G.end && i === side ? G.end - since : 0;
  $("clocks").innerHTML = [0, 1].map(i => `<span class="clock ${running && i === side ? "on" : ""}">${labels[i]} ⏱ ${showClock(clk[i], tc, spent(i))}</span>`).join("");
  if (running && !useTime({ ...clk[side] }, tc, now() - since)) {
    clocks.running = false;
    const other = 1 - side;
    const draw = G.type === "chess" && !chessCanWin(replay(), other ? "b" : "w");
    update(finish(draw ? [] : winners(other), labels[side] + " hết giờ"));
  }
}
setInterval(tickClocks, 250);

