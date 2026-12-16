// "Yakında" platformu (kart YD F): uygulama kimliği olmayan YouTube'un bağlantı çekirdeğindeki hâli. Hiç hata/uyarı göstermez, eski girişi
// okumaz ama silmez, platforma tek istek göndermez (giriş, çıkış, açma denense de). Aynı düzenek kimlikliyken bugünkü gibi çalışmalıdır:
// eski giriş bağlı görünür ve istek gider (karşı örnek: düzeneğin isteği gerçekten yakaladığı da böyle görülür).
// Tek başına: node araclar/guvenlik-yakinda.mjs · güvenlik denetimi de çağırır. Programın çekirdeği Electron içinde (gerçek şifreleme),
// geçici veri klasöründe, sunucusuz ve penceresiz yüklenir; ağ istekleri yakalanır, internete çıkmaz. Gerçek kimlik dosyası okunmaz.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const BU = path.dirname(fileURLToPath(import.meta.url));

async function kos(kimlikli) {
  const gecici = fs.mkdtempSync(path.join(os.tmpdir(), "yonga-yakinda-")), cikti = path.join(gecici, "sonuc.json");
  try {
    const ortam = { ...process.env, YONGA_VERI: path.join(gecici, "veri"), YAKINDA_CIKTI: cikti, YAKINDA_KIMLIK: kimlikli ? "1" : "" };
    for (const a of ["ELECTRON_RUN_AS_NODE", "YONGA_KURU", "YONGA_SAHTE_YOUTUBE", "YONGA_SAHTE_TWITCH"]) delete ortam[a];
    fs.mkdirSync(ortam.YONGA_VERI);
    const { default: electron } = await import("electron");
    await new Promise((coz) => {
      const e = spawn(electron, [path.join(BU, "yakinda-cekirdek.cjs")], { windowsHide: true, stdio: "ignore", env: ortam });
      const z = setTimeout(() => e.kill(), 60000);
      e.on("exit", () => { clearTimeout(z); coz(); });
      e.on("error", () => { clearTimeout(z); coz(); });
    });
    try { return JSON.parse(fs.readFileSync(cikti, "utf8")); } catch { return { hata: "sonuç gelmedi" }; }
  } finally { try { fs.rmSync(gecici, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch { /* dosya kilitli olabilir */ } }
}

export async function yakindaDenemeleri({ sonuc, baslik }) {
  baslik("'Yakında' platformu: kimliksiz YouTube (kart YD F)");
  const a = await kos(false), b = await kos(true), y = (x) => JSON.stringify(x);
  if (a.hata || b.hata) return sonuc("Düzenek çalıştı", false, y([a.hata, b.hata]));
  sonuc("Düzenek: şifreleme var, eski YouTube girişi diskte", a.sifreleme && a.girisOnce && b.sifreleme && b.girisOnce, y([a, b]));
  const p = a.ilk;
  sonuc("Kimliksiz: 'Yakında'; eski girişi olsa da kapalı görünür, hata ve 'yeniden bağlan' yok", p.yakinda === true && p.hazir === false && p.acik === false && p.durum === "kapali" &&
    !p.hata && p.giris.durum === "yok" && !p.giris.hesap && !p.giris.hata, y(p));
  sonuc("Kimliksiz: giriş, çıkış, kapat/aç denense de durum aynı, giriş ve çıkış reddedilir", a.cevap.baglantiGiris === false && a.cevap.baglantiCikis === false && a.son.durum === "kapali" && !a.son.hata && a.son.giris.durum === "yok", y([a.cevap, a.son]));
  sonuc("Kimliksiz: dışarıya hiç istek gitmez", a.istekler.length === 0, y(a.istekler));
  sonuc("Kimliksiz: eski giriş silinmez (platform açılınca kaldığı yerden)", a.girisSonra === true);
  sonuc("Kimliksiz Twitch 'Yakında' demez (parçanın kendi bilgisi)", a.twitch.hazir === false && a.twitch.yakinda === false, y(a.twitch));
  sonuc("Karşı örnek: kimlikliyken aynı eski giriş bağlı görünür, 'Yakında' yok, Google'a istek gider", b.ilk.yakinda === false && b.ilk.hazir === true && b.ilk.acik === true &&
    b.ilk.giris.durum === "bagli" && b.ilk.giris.hesap === "Eski Kanal" && b.istekler.some((x) => /googleapis\.com$/.test(x)), y([b.ilk, b.istekler]));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let kaldi = 0;
  await yakindaDenemeleri({ baslik: (b) => console.log(b), sonuc: (ad, ok, bilgi) => { if (!ok) kaldi++; console.log(`  ${ok ? "GEÇTİ" : "KALDI"} ${ad}${!ok && bilgi ? " — " + bilgi : ""}`); } });
  console.log(kaldi ? `\n${kaldi} KALDI` : "\nHepsi GEÇTİ"); process.exit(kaldi ? 1 : 0);
}
