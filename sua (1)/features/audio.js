// ===== ÂM THANH (tự tạo, không cần file) =====
let actx = null, muted = false;
try { muted = localStorage.getItem("muted") === "1"; } catch { }
document.addEventListener("pointerdown", () => { actx ||= new (window.AudioContext || window.webkitAudioContext)(); actx.resume(); }, true);
function tone(freq, start, len, type = "sine", vol = .25, to) {
  const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + start;
  o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(actx.destination); o.start(t); o.stop(t + len);
}
const SOUNDS = {
  move: () => tone(420, 0, .08, "triangle", .5, 150),
  capture: () => { tone(300, 0, .1, "square", .3, 80); tone(180, .06, .14, "triangle", .5, 60); },
  check: () => { tone(880, 0, .12, "square", .15); tone(880, .16, .18, "square", .15); },
  dice: () => { for (let i = 0; i < 6; i++) tone(200 + Math.random() * 600, i * .055, .045, "square", .15); },
  notify: () => { tone(660, 0, .15); tone(990, .15, .25); },
  emoji: () => tone(500, 0, .18, "sine", .3, 1100),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .13, .25, "triangle", .3)),
  fanfare: () => [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, .5 + i * .16, i === 7 ? .9 : .18, "triangle", .35)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, i * .16, .3, "triangle", .3))
};
function play(name) { if (!muted && actx) SOUNDS[name](); }
function setMuted(m) {
  muted = m; $("btnSound").textContent = m ? "Đang tắt tiếng" : "Âm thanh";
  try { localStorage.setItem("muted", m ? "1" : "0"); } catch { }
}
