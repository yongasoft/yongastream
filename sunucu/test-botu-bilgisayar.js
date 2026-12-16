// Test botunun bilgisayar denemesi (iş kartı KT, Parça 3): kendi deneme penceresinde tuş, makro, otomasyon, ses; program açma; salt
// okunan algılamalar. test-botu.js çağırır (yetki ve yayın/kayıt denetimi orada); burası cevap satırlarını döndürür.
// Kesin sınırlar:
//   - Tuş sadece TUSLAR ve HARF (tek harfler; birleşim, medya tuşu, fare tıklaması yok). F13–F24 bilerek seçilmedi: yayıncılar o tuşları
//     OBS'e (ör. yayını başlat) genel kısayol olarak verir.
//   - OBS açıkken (bağlı olsun olmasın) hiçbir harf gitmez: OBS kısayolu tek harf de olabilir ve OBS arkadayken de çalışabilir. Hangi tuşun
//     kısayol olduğu OBS'ten okunamaz (obs-websocket GetHotkeyList sadece kısayol adlarını verir, tuşlarını değil). Tuş bölümü
//     "atlandı" olur, deneme sürer. Her tuştan hemen önce yeniden bakılır; okunamazsa OBS açık sayılır.
//   - Her tuştan hemen önce öndeki pencerenin deneme penceresi olduğu yoklanır; değilse deneme durur, tuş gitmez.
//   - Program: sadece Windows'un kendi küçük penceresi (sistem-windows-surecler.js denemeProgramiBaslat); sadece o süreç kapatılır.
//   - Makro, otomasyon, sayaç, liste bellekte geçici tanımla çalışır; kullanıcının tanımına, dosyaya, kayda yazılmaz.
//   - Sonunda (hata olsa da) basılı tuş bırakılır, pencere ve program kapatılır. yongastream çökerse ikisi de onunla birlikte kapanır
//     (pencere aynı süreçte; program Windows iş nesnesinde), bu yüzden açılışta temizlenecek bir şey kalmaz, diske iz yazılmaz.
// Rapor: sadece sabit yazılar ve sayılar; program adı, yol, pencere başlığı, aygıt adı yazılmaz.
// Kuru çalışmada (YONGA_KURU=1) pencere, öndeki pencere ve program sahtedir (test-botu-kuru.js); tuşlar sistem.js'te yazıya dönüşür.
import { T } from "./dil.js";
import { motorKur } from "./adim-motoru.js";
import { adimCalistir, adimDogrula, vmDurumAl } from "./islemler.js";
import { sistemAl, sistemDurumu, hepsiniBirak, kuruluProgramlariArkadaOku, KURU } from "./sistem.js";
import { sayacDene } from "./sayaclar.js";
import { listeDene } from "./listeler.js";

export const TUSLAR = ["KeyJ", "KeyU", "KeyY"], OTO_TUS = "KeyO", HARF = "ğ"; // HARF: klavyeden bağımsız yazı yolu (Türkçe harf) // dil-tr
const uyu = (ms) => new Promise((c) => setTimeout(c, ms));
async function bekle(f, ms) { for (const son = Date.now() + ms; ;) { if (await f()) return true; if (Date.now() >= son) return false; await uyu(60); } }

// Masaüstü programı pencere açma işlevini buraya bağlar (masaustu/ana.mjs). Dönen pencere:
//   { no, acikMi(), oneAl(), gelen() → { tuslar: [kod], yazi }, sesCal() → çalıp bittiyse true, kapat() }
let pencereAc = null;
export function denemePenceresiBagla(f) { pencereAc = typeof f === "function" ? f : null; }

const gercekOrtam = {
  pencereAc: () => pencereAc,
  ondekiNo: () => sistemAl().ondekiPencereNo(),
  ondekiPid: () => (sistemAl().ondekiProgram() || {}).pid || 0,
  pencereVar: (pid) => sistemAl().surecPenceresiVar(pid),
  programAc: () => sistemAl().denemeProgramiBaslat(),
};

const DUR = Symbol("pencere değişti"), OBS_ACIK = Symbol("OBS açık"); // dil-tr: iç işaretler, ekrana çıkmaz

export function bilgisayarDeneKur({ P }) {
  async function algilamalar(S, D, ekle) {
    const say = async (ad, is, sifirOlur) => {
      try { const n = await is(); ekle(ad, n || sifirOlur ? "iyi" : "uyari", n ? D("buldu", { sayi: n }) : D("yok")); }
      catch { ekle(ad, "hata", D("okunamadi")); }
    };
    await say("kuruluProgramlar", async () => (await kuruluProgramlariArkadaOku(false)).length);
    if (P.kisayollar) await say("kisayolDosyalari", () => P.kisayollar.okunanSayisi(), true);
    if (P.programlar) await say("baslatListesi", () => P.programlar.kayitliProgramlar().length, true);
    await say("sesAygitlari", () => sistemAl().cikisAygitlari().length);
    const vm = vmDurumAl();
    ekle("voicemeeter", vm ? "iyi" : "atlandi", vm ? D("okunuyor") : D("yok"));
  }

  // engel: yayın, kayıt ya da sanal kamera bu arada açıldı mı (bölüm aralarında yeniden sorulur); açıksa yazı anahtarı, değilse "".
  // obsAcikMi: OBS bu bilgisayarda çalışıyor mu (her tuştan önce sorulur)
  async function dene(ws, { engel, obsAcikMi }) {
    const S = (a, d) => T(ws, "sunucu.testBotu." + a, d), D = (a, d) => T(ws, "sunucu.dene." + a, d), g = S("grupBilgisayar"), l = [];
    const ekle = (ad, durum, deger) => l.push({ grup: g, ad: S(ad), durum, deger });
    if (!sistemDurumu().hazir) { ekle("pencere", "atlandi", D("acilamadi")); return l; }
    const ortam = KURU ? (await import("./test-botu-kuru.js")).kuruOrtam() : gercekOrtam;
    await algilamalar(S, D, ekle);
    for (const [ad, is] of [["sayac", sayacDene], ["liste", listeDene]]) {
      let ok = false; try { ok = is(); } catch { /* olmadı */ }
      ekle(ad, ok ? "iyi" : "hata", S(ok ? "oldu" : "sonucFarkli"));
    }
    const ac = ortam.pencereAc();
    if (!ac) { ekle("pencere", "atlandi", S("masaustuYok")); return l; }

    let pencere = null, program = null, programAcildi = false;
    const onde = () => !!pencere && pencere.acikMi() && !!pencere.no && ortam.ondekiNo() === pencere.no;
    const yayinAcildi = async () => {
      let a = "yayinAcildi"; try { a = await engel(); } catch { /* OBS cevap vermiyorsa açık sayılır */ }
      if (a) ekle("yayinKayit", "uyari", S(a));
      return !!a;
    };
    // Tuş gönderen adımın kapısı: makro da otomasyon da her adımdan önce buradan geçer
    const kapi = () => { if (obsAcikMi()) throw OBS_ACIK; if (!onde()) throw DUR; };
    // Bir bölümü çalıştırır, pencereye gelen yeni tuşları bekleyip karşılaştırır. Dönen: pencere hâlâ önde mi (false: deneme durur)
    async function tusBolumu(ad, calistir, beklenen) {
      const atla = () => { ekle(ad, "atlandi", S("obsAcikTusYok")); return true; };
      if (obsAcikMi()) return atla();
      const once = await pencere.gelen();
      let hata = null;
      try { await calistir(); } catch (h) { hata = h; }
      if (hata === OBS_ACIK) return atla();
      if (hata === DUR) { ekle(ad, "hata", S("pencereDegisti")); return false; }
      let yeni = [];
      await bekle(async () => {
        const s = await pencere.gelen();
        yeni = s.tuslar.slice(once.tuslar.length).concat([...s.yazi.slice(once.yazi.length)].filter((c) => c === HARF));
        return yeni.length >= beklenen.length;
      }, 2000);
      const ok = !hata && yeni.join() === beklenen.join();
      ekle(ad, ok ? "iyi" : "hata", hata ? S("sonucFarkli") : S("tuslarGeldi", { gelen: yeni.length, toplam: beklenen.length }));
      return true;
    }

    try {
      try { pencere = await ac({ baslik: S("pencereBaslik"), metin: S("pencereMetin") }); } catch { /* aşağıda */ }
      if (!pencere) { ekle("pencere", "hata", D("acilamadi")); return l; }
      if (!(await bekle(() => { if (onde()) return true; pencere.oneAl(); return false; }, 4000))) { ekle("pencere", "hata", S("oneGelmedi")); return l; }
      ekle("pencere", "iyi", S("acildiOnde"));

      // Makro: gerçek adım motoru ve gerçek işlem listesi; tanım sadece bellekte
      const tus = (k) => adimDogrula({ tur: "tus", kodlar: [k], etiket: "" });
      const adimlar = [...TUSLAR.flatMap((k) => [tus(k), adimDogrula({ tur: "bekle", ms: 100 })]), adimDogrula({ tur: "metin", metin: HARF })];
      if (!(await tusBolumu("makro", () => new Promise((coz, red) => {
        motorKur({ ad: "makro", enCokAdim: 20, enCokSure: 15000, sureYazi: "", enCokAyniAnda: 1, degisti() {},
          adimCalistir: (a, c, u) => { if (a.tur !== "bekle") kapi(); return adimCalistir(a, c, u); },
          bitti(_i, _c, h) { hepsiniBirak(); if (h) red(h); else coz(); } }).baslat("test-botu", "t", adimlar, {});
      }), [...TUSLAR, HARF]))) return l;
      if (P.otomasyon && typeof P.otomasyon.deneCalistir === "function") {
        if (!(await tusBolumu("otomasyon", () => P.otomasyon.deneCalistir([{ tur: "bekle", sn: 1 }, { tur: "islem", islem: tus(OTO_TUS) }],
          (a) => { if (a.tur !== "bekle") kapi(); }), [OTO_TUS]))) return l;
      } else ekle("otomasyon", "atlandi", D("bolumKapali"));

      if (await yayinAcildi()) return l;
      let caldi = false; try { caldi = await pencere.sesCal(); } catch { /* çalmadı */ }
      ekle("ses", caldi ? "iyi" : "hata", S(caldi ? "sesOldu" : "sesCalmadi"));

      // Program açma: pencere hâlâ öndeyken (kullanıcı başka işe geçtiyse önüne pencere açılmaz)
      if (!onde()) { ekle("program", "atlandi", S("pencereDegistiAtla")); return l; }
      try { program = await ortam.programAc(); programAcildi = !!program; } catch { /* aşağıda */ }
      const gorundu = !!program && await bekle(() => ortam.pencereVar(program.pid), 6000);
      ekle("program", gorundu ? "iyi" : "hata", D(gorundu ? "calisiyor" : "acilamadi"));
      if (gorundu) { const t = await bekle(() => ortam.ondekiPid() === program.pid, 2000); ekle("ondekiAlgi", t ? "iyi" : "uyari", S(t ? "oldu" : "tanimadi")); }
      return l;
    } catch {
      ekle("pencere", "hata", S("yarida"));
      return l;
    } finally {
      hepsiniBirak();
      let temiz = true;
      if (program) { try { temiz = (await program.kapat()) === true; } catch { temiz = false; } }
      if (pencere) { try { await pencere.kapat(); } catch { temiz = false; } if (pencere.acikMi()) temiz = false; }
      if (pencere || programAcildi) ekle("kapatma", temiz ? "iyi" : "hata", S(temiz ? "hepsiKapandi" : "kapanmadi"));
    }
  }
  return { dene };
}
