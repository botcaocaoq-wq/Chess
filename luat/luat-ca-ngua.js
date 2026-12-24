// ===== LUẬT CỜ CÁ NGỰA =====
// Vòng đường đi 52 ô. Mỗi ngựa: -1 = trong chuồng; 0..51 = đã đi được p ô (51 = cửa chuồng);
// 100+k = đang ở bậc k (1..6) trên thang về đích.
const NGUA_LEN = 52, NGUA_GATE = 51;
const nguaStart = color => (color * 13 + 1) % NGUA_LEN;
const nguaCell = (color, p) => (nguaStart(color) + p) % NGUA_LEN;
function newNgua(players) {
  // 2 người ngồi đối diện nhau, 3-4 người ngồi lần lượt
  const colors = players === 2 ? [0, 2] : [0, 1, 2, 3].slice(0, players);
  return { colors, horses: colors.map(() => [-1, -1, -1, -1]), turn: 0, die: 0, out: colors.map(() => false), winner: -1, note: "" };
}
function nguaAt(s, cell) {
  for (let p = 0; p < s.colors.length; p++)
    for (let h = 0; h < 4; h++) {
      const v = s.horses[p][h];
      if (v >= 0 && v < 100 && nguaCell(s.colors[p], v) === cell) return [p, h];
    }
  return null;
}
// vị trí mới nếu ngựa h đi được với xúc xắc d, ngược lại null
function nguaTarget(s, p, h, d) {
  const v = s.horses[p][h], color = s.colors[p];
  const ladderFree = (from, to) => s.horses[p].every((x, i) => i === h || !(x > 100 + from && x <= 100 + to));
  if (v === -1) {
    if (d !== 1 && d !== 6) return null;
    const o = nguaAt(s, nguaStart(color));
    return o && o[0] === p ? null : 0;
  }
  if (v >= 100) return d > v - 100 && ladderFree(v - 100, d) ? 100 + d : null;
  if (v === NGUA_GATE) return ladderFree(0, d) ? 100 + d : null;
  if (v + d > NGUA_GATE) return null;
  for (let k = 1; k <= d; k++) {
    const o = nguaAt(s, nguaCell(color, v + k));
    if (o && (k < d || o[0] === p)) return null; // không nhảy qua ngựa khác
  }
  return v + d;
}
const nguaMoves = (s, d = s.die) => [0, 1, 2, 3].filter(h => nguaTarget(s, s.turn, h, d) !== null);
function nguaNext(s) {
  s.die = 0;
  for (let k = 0; k < s.colors.length; k++) { s.turn = (s.turn + 1) % s.colors.length; if (!s.out[s.turn]) return; }
}
// nước đi: "r5" = đổ được 5 ; "m2" = đi ngựa số 2 ; "x1" = người thứ 1 rời ván
function nguaPlay(s, m) {
  const n = +m.slice(1);
  if (s.winner >= 0) return;
  if (m[0] === "r") {
    s.die = n; s.note = `Đổ được ${n}`;
    if (!nguaMoves(s).length) { s.note += ", không đi được"; if (n === 6) s.die = 0; else nguaNext(s); }
  } else if (m[0] === "m") {
    const d = s.die, to = nguaTarget(s, s.turn, n, d);
    if (!d || to === null) return;
    if (to < 100) {
      const o = nguaAt(s, nguaCell(s.colors[s.turn], to));
      if (o && o[0] !== s.turn) { s.horses[o[0]][o[1]] = -1; s.note = "Đá ngựa!"; }
    }
    s.horses[s.turn][n] = to;
    if (s.horses[s.turn].slice().sort().join() === "103,104,105,106") s.winner = s.turn;
    else if (d === 6) s.die = 0; else nguaNext(s);
  } else if (m[0] === "x") {
    s.out[n] = true; s.horses[n] = [-1, -1, -1, -1];
    const left = s.out.map((o, i) => o ? -1 : i).filter(i => i >= 0);
    if (left.length === 1) s.winner = left[0]; else if (s.turn === n) nguaNext(s);
  }
}
