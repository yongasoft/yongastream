// yongastream · kayit.js · Kayıt (Hata Ayıklama günlüğü)
"use strict";
// =====================================================================
// 4) KAYIT (Hata Ayıklama)
// =====================================================================
var KAYIT = [], ist = { komut: 0, toplamMs: 0, hata: 0 }, kayitFiltre = "hepsi";
function kayitEkle(tur, mesaj, ek) {
  KAYIT.unshift({ t: new Date(), tur: tur, mesaj: mesaj, ek: ek || "" });
  if (KAYIT.length > 300) KAYIT.pop();
  if (tur === "hata") ist.hata++;
  if ((tur === "hata" || tur === "uyari") && typeof bildirimEkle === "function") bildirimEkle(tur, mesaj); // bilgisayarda zil (bildirimler.js)
  if (aktifBolum === "hata") hataCiz();
}
// Arayüzün kendi hataları (sayfa hatası, mesaj dinleyicisi, bölüm çizimi): Kendini dene "Arayüz" satırında gösterir (dene.js).
// H. 0.5.2: sayfa yüklenirken çıkan hata her bölümü bozuyordu ama Kendini dene "hepsi tamam" diyordu.
var ARAYUZ_HATALARI = [];
function arayuzHatasi(mesaj) { ARAYUZ_HATALARI.push(String(mesaj).slice(0, 200)); if (ARAYUZ_HATALARI.length > 50) ARAYUZ_HATALARI.shift(); }
window.addEventListener("error", function (e) { arayuzHatasi(e.message); kayitEkle("hata", "Sayfa hatası: " + e.message, (e.filename || "").split("/").pop() + ":" + e.lineno); });
window.addEventListener("unhandledrejection", function (e) { arayuzHatasi(e.reason && e.reason.message || e.reason); kayitEkle("hata", "Yakalanmamış hata: " + (e.reason && e.reason.message || e.reason)); });

function komutGonder(tur, veri, etiket) {
  ist.komut++;
  return baglanti.komut(tur, veri).then(function (s) {
    ist.toplamMs += s.ms;
    kayitEkle("bilgi", etiket || tur, s.ms + " ms");
    return s;
  }, function (h) {
    kayitEkle("hata", (etiket || tur) + " başarısız: " + h.message);
    toast(h.message);
    throw h;
  });
}
