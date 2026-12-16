// yongastream · dokunmatik-yuzey.js · Dokunmatik yüzey: parmak hareketini göreli fare hareketine ve tıklamaya çevirip sunucuya yollar. Çağıran: tekerlek-kaydirici.js (kontrolOlaylari), dokunmatik-panel.js.
"use strict";
// =====================================================================
// DOKUNMATİK YÜZEY (MAKRO-PLAN 3.2d)
//   Tek parmak: imleç göreli kayar · dokunma: sol tık (çift dokunmayı ayırmak için DOKUNMA_TIK_MS beklenir) · iki parmak dokunma:
//   sağ tık · iki parmak dikey: akıcı tekerlek · çift dokunup ikincide basılı tut ya da sürükle: sol tuş basılı sürükleme.
//   Hareket requestAnimationFrame ile birleşir, karede tek mesaj gider; eylemden önce bekleyen hareket gönderilir (sıra korunur).
//   Telefon sadece küçük göreli değer (dx, dy, k) ve sabit eylem adı (sol, sag, bas, birak) yollar; hız/ivme/sınırlar sunucuda
//   (sunucu/dokunmatik.js). Sayfa gizlenince ya da dokunma iptal olunca basılı tuş için "birak" gider; sunucu da ayrıca bırakır.
//   Alanın içindeki hiçbir hareket gezinmeyi tetiklemez: .tus.kontrol (touch-action: none, sayfa kaydırma bu alanı atlar) ve
//   olaylar yukarı iletilmez.
// =====================================================================
var DOKUNMA_TIK_MS = 220, DOKUNMA_ESIK = 8, DOKUNMA_TUT_MS = 180, DOKUNMA_KISA_MS = 250, DOKUNMA_HAM_EN_COK = 150;
var dokunmatikAktif = null; // son kullanılan yüzeyin sıfırlama işlevi (sayfa gizlenince / sunucu bırakınca)
baglanti.on("dokunmatikSonuc", function (m) {
  if (m.birakildi && dokunmatikAktif) dokunmatikAktif(true);
  if (!m.ok && m.hata) { kayitEkle("hata", "Dokunmatik yüzey: " + m.hata); toast(m.hata); }
});
document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden" && dokunmatikAktif) dokunmatikAktif(false); });
window.addEventListener("pagehide", function () { if (dokunmatikAktif) dokunmatikAktif(false); });

function dokunmatikOlaylari(tus, d, yuzey) {
  var id = d.gorev.hedef;
  var parmak = {}, sayi = 0, ana = null, mod = null, bas = 0, hareketli = false, enCokParmak = 0;
  var bekX = 0, bekY = 0, bekK = 0, kare = null;
  var tikZ = null, ikinci = false, tutZ = null, surukle = false;
  function tanimsiz() { return kontrolOzetYuklendi && !KONTROL_OZET[id]; }
  function yolla(m) { if (typeof baglanti.gonder !== "function" || !baglanti.gonder(m)) kontrolUyar(T("a.ayarlar.bilgisayardakiSunucuyaBagliDegil")); }
  function sinir(n) { return Math.max(-DOKUNMA_HAM_EN_COK, Math.min(DOKUNMA_HAM_EN_COK, n)); }
  // Karede bir: biriken hareketin tam kısmı gider, küsurat kalır
  function kareGonder() {
    if (kare) cancelAnimationFrame(kare);
    kare = null;
    var dx = Math.trunc(bekX), dy = Math.trunc(bekY), k = Math.trunc(bekK);
    bekX -= dx; bekY -= dy; bekK -= k;
    if (!dx && !dy && !k) return;
    if (tanimsiz()) { kontrolUyar(T("a.makro.buDokunmatikYuzeyinTanimi")); return; }
    var m = { tip: "dokunmatik", id: id };
    if (dx || dy) { m.dx = sinir(dx); m.dy = sinir(dy); }
    if (k) m.k = sinir(k);
    yolla(m);
  }
  function bekle() { if (!kare) kare = requestAnimationFrame(kareGonder); }
  function eylem(e) {
    kareGonder(); // önce bekleyen hareket (sıra korunur)
    if (tanimsiz() && e !== "birak") { kontrolUyar(T("a.makro.buDokunmatikYuzeyinTanimi")); return; }
    yolla({ tip: "dokunmatik", id: id, e: e });
  }
  function suruklemeBasla() {
    clearTimeout(tutZ); tutZ = null;
    if (surukle || !ikinci || mod !== "tek") return;
    ikinci = false; surukle = true; tus.classList.add("surukle"); titret(20);
    eylem("bas");
  }
  // sunucuBirakti: sunucu zaten bıraktı (süre sınırı, "Hepsini durdur", başka cihaz); yoksa "birak" gönderilir
  function sifirla(sunucuBirakti) {
    clearTimeout(tikZ); tikZ = null; clearTimeout(tutZ); tutZ = null;
    if (surukle && !sunucuBirakti) eylem("birak");
    surukle = false; ikinci = false; tus.classList.remove("surukle");
    if (dokunmatikAktif === sifirla && !sayi) dokunmatikAktif = null;
  }
  function bitti(iptal) {
    var sure = Date.now() - bas;
    clearTimeout(tutZ); tutZ = null;
    if (surukle) { surukle = false; tus.classList.remove("surukle"); eylem("birak"); }
    else if (!iptal && mod === "iki") { if (!hareketli && sure < DOKUNMA_KISA_MS + 100 && enCokParmak === 2) { eylem("sag"); titret(10); } }
    else if (!iptal && !hareketli && sure < DOKUNMA_KISA_MS) {
      // İkinci kısa dokunuş: çift tık (bekleyen ilk tık + bu). İlk dokunuş: çift dokunma ihtimali için kısa bekleme.
      if (ikinci) { eylem("sol"); eylem("sol"); }
      else tikZ = setTimeout(function () { tikZ = null; eylem("sol"); }, DOKUNMA_TIK_MS);
      titret(10);
    } else if (ikinci) eylem("sol"); // ikinci dokunuş sürüklemeye dönmeden bitti: bekleyen ilk tık kaybolmasın
    kareGonder();
    mod = null; ikinci = false; ana = null;
    tus.classList.remove("donuyor"); tutmaBitti();
  }
  tus.addEventListener("pointerdown", function (e) {
    if (e.button && e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    try { tus.setPointerCapture(e.pointerId); } catch (x) {}
    parmak[e.pointerId] = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY };
    sayi++; dokunmatikAktif = sifirla;
    basiliTutuluyor = true; tus.classList.add("donuyor");
    if (sayi === 1) {
      ana = e.pointerId; mod = "tek"; bas = Date.now(); hareketli = false; enCokParmak = 1;
      // Önceki dokunuşun tıkı bekliyorsa bu ikinci dokunuş: basılı tutulur ya da sürüklenirse sürükleme, kısa ise çift tık
      ikinci = !!tikZ; clearTimeout(tikZ); tikZ = null;
      if (ikinci) tutZ = setTimeout(suruklemeBasla, DOKUNMA_TUT_MS);
    } else {
      enCokParmak = Math.max(enCokParmak, sayi);
      if (surukle) return; // sürüklerken eklenen parmak yok sayılır
      if (sayi === 2 && mod === "tek") {
        clearTimeout(tutZ); tutZ = null;
        if (ikinci) { ikinci = false; eylem("sol"); } // bekleyen ilk tık
        mod = "iki"; kareGonder();
      }
    }
  });
  tus.addEventListener("pointermove", function (e) {
    var p = parmak[e.pointerId]; if (!p) return;
    e.preventDefault(); e.stopPropagation();
    var fx = e.clientX - p.x, fy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (!hareketli && Math.hypot(p.x - p.x0, p.y - p.y0) > DOKUNMA_ESIK) {
      hareketli = true;
      if (ikinci && mod === "tek") suruklemeBasla(); // çift dokunup hemen sürükleyince beklemeden başlar
    }
    if (mod === "tek" && e.pointerId === ana) { bekX += fx; bekY += fy; bekle(); }
    // İki parmak: ikisinin ortalama dikey hareketi; parmaklar yukarı = aşağı kaydır (telefondaki gibi)
    else if (mod === "iki") { bekK -= fy / Math.max(2, sayi); bekle(); }
  });
  function kalkti(e, iptal) {
    if (!parmak[e.pointerId]) return;
    e.stopPropagation();
    delete parmak[e.pointerId]; sayi = Math.max(0, sayi - 1);
    if (e.pointerId === ana && mod === "tek" && sayi && !surukle) { ana = null; mod = "iki"; } // ana parmak kalktı, diğeri kaldı: imleç oynamasın
    if (!sayi) bitti(iptal);
  }
  tus.addEventListener("pointerup", function (e) { kalkti(e, false); });
  tus.addEventListener("pointercancel", function (e) { kalkti(e, true); });
  tus.addEventListener("lostpointercapture", function (e) { kalkti(e, true); }); // yakalama kaybolursa parmak kalkmış sayılır (pointerup'tan sonra boşa düşer)
  tus.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  // Yüzeydeki dokunma olayları da panelin sayfa kaydırmasına ve alt çubuğa ulaşmasın
  ["touchstart", "touchmove", "touchend"].forEach(function (o) {
    tus.addEventListener(o, function (e) { e.stopPropagation(); if (o === "touchmove" && e.cancelable) e.preventDefault(); }, { passive: false });
  });
}
// Sayfa açılırken son kalınan bölüm Makro ise menüde o seçili görünsün
menuSecimiGuncelle();
