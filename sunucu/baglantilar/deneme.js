// Deneme kaynağı (iş kartı X, 2. adım): sadece kopya ortamda (YONGA_KURU=1) görünür; dışarıya bağlanmaz, sahte olay üretir.
// Duman testi ve güvenlik denetimi bağlantı merkezini bununla dener: her olay türünden bir tane, bozuk/aşırı uzun olaylar ve
// bir anda gelen yığın (hız sınırı). Çekirdeğe dokunmadan eklenen bir parçanın örneğidir (sunucu/baglantilar.js başı).
// Gizli alanı ("jeton") sadece sır saklamanın denenmesi içindir; değeri hiçbir yere gönderilmez.
const UZUN = "x".repeat(600);
// Görünmez karakterler (kaynakta yazıyla durmasın diye kodla): yön değiştirme, sıfır genişlik, zil
const YON = String.fromCharCode(0x202e), SIFIR = String.fromCharCode(0x200b), ZIL = String.fromCharCode(7);

export const parca = {
  id: "deneme",
  adAnahtar: "a.baglantilar.denemeKaynagi",
  simge: "bocek",
  platformlar: ["deneme"],
  olaylar: ["sohbet", "komut", "takip", "abone", "hediyeAbone", "bagis"],
  izleyici: true,
  sirlar: ["jeton"],
  sirGerekli: false,
  dis: false,
  sadeceKuru: true,
  baslat(ctx) {
    const zamanlayicilar = [];
    const sonra = (ms, is) => zamanlayicilar.push(setTimeout(() => { if (!ctx.durduruldu()) is(); }, ms));
    sonra(50, () => {
      ctx.durum("bagli");
      ctx.izleyici(7); // izleyici sayısı (PB 3. parça): sabit; toplamı denemek için
      const p = "deneme";
      // Geçerli olaylar: her türden bir tane (komut, "!foto" sohbetinden türer)
      ctx.olay({ tur: "sohbet", platform: p, kullanici: "Deneme" + YON + "izleyici", metin: "merhaba", roller: ["abone"] });
      ctx.olay({ tur: "sohbet", platform: p, kullanici: "deneme_mod", metin: "!foto", roller: ["moderator"] }); // dil-tr
      ctx.olay({ tur: "takip", platform: p, kullanici: "yeni_takipci" });
      ctx.olay({ tur: "abone", platform: p, kullanici: "abone1", adet: 3 });
      ctx.olay({ tur: "hediyeAbone", platform: p, kullanici: "comert", adet: 5 });
      ctx.olay({ tur: "bagis", platform: p, kullanici: "bagisci", tutar: 12.5, birim: "TRY", metin: "kolay gelsin", kimlik: "d-1" });
      // Reddedilmesi gerekenler
      ctx.olay({ tur: "bagis", platform: p, kullanici: "bagisci", tutar: 12.5, birim: "TRY", kimlik: "d-1" }); // tekrar
      ctx.olay({ tur: "komut", platform: p, kullanici: "sahte", metin: "!foto" }); // komut parçadan gelemez // dil-tr
      ctx.olay({ tur: "sohbet", platform: p, kullanici: "uzun", metin: UZUN }); // aşırı uzun
      ctx.olay({ tur: "sohbet", platform: p, kullanici: SIFIR + ZIL, metin: "x" }); // görünmez ad
      ctx.olay({ tur: "sohbet", platform: p, kullanici: "a", metin: "x", calistir: "rm" }); // bilinmeyen alan
      ctx.olay({ tur: "bagis", platform: p, kullanici: "a", tutar: -1, birim: "TRY" }); // bozuk tutar
      // Yığın: bir anda 300 mesaj; hız sınırı fazlasını atar
      for (let i = 0; i < 300; i++) ctx.olay({ tur: "sohbet", platform: p, kullanici: "sel", metin: "sel " + i });
    });
    return { durdur() { for (const z of zamanlayicilar) clearTimeout(z); } };
  },
};
