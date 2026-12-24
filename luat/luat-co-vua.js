// ===== LUẬT CỜ VUA (dùng thư viện chess.js) =====
function chessReplay(moves) {
  const c = new Chess();
  moves.forEach(m => c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }));
  return c;
}
// trả về [bên thắng 0=Trắng, 1=Đen, -1=hòa ; lý do] hoặc null nếu chưa kết thúc
function chessEnd(c) {
  if (c.in_checkmate()) return [c.turn() === "w" ? 1 : 0, "Chiếu hết"];
  if (c.in_stalemate()) return [-1, "Hết nước đi (pat)"];
  if (c.insufficient_material()) return [-1, "Không đủ quân chiếu hết"];
  if (c.in_threefold_repetition()) return [-1, "Lặp thế cờ 3 lần"];
  if (c.in_draw()) return [-1, "Luật 50 nước"];
  return null;
}
// bên còn lại có đủ quân để thắng khi đối thủ hết giờ không (chỉ còn Vua thì không)
const chessCanWin = (c, color) => c.board().flat().filter(p => p && p.color === color).length > 1;
