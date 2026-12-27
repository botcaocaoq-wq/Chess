// ===== LUẬT CỜ TỶ PHÚ (tiền tính theo nghìn đồng) =====
const TP_START = 2000, TP_PASS = 300, TP_JAIL_FINE = 100, TP_MAX_ROUNDS = 60;
const TP_GROUPS = ["#8d5a2b", "#8fd0f0", "#d63a8c", "#f28c1a", "#e0352f", "#f3d21b", "#2c9c4a", "#1f63c4"];
const TP_TILES = (() => {
  const L = (name, group, price) => ({ t: "land", name, group, price }), S = name => ({ t: "station", name, price: 200 }), U = (name, icon) => ({ t: "util", name, price: 150, icon });
  const X = (t, name, icon, v) => ({ t, name, icon, v });
  return [
    X("go", "Bắt Đầu", ""), L("Lê Thánh Tôn", 0, 60), X("chest", "Khí Vận", ""), L("Nam Kỳ Khởi Nghĩa", 0, 70), X("tax", "Thuế Thu Nhập", "", 150), S("Bến Xe Miền Đông"), L("Đồng Khởi", 1, 100), X("chance", "Cơ Hội", ""), L("Nguyễn Huệ", 1, 110), L("Hai Bà Trưng", 1, 120),
    X("visit", "Thăm Tù", ""), L("Bạch Đằng", 2, 140), U("Công Ty Điện Lực", ""), L("Lê Duẩn", 2, 150), L("Trần Hưng Đạo", 2, 160), S("Bến Xe Miền Tây"), L("Nguyễn Trãi", 3, 180), X("chest", "Khí Vận", ""), L("Phan Đình Phùng", 3, 190), L("Lê Lợi", 3, 200),
    X("park", "Đậu Xe Miễn Phí", ""), L("Vịnh Hạ Long", 4, 220), X("chance", "Cơ Hội", ""), L("Lăng Bác", 4, 230), L("Hồ Gươm", 4, 240), S("Ga Hà Nội"), L("Chợ Bến Thành", 5, 260), L("Phố Cổ Hội An", 5, 270), U("Công Ty Cấp Nước", ""), L("Cố Đô Huế", 5, 280),
    X("gojail", "Vào Tù", ""), L("Đà Nẵng", 6, 300), L("Nha Trang", 6, 310), X("chest", "Khí Vận", ""), L("Phú Quốc", 6, 320), S("Ga Sài Gòn"), X("chance", "Cơ Hội", ""), L("Phố Đi Bộ", 7, 350), X("tax", "Thuế Xa Xỉ", "", 100), L("Hà Nội", 7, 400)
  ];
})();
const TP_CARDS = [["Trúng số, nhận 200k", 200], ["Được thưởng Tết, nhận 100k", 100], ["Bán đồ cũ, nhận 50k", 50], ["Đóng tiền điện nước, trả 80k", -80], ["Đi đám cưới, trả 100k", -100], ["Vượt đèn đỏ, nộp phạt 60k", -60], ["Đi thẳng tới ô Bắt Đầu", "go"], ["Lùi 3 ô", "back"], ["Vào tù!", "jail"], ["Sinh nhật: mỗi người tặng bạn 50k", "gift"]];
function newTp(n) {
  return { pos: Array(n).fill(0), cash: Array(n).fill(TP_START), out: Array(n).fill(false), jail: Array(n).fill(0), owner: {}, level: {}, turn: 0, phase: "roll", doubles: 0, again: false, rounds: 0, dice: null, winner: -1, log: [] };
}
const tpLog = (s, t) => { s.log.push(t); if (s.log.length > 4) s.log.shift(); };
const tpGroup = g => TP_TILES.map((t, i) => t.group === g ? i : -1).filter(i => i >= 0);
const tpHasGroup = (s, p, g) => tpGroup(g).every(i => s.owner[i] === p);
const tpBuildCost = i => TP_TILES[i].price / 2;
function tpRent(s, i, dice) {
  const t = TP_TILES[i], p = s.owner[i], count = type => TP_TILES.filter((x, k) => x.t === type && s.owner[k] === p).length;
  if (t.t === "station") return 25 * 2 ** (count("station") - 1);
  if (t.t === "util") return dice * (count("util") === 2 ? 10 : 4);
  const base = Math.round(t.price / 10), lv = s.level[i] || 0;
  return lv ? base * [5, 15, 35, 50][lv - 1] : base * (tpHasGroup(s, p, t.group) ? 2 : 1);
}
const tpWorth = (s, p) => s.cash[p] + Object.keys(s.owner).filter(i => s.owner[i] === p).reduce((a, i) => a + TP_TILES[i].price + (s.level[i] || 0) * tpBuildCost(i), 0);
const tpBuildable = s => TP_TILES.map((t, i) => t.t === "land" && s.owner[i] === s.turn && tpHasGroup(s, s.turn, t.group) && (s.level[i] || 0) < 4 && s.cash[s.turn] >= tpBuildCost(i) ? i : -1).filter(i => i >= 0);
function tpRemove(s, p) {
  s.out[p] = true; s.cash[p] = 0;
  Object.keys(s.owner).forEach(i => { if (s.owner[i] === p) { delete s.owner[i]; delete s.level[i]; } });
}
function tpPay(s, p, amount, to) {
  s.cash[p] -= amount; if (to !== undefined) s.cash[to] += amount;
  // thiếu tiền: tự bán nhà rồi bán đất với nửa giá
  for (const i of Object.keys(s.level)) while (s.cash[p] < 0 && s.owner[i] === p && s.level[i] > 0) { s.level[i]--; s.cash[p] += tpBuildCost(i) / 2; }
  for (const i of Object.keys(s.owner)) if (s.cash[p] < 0 && s.owner[i] === p) { s.cash[p] += TP_TILES[i].price / 2; delete s.owner[i]; delete s.level[i]; }
  if (s.cash[p] < 0) { tpRemove(s, p); tpLog(s, "Người " + (p + 1) + " phá sản"); }
}
const tpJail = (s, p) => { s.pos[p] = 10; s.jail[p] = 1; s.again = false; };
function tpCheckWin(s) {
  const left = s.out.map((o, i) => o ? -1 : i).filter(i => i >= 0);
  if (left.length === 1) s.winner = left[0];
  else if (s.rounds >= TP_MAX_ROUNDS) s.winner = left.sort((a, b) => tpWorth(s, b) - tpWorth(s, a))[0];
}
function tpNext(s) {
  s.phase = "roll"; tpCheckWin(s);
  if (s.winner >= 0) return;
  if (s.again && !s.out[s.turn]) { s.again = false; return; }
  s.again = false; s.doubles = 0;
  do { s.turn = (s.turn + 1) % s.pos.length; if (s.turn === 0) s.rounds++; } while (s.out[s.turn]);
  tpCheckWin(s);
}
function tpLand(s, p, dice, card, fromCard) {
  const i = s.pos[p], t = TP_TILES[i];
  if (t.price) {
    if (s.owner[i] === undefined) { if (s.cash[p] >= t.price) s.phase = "buy"; }
    else if (s.owner[i] !== p && !s.jail[s.owner[i]]) { const r = tpRent(s, i, dice); tpLog(s, `Trả ${r}k tiền thuê ${t.name}`); tpPay(s, p, r, s.owner[i]); }
  } else if (t.t === "tax") { tpLog(s, `${t.name}: ${t.v}k`); tpPay(s, p, t.v); }
  else if (t.t === "gojail") { tpJail(s, p); tpLog(s, "Bị đưa vào tù"); }
  else if ((t.t === "chance" || t.t === "chest") && !fromCard) {
    const [text, v] = TP_CARDS[card % TP_CARDS.length]; tpLog(s, `${t.name}: ${text}`);
    if (typeof v === "number") v > 0 ? s.cash[p] += v : tpPay(s, p, -v);
    else if (v === "go") { s.pos[p] = 0; s.cash[p] += TP_PASS; }
    else if (v === "jail") tpJail(s, p);
    else if (v === "gift") s.out.forEach((o, q) => { if (!o && q !== p) tpPay(s, q, 50, p); });
    else { s.pos[p] = (i + 37) % 40; tpLand(s, p, dice, card, true); }
  }
}
// nước đi: "r:3:4:7" đổ xúc xắc (kèm số lá bài) ; "b" mua ; "s" không mua ; "h:ô" xây nhà ; "x:người" rời ván
function tpPlay(s, m) {
  if (s.winner >= 0) return;
  const [k, a, b, c] = m.split(":"), p = s.turn;
  if (k === "x") { tpRemove(s, +a); tpCheckWin(s); if (s.winner < 0 && s.turn === +a) { s.again = false; tpNext(s); } return; }
  if (k === "h" && s.phase === "roll" && tpBuildable(s).includes(+a)) { s.cash[p] -= tpBuildCost(+a); s.level[a] = (s.level[a] || 0) + 1; tpLog(s, `Xây nhà ở ${TP_TILES[a].name}`); }
  if (k === "r" && s.phase === "roll") {
    const d1 = +a, d2 = +b, dbl = d1 === d2; s.dice = [d1, d2];
    if (s.jail[p]) {
      if (!dbl && s.jail[p] < 3) { s.jail[p]++; tpLog(s, "Vẫn ở tù"); return tpNext(s); }
      if (!dbl) tpPay(s, p, TP_JAIL_FINE);
      s.jail[p] = 0; if (s.out[p]) return tpNext(s);
    } else if (dbl) {
      if (++s.doubles === 3) { tpJail(s, p); tpLog(s, "Đổ đôi 3 lần: vào tù"); return tpNext(s); }
      s.again = true;
    }
    const to = s.pos[p] + d1 + d2;
    if (to >= 40) { s.cash[p] += TP_PASS; tpLog(s, `Qua Bắt Đầu, nhận ${TP_PASS}k`); }
    s.pos[p] = to % 40; tpLand(s, p, d1 + d2, +c);
    if (s.phase !== "buy") tpNext(s);
  } else if ((k === "b" || k === "s") && s.phase === "buy") {
    const i = s.pos[p];
    if (k === "b") { s.cash[p] -= TP_TILES[i].price; s.owner[i] = p; tpLog(s, `Mua ${TP_TILES[i].name}`); }
    tpNext(s);
  }
}
