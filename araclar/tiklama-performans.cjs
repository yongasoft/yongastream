// Tıklama bekçisinin yayın performans özeti senaryosu (HG 4. parça; tiklama-senaryolar.cjs listesine ekler).
//   HG-4  Ayarlar → Hata Ayıklama → "Yayın performansı": satır görünür (sunucudan boş liste gelir); yeni özet gelince sayı değişir;
//         satıra basınca yayın listesi, yayına basınca sadece dosyanın satırları görünür ("dosyada olmayanlar" Rehber'de); Kaydet önce uyarı sözünü
//         gösterir, onaydan sonra kaydetme yoluna (raporKaydet) gider. Kopya ortamda yayın olmadığı için özet ve dosya cevabı bu sayfanın
//         bağlantısına sunucudan gelmiş gibi verilir; kaydetme işlevi senaryo boyunca yerinde sayılır (dosya yazılmaz, pencere açılmaz).
const { uyu } = require("./pencere-ortak.cjs");

const bekle = async (k, ifade, ms = 4000) => { for (let t = 0; t < ms; t += 100) { if (await k.js(`!!(${ifade})`)) return true; await uyu(100); } return false; };
const PERDE = `[].slice.call(document.querySelectorAll(".onay-perde")).filter(__tk.gor)`;

async function hg4(k) {
  const l = [];
  try {
    await k.js(`(function () { bolumAc("hata"); return true; })()`);
    if (!(await bekle(k, `!document.getElementById("performansYer").hidden && document.querySelector("#performansYer .p-satir")`, 6000))) return "Hata Ayıklama'da Yayın performansı satırı görünmedi";
    const bos = await k.js(`document.getElementById("performansYer").textContent.indexOf(T("a.performans.bos")) >= 0`);
    if (!bos) l.push("boş listede \"henüz yok\" yazmıyor");
    // Sayfanın bağlantısını yakala; özet ve dosya cevabı sunucudan gelmiş gibi verilir; kaydetme yerinde sayılır
    const kur = await k.js(`(function () {
      var ws = null, gonder = WebSocket.prototype.send;
      WebSocket.prototype.send = function () { ws = this; return gonder.apply(this, arguments); };
      baglanti.gonder({ tip: "bagYakala" }); WebSocket.prototype.send = gonder;
      if (!ws || typeof ws.onmessage !== "function") return false;
      window.__hg4 = { ver: function (m) { ws.onmessage({ data: JSON.stringify(m) }); }, kaydet: null, eskiKaydet: raporKaydet, eskiGonder: baglanti.gonder };
      raporKaydet = function (m) { window.__hg4.kaydet = m.ad; };
      baglanti.gonder = function (m) {
        if (m && m.tip === "performansDosya") { setTimeout(function () { window.__hg4.ver({ tip: "performansDosya", istek: m.istek, ok: true, id: m.id, ad: "yongastream-performans-20261210-201500.txt",
          satirlar: [[T("sunucu.performans.tur"), T("sunucu.performans.tur.ikisi")], [T("sunucu.performans.kareHizi"), "ort. 59,9, en düşük 45"]], metin: "deneme" }); }, 30); return true; } // dil-tr
        return window.__hg4.eskiGonder.apply(baglanti, arguments);
      };
      window.__hg4.ver({ tip: "performans", ok: true, enCok: 20, liste: [{ id: "phg4", bas: Date.now() - 3600000, sure: 3725, tur: "ikisi" }] });
      return true; })()`);
    if (!kur) return "sayfanın bağlantısı yakalanamadı";
    if (!(await bekle(k, `document.getElementById("performansYer").textContent.indexOf(T("a.performans.bos")) < 0`))) l.push("yeni özet gelince satır güncellenmedi");
    if ((await k.tikla(`$document.querySelector("#performansYer .p-satir")`)) !== "tamam") return l.concat("Yayın performansı satırına basılamadı").join(" | ");
    if (!(await bekle(k, `${PERDE}.length && ${PERDE}.pop().querySelectorAll(".p-satir").length === 1`))) return l.concat("yayın listesi açılmadı").join(" | ");
    if ((await k.tikla(`$${PERDE}.pop().querySelector(".p-satir")`)) !== "tamam") return l.concat("listedeki yayına basılamadı").join(" | ");
    if (!(await bekle(k, `${PERDE}.length && ${PERDE}.pop().textContent.indexOf(T("sunucu.performans.kareHizi")) >= 0`))) return l.concat("dosyanın içi açılmadı").join(" | ");
    const ic = await k.js(`(function () { var p = ${PERDE}.pop(); return { satir: p.querySelectorAll(".p-satir").length, tur: p.textContent.indexOf(T("sunucu.performans.tur.ikisi")) >= 0,
      kaydet: [].some.call(p.querySelectorAll(".dugme"), function (b) { return b.textContent.indexOf(T("a.ayarMenusu.kaydet")) >= 0; }) }; })()`);
    if (!ic || ic.satir !== 2 || !ic.tur) l.push("dosyanın satırları eksik: " + JSON.stringify(ic));
    if (!ic || !ic.kaydet) return l.concat("bilgisayarda Kaydet düğmesi yok").join(" | ");
    await k.tikla(`$[].filter.call(${PERDE}.pop().querySelectorAll(".dugme"), function (b) { return b.textContent.indexOf(T("a.ayarMenusu.kaydet")) >= 0; })[0]`);
    if (!(await bekle(k, `${PERDE}.length && ${PERDE}.pop().textContent.indexOf(T("a.performans.uyari")) >= 0`))) return l.concat("Kaydet'ten önce uyarı sözü çıkmadı").join(" | ");
    if (await k.js(`!!window.__hg4.kaydet`)) l.push("uyarı onaylanmadan kaydetmeye gitti");
    await k.tikla(`$${PERDE}.pop().querySelector(".dugme.ana")`);
    if (!(await bekle(k, `window.__hg4.kaydet === "yongastream-performans-20261210-201500.txt"`))) l.push("uyarı onaylanınca kaydetme yoluna gitmedi");
    if (await k.js(`${PERDE}.length > 0`)) l.push("kaydettikten sonra pencere açık kaldı");
    k.adim("HG-4 yayın performansı: liste, dosya, uyarı, kaydet", !l.length, l.join(" | "));
    return l.length ? l.join(" | ") : true;
  } finally {
    await k.js(`(function () { if (window.__hg4) { raporKaydet = window.__hg4.eskiKaydet; baglanti.gonder = window.__hg4.eskiGonder; delete window.__hg4; }
      ${PERDE}.forEach(function (p) { if (p.kapat) p.kapat(); }); if (typeof performansIste === "function") performansIste(); return true; })()`);
  }
}

const senaryolar = [
  { ad: "HG-4 Yayın performansı: liste, dosya, uyarı sözü, kaydet", cihaz: "bilgisayar", birKez: true, calis: hg4 },
];
module.exports = { senaryolar };
