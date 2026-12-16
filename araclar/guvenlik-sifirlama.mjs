// "Verileri sıfırla"nın bütünü (kart YD B1–B3): kopya sunucu, bilgisayar penceresi, Sohbet penceresi ve telefonla uçtan uca.
// Tek başına: node araclar/guvenlik-sifirlama.mjs · güvenlik denetimi de çağırır. Düzenek kopya-ortam.mjs; pencereler sifirlama-pencere.cjs.
// Sıfırlama isteği kopya sunucuda hazırlanamaz (kendini yeniden başlatamaz; istek yolu saldırı 46 ve 56'da): işaret dosyası
// programın kendi işleviyle konur (sifirlamaHazirla), uygulanması gerçek açılış yoluyla olur.
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { kopyaOrtamAc, KOK, HTTPS_PORT } from "./kopya-ortam.mjs";
import { sifirlamaHazirla } from "../sunucu/yedek-ortak.js";

const WebSocket = createRequire(path.join(KOK, "sunucu", "sunucu.js"))("ws");
const uyu = (ms) => new Promise((c) => setTimeout(c, ms));
// Telefonun gördüğü CA ve sunucu sertifikası (parmak izleri)
const izler = (veri) => Object.fromEntries(["ca.crt", "sunucu.crt"].map((ad) => { try { return [ad, new crypto.X509Certificate(fs.readFileSync(path.join(veri, ad))).fingerprint256]; } catch { return [ad, ""]; } }));
// Verilen anahtarla girmeyi dener; sunucunun ilk cevabının türü
const giris = (ip, anahtar) => new Promise((coz) => {
  const w = new WebSocket(`wss://${ip}:${HTTPS_PORT}/ws`, { rejectUnauthorized: false, origin: `https://${ip}:${HTTPS_PORT}` });
  const z = setTimeout(() => { w.terminate(); coz("cevap yok"); }, 5000);
  w.on("open", () => w.send(JSON.stringify({ tip: "merhaba", anahtar })));
  w.on("message", (d) => { clearTimeout(z); w.terminate(); coz(JSON.parse(d).tip); });
  w.on("error", (h) => { clearTimeout(z); coz("hata: " + h.message); });
});

export async function sifirlamaDenemeleri({ sonuc, baslik }) {
  baslik("Verileri sıfırla, uçtan uca (kart YD B1–B3)");
  const o = await kopyaOrtamAc({ onek: "yonga-sifirla-", cihazAdi: "Eski Telefon", obs: false });
  try {
    if (o.hata) return sonuc("Kopya sunucu açıldı", false, o.hata);
    if (!o.IP) return sonuc("Ev ağı adresi var (telefon taklidi için gerekli)", false);
    const once = izler(o.VERI), eskiAnahtar = await giris(o.IP, o.TELEFON);
    const yol = path.join(o.GECICI, "istekler"), cikti = path.join(o.GECICI, "sifirlama.json");
    fs.mkdirSync(yol);
    const arada = { sifirla: () => sifirlamaHazirla(o.VERI), bos: null, ayarsiz: () => { for (const ad of ["ayarlar.json", "ayarlar.eski.json"]) fs.rmSync(path.join(o.VERI, ad), { force: true }); } };
    const ortam = { ...process.env }; delete ortam.ELECTRON_RUN_AS_NODE;
    const { default: electron } = await import("electron");
    const e = spawn(electron, [path.join(KOK, "araclar", "sifirlama-pencere.cjs")], { windowsHide: true, stdio: "ignore", env: { ...ortam, ...o.pencereOrtami, SIFIR_YOL: yol, SIFIR_CIKTI: cikti } });
    let bitti = false, sonra = {}, eskiSonra = "", cihazlar = [];
    e.on("exit", () => { bitti = true; });
    for (const son = Date.now() + 240000; !bitti && Date.now() < son; await uyu(150)) {
      for (const ad of Object.keys(arada)) {
        if (!fs.existsSync(path.join(yol, "istek-" + ad)) || fs.existsSync(path.join(yol, "tamam-" + ad))) continue;
        await o.yenidenAc(arada[ad]);
        if (ad === "bos") { // bilgisayar ve telefon bağlanmadan önceki hâl
          sonra = izler(o.VERI); eskiSonra = await giris(o.IP, o.TELEFON);
          try { cihazlar = JSON.parse(fs.readFileSync(path.join(o.VERI, "cihazlar.json"), "utf8")).cihazlar; } catch { cihazlar = []; }
        }
        fs.writeFileSync(path.join(yol, "tamam-" + ad), "");
      }
    }
    if (!bitti) e.kill();
    let s = null; try { s = JSON.parse(fs.readFileSync(cikti, "utf8")); } catch { /* aşağıda */ }
    const y = (x) => JSON.stringify(x);
    if (!s || s.hata) sonuc("Sıfırlama akışı sonuna kadar yürüdü", false, s ? s.hata : "pencereden sonuç gelmedi");
    if (!s) return;
    const temiz = (b) => !!b && !b.eski && !b.depoda && !b.cihaz.includes("cTelefon") && b.tema === null && b.baska === null;
    sonuc("Düzenek: sıfırlamadan önce eski düzen ve eski telefon bilgisayarda kayıtlı, eski anahtar geçiyor", !!s.once && s.once.pc.eski && s.once.pc.cihaz.includes("cTelefon") && s.once.tel.eski && eskiAnahtar === "hosgeldin", y([s.once, eskiAnahtar]));
    sonuc("B1: sıfırlamadan sonra bilgisayarda eski düzen, eski telefon ve pencerenin kendi kayıtları yok (pencere sonraki açılışta açılsa da)", temiz(s.pc), y(s.pc));
    sonuc("B1: Sohbet'in ayrı penceresi de temiz; karşılama ana pencerede açılıyor", temiz(s.sohbet) && s.pc.karsilama, y(s.sohbet));
    sonuc("B2: CA ve sunucu sertifikası aynı kalır", !!once["ca.crt"] && y(once) === y(sonra), y([once, sonra]));
    sonuc("B2: eşleşmiş cihaz kaydı kalmaz, eski cihaz anahtarı reddedilir", cihazlar.length === 0 && eskiSonra === "red", y([cihazlar.length, eskiSonra]));
    sonuc("B3: açık kalan telefon uygulamanın içinde kod kutusu gösterir (kurulum sayfasına gitmez)", s.kutu === true && s.telYol === "/", y([s.kutu, s.telYol]));
    sonuc("B3: 8 harfli kod ve bilgisayardaki tek onayla telefon yeniden bağlanır", s.eslesti === true && s.onay === 1 && s.telYolSon === "/", y([s.eslesti, s.onay, s.telYolSon]));
    sonuc("B1: yeniden eşleşen telefonun eski kopyası geri yazılmaz (sürüm numarası aynı düşse ve bekleyen değişiklik olsa da)", s.surumEsit === true && !!s.tel && !s.tel.eski && !s.tel.depoda && !!s.pcSon && !s.pcSon.eski, y([s.surumEsit, s.tel, s.pcSon]));
    sonuc("B1: telefonun kendi görünüş seçimi (tema) durur", !!s.tel && s.tel.tema === "acik", y(s.tel));
    sonuc("B1: gerçek ilk kurulumda tarayıcıdaki düzen sunucuya taşınmaya devam eder", s.tasindi === true && s.tasimaSurum > 0, y([s.tasindi, s.tasimaSurum]));
  } finally { if (o.temizle) o.temizle(); }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let kaldi = 0;
  await sifirlamaDenemeleri({ baslik: (b) => console.log(b), sonuc: (ad, ok, bilgi) => { if (!ok) kaldi++; console.log(`  ${ok ? "GEÇTİ" : "KALDI"} ${ad}${!ok && bilgi ? " — " + bilgi : ""}`); } });
  console.log(kaldi ? `\n${kaldi} KALDI` : "\nHepsi GEÇTİ"); process.exit(kaldi ? 1 : 0);
}
