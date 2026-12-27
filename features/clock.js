// ===== ĐỒNG HỒ THI ĐẤU =====
// cờ vua: main + inc (giây, kiểu Fischer) ; cờ vây: main + byo-yomi (n lần x giây)
const TC = {
  chess: { "1+0 Siêu chớp": { main: 60, inc: 0 }, "3+2 Chớp": { main: 180, inc: 2 }, "10+5 Nhanh": { main: 600, inc: 5 }, "15+10 Nhanh": { main: 900, inc: 10 }, "90+30 Tiêu chuẩn": { main: 5400, inc: 30 }, "Không tính giờ": null },
  go: { "10 phút + 3×30s": { main: 600, n: 3, byo: 30 }, "30 phút + 5×30s": { main: 1800, n: 5, byo: 30 }, "60 phút + 5×60s": { main: 3600, n: 5, byo: 60 }, "Không tính giờ": null }
};
const TC_DEFAULT = { chess: "10+5 Nhanh", go: "30 phút + 5×30s" };
const newClock = tc => ({ main: tc.main * 1000, n: tc.n || 0 });
// trừ "spent" mili giây vào đồng hồ, trả về false nếu hết giờ
function useTime(clock, tc, spent) {
  if (spent <= clock.main) { clock.main -= spent; return true; }
  if (!tc.byo) { clock.main = 0; return false; }
  const over = spent - clock.main; clock.main = 0;
  clock.n -= Math.floor(over / (tc.byo * 1000));
  return clock.n > 0;
}
function showClock(clock, tc, spent) {
  const c = { ...clock }, alive = useTime(c, tc, spent);
  const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  if (!alive) return "0:00";
  if (!tc.byo || c.main > 0) return mmss(c.main);
  const over = Math.max(0, spent - clock.main);
  return `${mmss(tc.byo * 1000 - over % (tc.byo * 1000))} (còn ${c.n} lần)`;
}
