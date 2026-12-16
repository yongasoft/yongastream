// Sıfırlama denetiminin pencere tarafı (guvenlik-sifirlama.mjs çalıştırır; düzenek pencere-ortak.cjs). Kullanıcının göreceği akış:
// bilgisayar penceresi + Sohbet'in ayrı penceresi + eşleşmiş telefon → sıfırlama → program iki kez açılır (ilkinde pencere hiç açılmadan
// kapanmış gibi) → bilgisayar ilk kurulum hâlinde mi → açık kalan telefon kod kutusundan yeniden eşleşir → eski düzen geri geliyor mu.
// Yeniden açma ana süreçten istenir: SIFIR_YOL klasörüne istek-<ad> yazılır, tamam-<ad> beklenir. Sonuç SIFIR_CIKTI'ya.
const fs = require("fs"), path = require("path");
const { app, uyu, HAZIR, uygulamaKur, pencereAc, cihazAc } = require("./pencere-ortak.cjs");
const YOL = process.env.SIFIR_YOL, ESKI = "ESKI DUZEN", TASINAN = "TASINAN DUZEN";
const sonuc = {};
async function yenidenAc(ad) {
  fs.writeFileSync(path.join(YOL, "istek-" + ad), "");
  for (let i = 0; i < 600; i++) { if (fs.existsSync(path.join(YOL, "tamam-" + ad))) return; await uyu(200); }
  throw new Error("sunucu yeniden açılmadı: " + ad);
}
const sayfaEkle = (ad) => `(function () { V.sayfalar.push({ id: "s" + Date.now(), ad: ${JSON.stringify(ad)}, dugmeler: [] }); kaydet(); return true; })()`;
const VAR = (ad) => `V.sayfalar.some(function (s) { return s.ad === ${JSON.stringify(ad)}; })`;
const BAK = `({ eski: ${VAR(ESKI)}, cihaz: V.cihazlar.map(function (c) { return c.id; }), tema: localStorage.getItem("yongastream_tema"), depoda: (localStorage.getItem("yongastream_v1") || "").indexOf(${JSON.stringify(ESKI)}) >= 0,
  baska: localStorage.getItem("yongastream_deneme_kalinti"), surum: sunucuSurum, bekleyen: bekleyenAyar, karsilama: !document.getElementById("karsilama").classList.contains("gizli") })`;
async function sohbetAc() {
  const s = pencereAc();
  await s.loadURL(process.env.KOPYA_PC.replace("/#", "/?pencere=sohbet#"));
  await s.bekle(HAZIR);
  return s;
}
async function calis() {
  let pc = pencereAc(), sohbet = null;
  const tel = pencereAc({ partition: "telefon" });
  tel.webContents.session.setCertificateVerifyProc((i, c) => c(0));
  if (!(await cihazAc(pc, "bilgisayar", 1366, 800))) throw new Error("bilgisayar penceresi açılmadı");
  await pc.bekle("sunucuAyarHazir && sunucuSurum > 0");
  if (!(await cihazAc(tel, "telefon", 390, 844))) throw new Error("telefon açılmadı");
  // Eski düzen: sayfa, cihaz kaydı (telefon kendini tanıtır), bu pencereye özel kayıtlar
  await pc.bekle(`V.cihazlar.some(function (c) { return c.id === "cTelefon"; })`);
  await uyu(1000); // telefonun kendi kaydı bitsin (sürüm çakışmasın)
  await pc.js(`localStorage.setItem("yongastream_tema", "acik"); localStorage.setItem("yongastream_deneme_kalinti", "1"); ${sayfaEkle(ESKI)}`);
  await tel.js(`localStorage.setItem("yongastream_tema", "acik"); true`);
  if (!(await tel.bekle(VAR(ESKI)))) throw new Error("eski düzen telefona gitmedi");
  sohbet = await sohbetAc();
  await uyu(1000);
  sonuc.once = { pc: await pc.js(BAK), tel: await tel.js(BAK) };
  pc.destroy(); sohbet.destroy(); // program kapanıyor; telefonun ekranı açık kalır
  await yenidenAc("sifirla");
  await yenidenAc("bos"); // sıfırlanan açılışta pencere açılmadı (yarıda kaldı): temizlik bu açılışta yapılmalı
  // Bilgisayar: ana pencere ve Sohbet penceresi birlikte açılır
  pc = pencereAc();
  [sohbet] = await Promise.all([sohbetAc(), cihazAc(pc, "bilgisayar", 1366, 800)]);
  await uyu(2500);
  await pc.bekle(HAZIR + " && sunucuAyarHazir"); await sohbet.bekle(HAZIR + " && sunucuAyarHazir");
  sonuc.pc = await pc.js(BAK); sonuc.sohbet = await sohbet.js(BAK);
  // Telefon: kendi içinde kod kutusu; bu arada eski düzende değişiklik yapılmış, sürüm numarası da rastlantıyla aynı
  sonuc.kutu = await tel.bekle(`!!document.querySelector(".eslesme-perde input")`, 20000);
  sonuc.telYol = await tel.js("location.pathname");
  await tel.js(`bekleyenAyar = true, true`);
  const telSurum = await tel.js("sunucuSurum");
  for (let i = 0; i < 40 && (await pc.js("sunucuSurum")) < telSurum; i++) { await pc.js("kaydet(), true"); await uyu(700); }
  sonuc.surumEsit = (await pc.js("sunucuSurum")) === telSurum;
  if (sonuc.kutu) {
    await pc.js(`baglanti.on("eslestirmeAdresi", function (m) { window.__kod = (/eslestir=([A-Z0-9]+)/.exec(m.adres || "") || [])[1]; });
      baglanti.on("eslesmeOnay", function (m) { window.__onay = (window.__onay || 0) + 1; baglanti.gonder({ tip: "eslesmeKarar", no: m.no, izin: true, rol: "sahip" }); }); baglanti.gonder({ tip: "eslestirmeAdresi" }); true`);
    await pc.bekle("!!window.__kod");
    const kod = await pc.js("window.__kod");
    await tel.js(`(function () { var p = document.querySelector(".eslesme-perde"), g = p.querySelector("input"); g.value = ${JSON.stringify(kod)}; [].slice.call(p.querySelectorAll("button")).pop().click(); return true; })()`);
    sonuc.eslesti = await tel.bekle(HAZIR + " && !baglanti.kimlik.yerel", 20000);
    await uyu(3000);
    await tel.bekle(HAZIR + " && sunucuAyarHazir");
    sonuc.onay = await pc.js("window.__onay || 0");
    sonuc.tel = await tel.js(BAK); sonuc.telYolSon = await tel.js("location.pathname");
    sonuc.pcSon = await pc.js(BAK);
  }
  // Gerçek ilk kurulum: sunucuda ayar yokken bilgisayarın tarayıcısındaki düzen sunucuya taşınır (sıfırlama yok)
  await pc.js(sayfaEkle(TASINAN)); await uyu(1200);
  pc.destroy(); sohbet.destroy(); tel.destroy();
  await yenidenAc("ayarsiz");
  pc = pencereAc();
  await cihazAc(pc, "bilgisayar", 1366, 800);
  await pc.bekle("sunucuAyarHazir && sunucuSurum > 0");
  sonuc.tasindi = await pc.js(VAR(TASINAN)); sonuc.tasimaSurum = await pc.js("sunucuSurum");
}
uygulamaKur().then(calis).catch((h) => { sonuc.hata = String(h && h.stack || h); }).then(() => {
  fs.writeFileSync(process.env.SIFIR_CIKTI, JSON.stringify(sonuc)); app.exit(0);
});
