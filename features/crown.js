// ===== CHUỖI THẮNG VÀ VƯƠNG MIỆN =====
// thắng liên tiếp 3 ván: có vương miện ; 5 ván: tỏa sáng ; 10 ván: rực lửa. Thua hoặc hòa thì mất.
const CROWN_AT = 3;
const streakOf = id => +users[id]?.streak || 0;
function crownWrap(id, html, size) {
  const n = streakOf(id);
  if (n < CROWN_AT) return html;
  const level = n >= 10 ? " fire" : n >= 5 ? " glow" : "";
  return `<span class="crowned" title="Thắng liên tiếp ${n} ván">${html}<img class="crown${level}" style="width:${size * .85}px" src="images/crown.png" alt="vương miện"></span>`;
}
