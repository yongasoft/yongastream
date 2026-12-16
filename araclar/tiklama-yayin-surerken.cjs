// Tıklama bekçisinin yayın sırası senaryoları (kart YD Parça E; tiklama-senaryolar.cjs listesine ekler; tek başına: -- --senaryo YD-E).
//   YD-E1   Platform bağı kopunca yayın düğmesi "Yeniden bağlanıyor" yazar ve canlı kalır; geri gelince eski yazısına döner.
//   YD-E2   Çoklu yayında kopma: kısa bildirim çıkar, zilde okunmamış kalır; sonradan verilen aynı bildirim ikinci kez eklenmez.
//   YD-E2t  Telefonda kısa bildirim çıkar.
//   YD-E4/t Sohbet bölümü açılınca ve çıkılınca sunucuya bildirilir (yayın yokken YouTube araması sadece bakan varken).
// Sunucu mesajı taklit edilir: sayfanın kendi bağlantısına elle verilir (sunucu değişmez).
const { uyu } = require("./pencere-ortak.cjs");
const SAHTE = (m) => `(function () { var asil = WebSocket.prototype.send, ws = null; WebSocket.prototype.send = function (v) { ws = this; return asil.call(this, v); };
  try { baglanti.gonder({ tip: "cokluYayinIste" }); } finally { WebSocket.prototype.send = asil; }
  ws.dispatchEvent(new MessageEvent("message", { data: ${JSON.stringify(JSON.stringify(m))} })); return true; })()`;
const AD = "YD deneme platformu", METIN = AD + " platformuna yayın gitmiyor.";
const bildirim = (no, gecmis) => ({ tip: "cokluYayinBildirim", no, gecmis, metin: METIN });

async function dugme(k) {
  const l = [];
  const yazi = (yb) => k.js(`(function () { var eski = OBS; OBS = Object.assign({}, OBS, { yayin: true, yayinBaslangic: Date.now() - 60000, yayinYenidenBaglaniyor: ${yb} });
    try { var s = tusDurumu({ gorev: { tur: "yayin" } }); return { alt: s.alt, canli: s.canli, sure: canliSureYazi() }; } finally { OBS = eski; } })()`);
  const a = await yazi(true), b = await yazi(false), bek = await k.js(`[T("a.cokluYayin.hedefDurum.yenidenBaglaniyor"), T("a.panel.durdurmakIcinBasiliTut")]`);
  if (a.alt !== bek[0] || !a.canli || a.sure === "0:00") l.push("kopukken düğme: " + JSON.stringify(a));
  if (b.alt !== bek[1] || !b.canli) l.push("geri gelince düğme: " + JSON.stringify(b));
  return l.length ? l.join(" | ") : true;
}
async function kopmaBildirimi(k) {
  const l = [], no = Date.now() + 1000;
  const sayi = () => k.js(`BILDIRIMLER.filter(function (b) { return b.metin.indexOf(${JSON.stringify(AD)}) >= 0; }).map(function (b) { return b.tur + (b.yeni ? "*" : "") + (b.sayi || 1); }).join()`);
  try {
    await k.js(SAHTE(bildirim(no, false))); await uyu(900);
    if (!(await k.js(`document.body.textContent.indexOf(${JSON.stringify(METIN)}) >= 0`))) l.push("kısa bildirim çıkmadı");
    const ilk = await sayi(); if (ilk !== "uyari*1") l.push("zilde okunmamış uyarı yok: " + ilk);
    await uyu(3200); await k.js(SAHTE(bildirim(no, true))); await uyu(700);
    const son = await sayi(); if (son !== "uyari*1") l.push("aynı bildirim ikinci kez eklendi: " + son);
  } finally { await k.js(`BILDIRIMLER = BILDIRIMLER.filter(function (b) { return b.metin.indexOf(${JSON.stringify(AD)}) < 0; }), zilGuncelle(), localStorage.removeItem("yongastream_cy_bildirim"), true`).catch(() => {}); }
  return l.length ? l.join(" | ") : true;
}
async function kopmaTelefon(k) {
  await k.js(SAHTE(bildirim(Date.now(), false))); await uyu(700);
  return (await k.js(`document.body.textContent.indexOf(${JSON.stringify(METIN)}) >= 0`)) || "telefonda kısa bildirim çıkmadı";
}
// Sunucuya "bu cihaz Sohbet'e bakıyor": bölüm açılınca true, çıkınca false (YouTube araması buna bağlı). Platform sahte mesajla bağlı görünür.
const PLATFORM = { tip: "baglantilar", sifreleme: true, liste: [{ id: "youtube", ad: "YouTube", simge: "canli", platformlar: ["youtube"], olaylar: ["sohbet"], acik: true, durum: "bagli", hata: "",
  denenmedi: true, sirAlanlari: [], sirVar: false, hazir: true, giris: { durum: "bagli", hesap: "denemekanal", hata: "" }, sayac: { alinan: {}, reddedilen: {} } }] };
async function sohbeteBakis(k) {
  const l = [];
  try {
    await k.js(SAHTE(PLATFORM)); await uyu(400);
    await k.js(`(function () { window.__ydB = []; var o = baglanti.gonder; window.__ydG = o; baglanti.gonder = function (m) { if (m && m.tip === "sohbetIste" && "acik" in m) __ydB.push(m.acik); return o.apply(this, arguments); }; return true; })()`);
    for (const b of ["sohbet", "deck", "sohbet", "sohbet", "ayar"]) { await k.js(`bolumAc("${b}", true), true`); await uyu(250); }
    const g = await k.js(`__ydB.join()`);
    if (g !== "true,false,true,false") l.push("sunucuya bildirilen: " + g);
  } finally { await k.js(`baglanti.gonder = __ydG, baglanti.gonder({ tip: "baglantiIste" }), bolumAc("deck", true), true`).catch(() => {}); }
  return l.length ? l.join(" | ") : true;
}
module.exports = { senaryolar: [
  { ad: "YD-E1 Platform bağı kopunca yayın düğmesi: Yeniden bağlanıyor, canlı kalır, süre sürer", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: dugme },
  { ad: "YD-E2 Çoklu yayında kopma: kısa bildirim ve zilde bir kayıt", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: kopmaBildirimi },
  { ad: "YD-E2t Çoklu yayında kopma: telefonda kısa bildirim", cihaz: "telefon", birKez: true, calis: kopmaTelefon },
  { ad: "YD-E4 Sohbet açılınca sunucu bunu biliyor, çıkınca bırakıyor", cihaz: "bilgisayar", birKez: true, genislikler: [1366], calis: sohbeteBakis },
  { ad: "YD-E4t Sohbet açılınca sunucu bunu biliyor, çıkınca bırakıyor: telefonda", cihaz: "telefon", birKez: true, calis: sohbeteBakis },
] };
