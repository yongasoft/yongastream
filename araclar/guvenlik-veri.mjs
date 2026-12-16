// Güvenlik denetimi, bölüm 5-6: veri doğrulama ve sınırlar, OBS kaynak alanları.
// Yürütücü: guvenlik-denetim.mjs.
import fs from "node:fs";
import path from "node:path";
import { KOK, SUNUCU, bekle, sonuc, baslik, yerelAc } from "./guvenlik-ortak.mjs";

// ---------------------------------------------------------------- 5. Veri doğrulama ve sınırlar
async function veriDenemeleri() {
  baslik("5. Veri doğrulama ve sınırlar");
  const y = await yerelAc();
  const ayarlar = await y.bekle((m) => m.tip === "ayarlar", 1500);
  const surum = ayarlar ? ayarlar.surum : 0;
  const kaydet = async (V, temel) => {
    y.gelen.length = 0;
    y.gonder(JSON.stringify({ tip: "ayarlarKaydet", temel, V }).replace('"KIRLI":1', '"__proto__":{"x":1}'));
    const c = await y.bekle((m) => m.tip === "ayarlarKaydedildi" || (m.tip === "ayarlar" && m.cakisma), 1500, false);
    return c && c.tip === "ayarlarKaydedildi";
  };
  sonuc("__proto__ anahtarlı ayar reddedilir", !(await kaydet({ sayfalar: [], KIRLI: 1 }, surum)));
  let derin = {}; const kok = derin; for (let i = 0; i < 45; i++) { derin.a = {}; derin = derin.a; }
  sonuc("41'den derin ayar reddedilir", !(await kaydet({ sayfalar: [], gorunum: kok }, surum)));
  sonuc("501 sayfalık ayar reddedilir", !(await kaydet({ sayfalar: Array.from({ length: 501 }, () => ({})) }, surum)));
  // O3: sıklık ve boyut
  const iyi = await kaydet({ sayfalar: [], gorunum: { resim: "data:image/jpeg;base64," + "A".repeat(3 * 1024 * 1024) } }, surum);
  sonuc("Giriş yapmış bilgisayardan 3 MB'lık (resimli) ayar kaydedilir", iyi);
  y.gelen.length = 0;
  y.gonder({ tip: "ayarlarKaydet", temel: surum + 1, V: { sayfalar: [], gorunum: { x: "a".repeat(11 * 1024 * 1024) } } });
  const buyuk = await y.bekle((m) => m.tip === "ayarlarKaydedildi" || (m.tip === "ayarlar" && m.cakisma), 3000, false);
  sonuc("10 MB'tan büyük ayar kaydı sebebiyle reddedilir (bağlantı açık kalır)", !!buyuk && buyuk.tip === "ayarlar" && !!buyuk.sebep && !y.kapandi);
  // Sıklık: arka arkaya 6 kayıt → en fazla 2 yazım, son hali kaybolmaz
  await bekle(600);
  const yer = await yerelAc(); await yer.bekle((m) => m.tip === "ayarlar");
  yer.gelen.length = 0;
  for (let i = 0; i < 6; i++) yer.gonder({ tip: "ayarlarKaydet", V: { sayfalar: [], gorunum: { n: i } } });
  await bekle(1200);
  const yazim = yer.gelen.filter((m) => m.tip === "ayarlarKaydedildi").length;
  const kontrol = await yerelAc(); const son = await kontrol.bekle((m) => m.tip === "ayarlar", 1500);
  sonuc("Ayar kaydı saniyede en fazla 2; fazlası bekletilir, son hali yazılır", yazim >= 1 && yazim <= 2 && !!son && son.V && son.V.gorunum && son.V.gorunum.n === 5,
    yazim + " yazım, son n=" + (son && son.V && son.V.gorunum ? son.V.gorunum.n : "?"));
  kontrol.kapat(); yer.kapat(); y.kapat();

  // Mesaj seli: saniyede 300'den fazla mesaj bağlantıyı koparır
  const sel = await yerelAc();
  for (let i = 0; i < 700; i++) sel.gonder({ tip: "durus", durum: "dikey" });
  sonuc("Saniyede 300'den fazla mesaj bağlantıyı koparır", await sel.kapanis(1500));

  // Statik kurallar (sunucu kodundan): başlık süzgeci, işlem doğrulama
  const { basliklariSuz } = await import(pathUrl(path.join(SUNUCU, "komutlar.js")));
  const c = { ayar: { a: "Başlık:Sınıf:x.exe", b: "iyi" }, listeler: { l: [{ deger: "Pencere:Sınıf:oyun.exe" }] } };
  basliklariSuz(c);
  sonuc("Pencere başlıkları telefona giden cevaptan silinir", !c.ayar.a && c.ayar.b === "iyi" && !c.listeler.l);
  const { adimDogrula } = await import(pathUrl(path.join(SUNUCU, "islemler.js")));
  const reddedilir = (a) => { try { adimDogrula(a); return false; } catch { return true; } };
  const yolRed = ["ms-settings:display", "shell:startup", "C:\\a\"b.exe", "\\\\pay\\x.exe", "//pay/x.exe", "\\\\?\\C:\\x.exe"].filter((y) => !reddedilir({ tur: "ac", yol: y }));
  sonuc("'Aç' işlemi adres, tırnak ve ağ (UNC) yolunu reddeder (D6)", !yolRed.length && !reddedilir({ tur: "ac", yol: "C:\\Windows\\notepad.exe" }), yolRed.join(", "));
  const siteRed = ["javascript:alert(1)", "file:///C:/x.exe", "ms-settings:"].filter((u) => !reddedilir({ tur: "site", adres: u }));
  sonuc("'Site aç' sadece http/https kabul eder", !siteRed.length && !reddedilir({ tur: "site", adres: "https://ornek.com" }), siteRed.join(", "));

  // Bağlantı merkezi (X): platformdan gelen olay güvenilmeyen girdidir
  const { olayDogrula, komutAdi, parcaDosyalari, BILINEN_PARCALAR } = await import(pathUrl(path.join(SUNUCU, "baglantilar.js")));
  // Z4 X-1: paketli sürümde parça klasörüne bırakılan yabancı .js yüklenmez; bilinen listedeki her parça klasörde var
  const yabanci = ["deneme.js", "zz-yabanci.js", "kotu.js", "Buyuk.js", "x.mjs"];
  sonuc("Bağlantı parçaları: paketli sürümde sadece sabit listedekiler yüklenir", typeof parcaDosyalari === "function"
    && JSON.stringify(parcaDosyalari(yabanci, true)) === JSON.stringify(["deneme.js"])
    && JSON.stringify(parcaDosyalari(yabanci, false)) === JSON.stringify(["deneme.js", "kotu.js", "zz-yabanci.js"])
    && BILINEN_PARCALAR.every((d) => fs.existsSync(path.join(SUNUCU, "baglantilar", d)))
    && fs.readdirSync(path.join(SUNUCU, "baglantilar")).filter((d) => d.endsWith(".js")).every((d) => BILINEN_PARCALAR.includes(d)));
  const ok = (o) => olayDogrula(o).ok === true;
  const gecerli = { tur: "sohbet", platform: "kick", kullanici: "izleyici", metin: "merhaba" };
  const temiz = olayDogrula({ ...gecerli, kullanici: "a" + String.fromCharCode(0x202e, 0x200b, 7) + "b", metin: "x" + String.fromCharCode(0x2028) + "y" });
  sonuc("Olay: görünmez/yön değiştiren/denetim karakterleri temizlenir", temiz.ok && temiz.olay.kullanici === "ab" && temiz.olay.metin === "xy",JSON.stringify(temiz));
  const kotu = [["bilinmeyen alan", { ...gecerli, calistir: "rm" }], ["bilinmeyen tür", { ...gecerli, tur: "komutCalistir" }], ["parçadan komut", { ...gecerli, tur: "komut" }],
    ["aşırı uzun metin", { ...gecerli, metin: "x".repeat(501) }], ["aşırı uzun ad", { ...gecerli, kullanici: "x".repeat(65) }], ["boş ad", { ...gecerli, kullanici: String.fromCharCode(0x200b) }],
    ["bozuk platform", { ...gecerli, platform: "../x" }], ["bilinmeyen rol", { ...gecerli, roller: ["admin"] }], ["eksi bağış", { tur: "bagis", platform: "kick", kullanici: "a", tutar: -1, birim: "TRY" }],
    ["sayı olmayan tutar", { tur: "bagis", platform: "kick", kullanici: "a", tutar: "1e9", birim: "TRY" }], ["dizi", [gecerli]], ["prototipli nesne", Object.create({ tur: "sohbet" })],
    ["__proto__ alanı", JSON.parse('{"tur":"sohbet","platform":"kick","kullanici":"a","metin":"x","__proto__":{"y":1}}')]].filter(([, o]) => ok(o)).map(([a]) => a);
  sonuc("Olay: bozuk, aşırı uzun, bilinmeyen alanlı ve parçadan gelen komut reddedilir", !kotu.length && ok(gecerli), kotu.join(", "));
  sonuc("Komut sadece mesajın tamamı '!ad' ise türer (argüman yok)", komutAdi("!foto") === "foto" && komutAdi("!foto rm -rf") === "" && komutAdi("merhaba !foto") === "" && komutAdi("!" + "a".repeat(25)) === "");

  // Foto ve klip (T): ayar süzme, komut eşleme, dosya adı ve temizlik planı (saf işlevler)
  const fk = await import(pathUrl(path.join(SUNUCU, "foto-klip.js")));
  const a = fk.ayarSuz({ sohbet: "evet", kisiFoto: -5, ustKlip: 1e9, diskMb: "x", gun: 0.4, komutlar: { foto: ["../x", "rm -rf", "", "!Foto"], klip: ["foto", "Klip"] }, fazla: 1 });
  sonuc("Foto/klip ayarı: tür/aralık denetlenir, bozuk komut adı atılır, iki işlem aynı adı paylaşamaz, bilinmeyen alan atılır",
    a.sohbet === false && a.kisiFoto === 0 && a.ustKlip === 200 && a.diskMb === 2048 && a.gun === 1 && a.komutlar.foto.join() === "foto" && a.komutlar.klip.join() === "klip" && !("fazla" in a), JSON.stringify(a));
  sonuc("Foto/klip: sohbet komutu sadece ayardaki adlarla birebir eşleşir", fk.komuttanIslem(a, "foto") === "fotoAl" && fk.komuttanIslem(a, "klip") === "klipAl" && fk.komuttanIslem(a, "foto rm") === "" && fk.komuttanIslem(a, "../foto") === "" && fk.komuttanIslem(a, {}) === "");
  sonuc("Foto/klip dosya adı programca üretilir, sadece izinli biçim okunur/silinir",
    fk.siradakiAd(["foto-001.jpg", "foto-007.jpg", "klip-002.mp4", "x.jpg"], "foto", "jpg") === "foto-008.jpg" && !fk.DOSYA.test("../foto-001.jpg") && !fk.DOSYA.test("foto-001.exe") && !fk.OTURUM.test("..") && fk.OTURUM.test("2026-12-09_21-30-05"));
  const G = 86400000, MB = 1048576, s = 100 * G;
  const plan = fk.temizlikPlani([{ ad: "eski", bayt: MB, zaman: s - 8 * G }, { ad: "a", bayt: 600 * MB, zaman: s - 3 * G }, { ad: "b", bayt: 600 * MB, zaman: s - 2 * G }, { ad: "c", bayt: 600 * MB, zaman: s - G }],
    { enCokBayt: 1024 * MB, gunMs: 7 * G, simdi: s }).map((d) => d.ad).join();
  sonuc("Foto/klip temizlik: günü geçen ve toplam sınırı aşan en eski dosyalar silinir", plan === "eski,a,b", plan);
  const { yedeklenirMi } = await import(pathUrl(path.join(SUNUCU, "yedek-ortak.js")));
  sonuc("Foto/klip dosyaları yedeğe girmez (klasör), ayarı girer", !yedeklenirMi("foto-klip") && !yedeklenirMi("foto-001.jpg") && yedeklenirMi("foto-klip.json"));

  // Çoklu yayın (U): yerel alıcıya gelen her bayt ve kullanıcının girdiği adres güvenilmeyen girdidir (saf işlevler)
  const R = await import(pathUrl(path.join(SUNUCU, "rtmp.js")));
  sonuc("Çoklu yayın anahtarları yedeğe girmez (HARIC), ayarı girer", !yedeklenirMi("coklu-yayin-sirlari.json") && yedeklenirMi("coklu-yayin.json"));
  const adresKotu = ["http://x/app", "rtmp://kullanici:sifre@x/app", "rtmp://x/app?anahtar=1", "rtmp://x/app#a", "rtmp://", "rtmp:///app", "rtmps://x/​", "file:///C:/x", "javascript:alert(1)", "rtmp://x/a pp", "rtmp://x/" + "a".repeat(600)].filter((a) => R.adresCoz(a));
  const adresIyi = ["rtmps://ingest.global-contribute.live-video.net/app", "rtmp://a.rtmp.youtube.com/live2", "rtmps://x.ornek.com:443/app/alt",
    "rtmps://fa723fc1b171.global-contribute.live-video.net/", "rtmps://x.ornek.com"].every((a) => R.adresCoz(a)); // U 3. adım: bölüm adsız adres (platform böyle verir)
  const nedenler = ["http://x/app", "rtmp://k:s@x/app", "rtmp://x/app?a=1", "rtmp://x/a pp", "rtmp://"].map((a) => R.adresIncele(a).neden).join();
  sonuc("Çoklu yayın adresi: sadece rtmp:// ve rtmps://; kullanıcı adı/şifre, sorgu, boşluk, sunucusuz adres reddedilir (nedeniyle); bölüm adsız adres kabul",
    !adresKotu.length && adresIyi && nedenler === "protokol,kullanici,sorgu,bosluk,sunucu", adresKotu.join(", ") + " " + nedenler);
  // İncelemede bulunanlar: anahtar adreste düz yazı kalmasın; uzun boşlukta kırpma yavaşlamasın
  const o1 = (() => { try { return R.adrestenAnahtarCikar("rtmps://h.ornek.net/SK_gizli-1", "SK_gizli-1") === "rtmps://h.ornek.net/" && R.adrestenAnahtarCikar("rtmp://h/app/SK_gizli-1", "SK_gizli-1") === "rtmp://h/app"
    && R.adrestenAnahtarCikar("rtmp://h/app", "SK_gizli-1") === "rtmp://h/app" && R.adrestenAnahtarCikar("rtmp://h/a/b%2Fc", "b/c") === "rtmp://h/a"; } catch (h) { return false; } })();
  sonuc("Çoklu yayın (O1): adres yolunda yayın anahtarına eşit bölüm adresten çıkarılır (tek parçalı rtmps://sunucu/ANAHTAR dahil)", o1);
  const k1t = Date.now(); R.adresTemizle("rtmp://x/" + " ".repeat(200000) + "a"); const k1ms = Date.now() - k1t;
  sonuc("Çoklu yayın (K1): ortasında 200 bin boşluk olan adres kırpılırken takılmaz (50 ms altı)", k1ms < 50, `${k1ms} ms`);
  const amfRed = (b) => { try { R.amfOku(b); return false; } catch { return true; } };
  let amfDerin = Buffer.from([5]); for (let i = 0; i < 20; i++) amfDerin = Buffer.concat([Buffer.from([3, 0, 1, 0x61]), amfDerin, Buffer.from([0, 0, 9])]);
  const uzun = Buffer.alloc(5); uzun[0] = 12; uzun.writeUInt32BE(100 * 1024 * 1024, 1);
  const cok = Buffer.alloc(5); cok[0] = 10; cok.writeUInt32BE(1e6, 1);
  const proto = R.amfOku(R.amfYaz({ __proto__: null, ["__proto__"]: "x" }))[0];
  sonuc("AMF okuyucu: iç içe, dev yazı, dev dizi, bilinmeyen tür ve yarım girdi reddedilir; nesneler prototipsiz",
    amfRed(amfDerin) && amfRed(uzun) && amfRed(cok) && amfRed(Buffer.from([0x11])) && amfRed(Buffer.from([0, 1, 2])) && Object.getPrototypeOf(proto) === null);
  const okuyucuRed = (b) => { const o = new R.ParcaOkuyucu(); let h = false; o.on("hata", () => { h = true; }); o.ekle(b); return h; };
  const pb = Buffer.alloc(4); pb.writeUInt32BE(0x7fffffff);
  const akislar = []; for (let i = 3; i < 70; i++) akislar.push(Buffer.from([i < 64 ? i : 0, ...(i < 64 ? [] : [i - 64]), 0, 0, 0, 0, 0, 1, 9, 1, 0, 0, 0, 0x27]));
  sonuc("Parça okuyucu: dev parça boyu, dev komut, çok akış ve başlıksız ilk parça reddedilir",
    okuyucuRed(R.parcala({ csid: 2, tur: 1, yuk: pb })) && okuyucuRed(R.parcala({ csid: 3, tur: 20, yuk: Buffer.alloc(100000) }, 128)) && okuyucuRed(Buffer.concat(akislar)) && okuyucuRed(Buffer.from([0xc3, 1, 2])));

  // Düğme listesinin kişisel düzeni (DK 5; sunucu/dugme-duzeni.js): bir tanımdır; kimden gelirse gelsin (yedekten de) bu denetimden geçer
  const DD = await import(pathUrl(path.join(SUNUCU, "dugme-duzeni.js")));
  const { vGecerli } = await import(pathUrl(path.join(SUNUCU, "komutlar.js")));
  const vT = (d) => ({ sayfalar: [], kategoriler: [{ id: "kat1", ad: "K" }], kutuphane: [{ id: "dug1" }], dugmeDuzeni: d });
  const iyiD = { surum: 1, sira: ["sahneler", "y:a1", "k:kat1"], gizli: ["kurgu"], ad: [["ses", "Seslerim"]], yeni: [{ id: "a1", ad: "<b>Benim</b>" }],
    tasi: [["yayin:::3", "y:a1"], ["b:dug1", "sahneler"], ["sahne:abc-uuid", "k:kat1"]] };
  const kotuD = [["bilinmeyen alan", { ...iyiD, komut: 1 }], ["bilinmeyen grup", { sira: ["olmayan"] }], ["olmayan yeni kategoriye taşıma", { tasi: [["kayit", "y:yok"]] }],
    ["olmayan Kütüphane kategorisi", { gizli: ["k:yok"] }], ["bilinmeyen düğme türü", { tasi: [["calistir:x", "ses"]] }], ["olmayan kendi düğmesi", { tasi: [["b:yok", "ses"]] }],
    ["uzun ad (25)", { yeni: [{ id: "a", ad: "x".repeat(25) }] }], ["boş ad", { yeni: [{ id: "a", ad: "  " }] }],
    ["yön çeviren karakter", { yeni: [{ id: "a", ad: "a" + String.fromCharCode(0x202e) + "b" }] }], ["denetim karakteri", { ad: [["ses", "a" + String.fromCharCode(10) + "b"]] }],
    ["sayı ad", { ad: [["ses", 5]] }], ["nesne ad", { yeni: [{ id: "a", ad: { toString: 1 } }] }], ["41 yeni kategori", { yeni: Array.from({ length: 41 }, (_, i) => ({ id: "a" + i, ad: "K" + i })) }],
    ["tekrarlanan kimlik", { yeni: [{ id: "a", ad: "A" }, { id: "a", ad: "B" }] }], ["tekrarlanan sıra", { sira: ["ses", "ses"] }], ["bozuk kimlik", { yeni: [{ id: "../x", ad: "A" }] }],
    ["dizi yerine nesne", { tasi: { kayit: "ses" } }], ["Kütüphane kategorisinin adı düzende", { ad: [["k:kat1", "X"]] }], ["dizi", []], ["yazı", "x"], ["null", null],
    ["fazla eş", { tasi: [["kayit", "ses", "x"]] }], ["2001 taşıma", { tasi: Array.from({ length: 2001 }, (_, i) => ["sahne:s" + i, "ses"]) }], ["bilinmeyen sürüm", { surum: 2 }],
    ["prototipli nesne", Object.create({ sira: ["ses"] })]].filter(([, d]) => DD.dugmeDuzeniGecerli(vT(d))).map(([a]) => a);
  const protoD = ['{"sayfalar":[],"dugmeDuzeni":{"__proto__":{"sira":["ses"]}}}', '{"sayfalar":[],"dugmeDuzeni":{"yeni":[{"id":"a","ad":"A","__proto__":{"x":1}}]}}',
    '{"sayfalar":[],"dugmeDuzeni":{"constructor":{"prototype":{"x":1}}}}'].filter((j) => vGecerli(JSON.parse(j)));
  sonuc("Düğme düzeni (DK 5): bozuk, sınır dışı, bilinmeyen kimlikli, kirli adlı ve prototip kirleten kayıt reddedilir; doğru kayıt ve boş düzen geçer",
    !kotuD.length && !protoD.length && DD.dugmeDuzeniGecerli(vT(iyiD)) && vGecerli(vT(iyiD)) && vGecerli({ sayfalar: [] }) && !vGecerli(vT({ sira: ["olmayan"] })), kotuD.concat(protoD).join(", "));
  // Arayüzdeki listeler sunucudakiyle aynı (biri değişip öbürü unutulursa ya düzen reddedilir ya da bilinmeyen kimlik geçer)
  const kutK = fs.readFileSync(path.join(KOK, "arayuz", "js", "kutuphane.js"), "utf8"), veriK = fs.readFileSync(path.join(KOK, "arayuz", "js", "veri.js"), "utf8");
  const kutGrup = (/var KUT_GRUPLAR = \[([^\]]*)\]/.exec(kutK) || [, ""])[1].match(/"[A-Za-z]+"/g) || [];
  const pushGrup = [...kutK.matchAll(/g\.push\(\{ id: "([A-Za-z]+)"/g)].map((x) => '"' + x[1] + '"');
  const gorevK = (/var GOREVLER = \{([\s\S]*?)\n\};/.exec(veriK) || [, ""])[1];
  const gorevler = [...gorevK.matchAll(/^\s+([A-Za-z]+):\s*\{/gm)].map((x) => x[1]).sort().join(",");
  sonuc("Düğme düzeni: grup kimlikleri (kutuphane.js) ve görev türleri (veri.js GOREVLER) sunucudakiyle aynı",
    kutGrup.map((x) => x.slice(1, -1)).join(",") === DD.VARSAYILAN_GRUPLAR.join(",") && pushGrup.sort().join(",") === kutGrup.slice().sort().join(",") && gorevler === DD.GOREV_TURLERI.slice().sort().join(","),
    `kutuphane ${kutGrup.length}/${pushGrup.length}, görev ${gorevler.split(",").length}/${DD.GOREV_TURLERI.length}`);
  sonuc("Düğme düzeni: kategori adı HTML olarak basılmaz (kutuphane.js'te innerHTML'e değer yazılmaz)", !/innerHTML\s*=(?!\s*""\s*;)/.test(kutK));
}
function pathUrl(p) { return "file:///" + p.replace(/\\/g, "/"); }

// ---------------------------------------------------------------- 6. O1: OBS kaynak alanları
async function obsDenemeleri() {
  baslik("6. OBS kaynak ekleme / ayar (O1)");
  const { uzakAlanDenetle } = await import(pathUrl(path.join(SUNUCU, "obs-ortak.js")));
  if (typeof uzakAlanDenetle !== "function") return sonuc("Uzak istek alan denetimi var", false, "obs-ortak.js uzakAlanDenetle yok");
  sonuc("Uzaktan tarayıcı kaynağı adresi reddedilir", !!uzakAlanDenetle("browser_source", { url: "https://kotu.ornek.com" }));
  sonuc("Uzaktan webpage_control_level reddedilir", !!uzakAlanDenetle("browser_source", { webpage_control_level: 5 }));
  sonuc("Uzaktan bilinmeyen alan reddedilir", !!uzakAlanDenetle("color_source_v3", { bilinmeyen: 1 }));
  sonuc("Uzaktan izinli alan (renk) geçer", !uzakAlanDenetle("color_source_v3", { color: 4278190335 }));
  sonuc("Uzaktan bilinmeyen tür reddedilir", !!uzakAlanDenetle("bilinmeyen_tur", {}));
  { // Z9 C-2 (14.12): ret sebebi dil anahtarlı; İngilizce telefonda İngilizce
    const { hataYazisi } = await import(pathUrl(path.join(SUNUCU, "dil.js"))), r = uzakAlanDenetle("browser_source", { url: "x" });
    const en = r && hataYazisi({ dil: "en" }, r);
    sonuc("Uzaktan ret sebebi cihazın dilinde (dil anahtarı)", !!(r && r.dilAnahtar) && /computer/.test(en || ""), en);
  }
  const k = fs.readFileSync(path.join(SUNUCU, "komutlar.js"), "utf8"), ok = fs.readFileSync(path.join(SUNUCU, "obs-komut.js"), "utf8");
  sonuc("OBS komutuna isteğin uzaktan geldiği bildirilir", /obs\.komut\(tur, veri, !ws\.yerel[,)]/.test(k) && /this\.komutCalistir\(tur, veri, uzak[,)]/.test(ok) && (ok.match(/uzak && uzakAlanDenetle\(/g) || []).length >= 2);
}

export { veriDenemeleri, pathUrl, obsDenemeleri };
