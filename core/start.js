// ===== KHỞI ĐỘNG (nạp sau cùng) =====
setMuted(muted);
$("btnSound").onclick = () => setMuted(!muted);
if (!FIREBASE_CONFIG.apiKey) $("setup").hidden = false;
else {
  firebase.initializeApp(FIREBASE_CONFIG); auth = firebase.auth(); db = firebase.database();
  auth.onAuthStateChanged(u => u ? start(u) : stop());
}
