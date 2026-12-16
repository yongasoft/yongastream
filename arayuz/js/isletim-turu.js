// yongastream · isletim-turu.js · Tarayıcının çalıştığı sistem: "ios" | "android" | "bilgisayar" (kurulum adımları, "Ana ekrana ekle").
// iPad kendini Mac, masaüstü görünümündeki Android tablet de Linux diye tanıtır; ikisi de dokunmatiğinden ayrılır.
function isletimTuru() {
  var u = navigator.userAgent, dokunmatik = navigator.maxTouchPoints > 1;
  if (/iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && dokunmatik)) return "ios";
  return /Android/i.test(u) || (/Linux/.test(u) && dokunmatik) ? "android" : "bilgisayar";
}
