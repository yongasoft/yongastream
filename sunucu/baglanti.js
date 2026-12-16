// Telefonla konuşma parçası (WebSocket /ws): bağlantı kabulü, kimlik doğrulama, eşleştirme, cihaz listesi,
// kopmuş bağlantıların temizlenmesi. Giriş yapmış cihazdan gelen mesajlar komutlar.js'e, OBS'teki ekran
// sayfalarından gelenler ekranlar.js'e iletilir.
import crypto from "node:crypto";
import qrcode from "qrcode-terminal";
import { kayit } from "./kayit.js";
import { Cihazlar, temizAd } from "./cihazlar.js";
import { VERI, ayar, PROGRAM_SURUM, PROGRAM_ASAMA } from "./ayarlar.js";
import { adresGecerli, kaynakGecerli, yerelMi, yerelBelirtecDogru, YEREL_BELIRTEC } from "./guvenlik.js";
import { cihazRolu, tanimYazabilir, klavyeKullanabilir, ROL_ADI } from "./roller.js";
import { wss, gonder, obsDurumuGonder, ayarMesaji, arayuzKodZamani } from "./yayin.js";
import { parcaHatasi, parcadaCalistir, korumali } from "./parca.js";
import { obsAcilisGirdi } from "./acilis-bildirimi.js";
import { T, dilGecerli, diller } from "./dil.js";
import { baglantiBilgisi } from "./tls-ayar.js";
import { karsilamaGerekli } from "./ilk-acilis.js";
import { sifirlamaIzi } from "./yedek-ortak.js";
import { agAdresleri, agTuru, kendiAdresi } from "./ag.js";

// "Cihazı dene"de taklit edilebilen roller (Sahip yok: deneme hiçbir zaman tanım yazmaz; rol sadece görünüşü seçer)
const DENEME_ROLLER = ["normal", "kilitli"];

// obs: ObsBaglanti; P: parça listesi (P.komutlar, P.ekranlar, P.otomasyon, P.makro; açılamamış olan null)
export function baglantiKur({ obs, P }) {
  const cihazlar = new Cihazlar(VERI);
  const sifirlamaNo = sifirlamaIzi(VERI); // son sıfırlamanın numarası: sayfalar eski yerel kaydını temizlesin (yedek-ortak.js)

  // Telefonun okuttuğu QR bu adrese gider: önce (şifresiz) kurulum sayfası açılır; sertifika yüklüyse
  // oradan kendiliğinden şifreli uygulamaya geçer ve eşleşir. Kod "#" sonrasındadır: tarayıcı onu sunucuya göndermez,
  // şifresiz HTTP isteğinde ağdan okunamaz (sayfadaki kod onu sadece WebSocket mesajında yollar).
  function eslestirmeAdresi() {
    const ip = agAdresleri()[0];
    return ip ? `http://${ip}:${ayar.port}/kurulum.html#eslestir=${cihazlar.gecerliKod()}` : null;
  }

  function kodGoster() {
    console.log("\n────────────────────────────────────────────");
    // Electron'suz açılışta (BASLAT.bat) bilgisayardaki adres yerel belirteci taşır (S4; sadece bu siyah pencerede görünür,
    // kayda yazılmaz). Electron'da pencere belirteci ön yüklemeden alır, burada yazılmaz.
    console.log(" Bilgisayarda aç:  http://localhost:" + ayar.port + (process.versions.electron ? "" : "/#yerel=" + YEREL_BELIRTEC));
    const adres = eslestirmeAdresi();
    if (!adres) {
      console.log(" Ev ağına bağlı bir ağ kartı bulunamadı. Telefon bağlanamaz.");
      return;
    }
    console.log(" Telefonu eşleştirmek için bu QR kodu kamerayla okut:");
    qrcode.generate(adres, { small: true });
    console.log(" ya da telefonda şu adresi aç: " + adres);
    console.log(" (Kod tek kullanımlık, 30 dakika geçerli; süresi dolunca yenisi burada çıkar.)");
    console.log("────────────────────────────────────────────\n");
  }

  // HTTP sunucusunun "upgrade" olayı: sadece /ws, sadece geçerli adres ve aynı siteden
  function yukseltme(guvenli) {
    return (istek, soket, bas) => {
      try {
        if (new URL(istek.url, "http://x").pathname !== "/ws") return soket.destroy();
        if (!adresGecerli(istek)) {
          kayit.uyari("Tanınmayan adresle gelen bağlantı reddedildi", String(istek.headers.host || "").slice(0, 80));
          return soket.destroy();
        }
        // Başka bir web sitesi tarayıcı üzerinden bu sunucuya bağlanamasın: Origin, adresle aynı olmalı
        if (!kaynakGecerli(istek, guvenli)) {
          kayit.uyari(istek.headers.origin ? "Yabancı siteden bağlantı denemesi reddedildi" : "Tarayıcı olmayan bir programın (Origin yok) bağlantısı reddedildi",
            String(istek.headers.origin || istek.socket.remoteAddress).slice(0, 80));
          return soket.destroy();
        }
        wss.handleUpgrade(istek, soket, bas, (ws) => { girisSiniri(ws, soket); wss.emit("connection", ws, istek); });
      } catch (h) { parcaHatasi("baglanti", h); soket.destroy(); }
    };
  }

  // Giriş yapmamış bağlantı toplam en fazla GIRISSIZ_BAYT gönderebilir. Sınır, mesaj tamamlanmadan soketten gelen bayt
  // sayılarak uygulanır: büyük mesaj belleğe alınmadan bağlantı kesilir (genel mesaj sınırı, yayin.js, sadece giriş yapmış
  // cihazlar içindir). Giriş yapınca sayaç bir sonraki veride kendini kaldırır; giriş yapmış bağlantıda maliyeti yok.
  const GIRISSIZ_BAYT = 16 * 1024;
  function girisSiniri(ws, soket) {
    let n = 0;
    const say = (d) => {
      if (ws.yetkili) return soket.off("data", say);
      if ((n += d.length) > GIRISSIZ_BAYT) soket.destroy();
    };
    soket.on("data", say);
  }

  // S8: girişsiz bağlantı sınırları (yukarıdaki açıklama "Aynı ağdaki biri…")
  const ADRES_BASINA = 3, TOPLAM_GIRISSIZ = 10, GIRISSIZ_SURE = 3000;

  // S7: giriş yapmış cihazdan gelen mesajın boyutu. Gerçekten büyük olabilen türler (resim/ses taşıyan tanım ve ayar kayıtları)
  // dışında her mesaj KUCUK_MESAJ'ı geçemez; geçen bağlantı koparılır (meşru arayüz hiç göndermez). Büyük türler de bağlantı
  // başına PENCERE_MS içinde en fazla BUYUK_BUTCE bayt (bilgisayarın kendisi bu denetimden muaf); aşılırsa bağlantı koparılır, telefon
  // kendiliğinden yeniden bağlanır ve güncel ayarı alır. Tür, mesajın başından JSON ayrıştırmadan okunur (istemci "tip"i ilk
  // alan olarak yazar). Tanım türlerinin yetkisi ve kendi boyut sınırları yine kendi parçalarında denetlenir.
  const KUCUK_MESAJ = 64 * 1024, PENCERE_MS = 10000, BUYUK_BUTCE = 40 * 1024 * 1024;
  const BUYUK_TURLER = new Set(["ayarlarKaydet", "makrolarKaydet", "otomasyonTanimKaydet", "sayacKaydet", "listeKaydet", "programTanimKaydet", "baslatKaydet"]);
  function boyutUygun(ws, ham) {
    const n = ham.length;
    if (n <= KUCUK_MESAJ || ws.yerel) return true; // bilgisayarın kendisi (yerel belirteçli) sınırsız: ayar yedeği geri yükleme vb.
    const tur = /^\s*\{\s*"tip"\s*:\s*"([A-Za-z]{1,40})"/.exec(ham.subarray(0, 120).toString("latin1"));
    const neden = !tur || !BUYUK_TURLER.has(tur[1]) ? "büyük mesaj (" + (tur ? tur[1] : "türsüz") + ")" : null; // dil-tr
    if (!neden) {
      const simdi = Date.now();
      if (!ws.butce || simdi - ws.butce.bas > PENCERE_MS) ws.butce = { bas: simdi, n: 0 };
      if ((ws.butce.n += n) <= BUYUK_BUTCE) return true;
    }
    kayit.uyari("Çok büyük mesaj gönderen bağlantı koparıldı: " + (neden || "kısa sürede çok fazla büyük kayıt"),
      `${ws.cihaz ? ws.cihaz.ad : "?"} (${ws.adres}, ${Math.round(n / 1024)} KB)`);
    ws.terminate();
    return false;
  }

  const yanlisKod = new Map(); // adres -> { n: yanlış eşleştirme denemesi, zaman: ilk deneme }

  // Yeni cihaz onayı: doğru kodu getiren cihaz, bilgisayarda "İzin ver" denene kadar anahtar almaz.
  // Reddedilen, süresi dolan ya da beklerken bağlantısı kopan cihaz anahtar almaz. Karar sadece bilgisayardan (komutlar.js eslesmeKarar).
  const ONAY_SURESI = 60 * 1000, EN_COK_ONAY = 3;
  const onaylar = new Map(); // no -> { ws, ad, sifresiz, bitis, z, bitir(izin) }
  // S5: onay penceresinde ayırt edici bilgi. Doğrulama sayısı her istek için rastgele; aynı anda telefonda (eslesmeBekliyor) ve
  // bilgisayarda görünür, kullanıcı ikisinin aynı olduğuna bakar. Adres ve cihaz türü (tarayıcının kendini tanıttığı yazıdan; tarayıcı
  // olmayan program boş gönderir) sadece bilgisayara gider.
  function onayMesaji(no, o) { return { tip: "eslesmeOnay", no, ad: o.ad, sifresiz: o.sifresiz, bitis: o.bitis, dogrulama: o.dogrulama, adres: o.adres, tur: o.tur }; }
  function cihazTuru(ua) {
    ua = String(ua || "");
    if (!ua) return "Tarayıcı değil";
    if (/iPad/.test(ua) || (/Macintosh/.test(ua) && /Mobile/.test(ua))) return "iPad";
    if (/iPhone/.test(ua)) return "iPhone";
    if (/Android/.test(ua)) return /Mobile/.test(ua) ? "Android telefon" : "Android tablet"; // dil-tr
    if (/Windows/.test(ua)) return "Windows bilgisayar";
    if (/Macintosh/.test(ua)) return "Mac";
    if (/Linux/.test(ua)) return "Linux";
    return "Bilinmeyen";
  }
  function yerellere(m) { for (const w of wss.clients) if (w.yetkili && w.yerel && w.rol !== "ekran") gonder(w, m); }
  function eslesmeKarar(no, izin, rol) {
    const o = typeof no === "string" ? onaylar.get(no) : null;
    if (!o) return;
    onaylar.delete(no); clearTimeout(o.z);
    yerellere({ tip: "eslesmeOnayBitti", no }); // bilgisayardaki bütün pencerelerde onay kutusu kapanır
    o.bitir(izin === true, rol);
  }

  wss.on("connection", (ws, istek) => {
    ws.loopback = yerelMi(istek); // adres bilgisayarın kendisi (localhost); tam yetki (ws.yerel) için yerel belirteç de gerekir (S4)
    ws.baskaCihaz = !kendiAdresi(istek.socket.remoteAddress); // ağdan gelen gerçek cihaz ("Ortak ağ" uyarısı)
    ws.yerel = false;             // "merhaba"da belirteç doğrulanınca true olur
    ws.yetkili = false;
    ws.sifreli = !!istek.socket.encrypted; // makrolar sadece şifreli bağlantıdan (ya da bilgisayarın kendisinden) tetiklenir
    ws.adres = istek.socket.remoteAddress + (ws.sifreli ? ", şifreli" : ", şifresiz");
    ws.sayfaAdi = String(istek.headers.host || "").toLowerCase().replace(/:\d+$/, ""); // adresGecerli'den geçti: localhost ya da IP (önizleme, PB 7)
    ws.tls = baglantiBilgisi(istek.socket); // { surum, takim, grup }: Ayarlar → Cihazlar'da gerçek değerler (V kartı)
    ws.ua = String(istek.headers["user-agent"] || "").slice(0, 300); // sadece bellekte; sorun raporuna kaba hali girer (sorun-bildir.js tarayiciOzeti)
    ws.canli = true;
    ws.on("pong", () => { ws.canli = true; });

    // Kimliğini kısa sürede göstermeyen bağlantı kapanır. Bütün meşru istemciler (telefon, bilgisayar, OBS ekranı) kimliğini
    // bağlantı açılır açılmaz yollar; yeni cihaz onayı kendi süresini ayrı işletir (S8: yuva tutma süresi kısa).
    const sure = setTimeout(() => { if (!ws.yetkili && !ws.onayNo) ws.close(4001, "kimlik yok"); }, GIRISSIZ_SURE); // dil-tr
    ws.acilis = Date.now();

    // Aynı ağdaki biri giriş yapmadan çok sayıda bağlantı açıp yuvaları dolduramasın: bir adresten en fazla
    // ADRES_BASINA, toplamda en fazla TOPLAM giriş yapmamış bağlantı. Sınır dolunca YENİ bağlantı değil EN ESKİ girişsiz bağlantı
    // kesilir: yuvaları tutan saldırgan, eşleşmiş telefonun girmesini engelleyemez. Onay bekleyen yeni cihaz kesilmez (sayısı ayrıca sınırlı).
    if (!ws.loopback) {
      ws.uzakAdres = istek.socket.remoteAddress;
      const bekleyen = () => [...wss.clients].filter((w) => w !== ws && !w.yetkili && !w.loopback && !w.onayNo && !w.kesildi)
        .sort((a, b) => (a.acilis || 0) - (b.acilis || 0));
      const kes = (w) => { w.kesildi = true; w.terminate(); };
      let l = bekleyen().filter((w) => w.uzakAdres === ws.uzakAdres);
      while (l.length >= ADRES_BASINA) kes(l.shift());
      l = bekleyen();
      while (l.length >= TOPLAM_GIRISSIZ) kes(l.shift());
    }

    let saniye = 0, sayi = 0;
    ws.on("message", async (ham) => {
      if (ws.iptalEdildi) return;
      // Mesaj seli: bir bağlantıdan saniyede 300'den fazla mesaj gelirse bağlantı koparılır (dokunmatik/tekerlek saniyede ~60)
      const sn = Math.floor(Date.now() / 1000);
      if (sn !== saniye) { saniye = sn; sayi = 0; }
      if (++sayi > 300) { kayit.uyari("Çok sık mesaj gönderen bağlantı koparıldı", ws.cihaz ? ws.cihaz.ad : ws.adres); return ws.terminate(); }
      // Giriş yapmamış bağlantıdan sadece küçük mesaj (eşleştirme/kimlik) kabul edilir
      if (!ws.yetkili && ham.length > 2048) return ws.terminate();
      // Giriş yapmış cihaz: boyut, JSON ayrıştırmadan ÖNCE mesaj türüne göre denetlenir
      if (ws.yetkili && !boyutUygun(ws, ham)) return;
      let m;
      try { m = JSON.parse(ham.toString()); } catch { return; }
      if (!m || typeof m.tip !== "string") return;

      if (!ws.yetkili) {
        try { return girisMesaji(m); }
        catch (h) { return parcaHatasi("baglanti", h); }
      }
      if (ws.rol === "ekran") {
        // Ekran sayfaları komut ya da ayar gönderemez; sadece kendi sayacının kalan süresini bildirir ve yayında mı diye sorar
        parcadaCalistir(P.ekranlar, "ekranlar", (e) => e.ekranMesaji(ws, m));
        return;
      }
      if (!P.komutlar) return;
      try { await P.komutlar.isle(ws, m, ham.length); }
      catch (h) { parcaHatasi("komutlar", h); }
    });

    function girisMesaji(m) {
      // Cihazın dili (dil/dil.js): telefona giden yazılar bu dilde; bilinmeyen kod Türkçe
      if (dilGecerli(m.dil)) ws.dil = m.dil;
      if (m.tip === "eslestir") {
        // Aynı adresten 10 dakikada 5 yanlış koddan sonra o adres bekletilir (QR kodu herkes için yanmasın diye
        // kodun kendisi ancak çok daha fazla yanlış denemede yenilenir)
        const adr = istek.socket.remoteAddress || "", simdi = Date.now();
        let y = yanlisKod.get(adr);
        if (y && simdi - y.zaman > 10 * 60 * 1000) { yanlisKod.delete(adr); y = null; }
        if (y && y.n >= 5) return gonder(ws, { tip: "red", sebep: T(ws, "sunucu.baglanti.cokYanlisKod") });
        if (ws.onayNo) return; // zaten onay bekliyor
        if (onaylar.size >= EN_COK_ONAY || cihazlar.doluMu()) return gonder(ws, { tip: "red", sebep: T(ws, "sunucu.baglanti.eslestirilemiyor") });
        const dogru = typeof m.kod === "string" && /^[A-Za-z0-9]{1,16}$/.test(m.kod) && cihazlar.kodKullan(m.kod);
        if (!dogru) {
          // Sayaç sınırsız büyümesin: 500 adresi geçince en eski kayıt silinir (hepsi silinirse bekletme sıfırlanırdı)
          if (yanlisKod.size >= 500 && !yanlisKod.has(adr)) yanlisKod.delete(yanlisKod.keys().next().value);
          yanlisKod.set(adr, { n: (y ? y.n : 0) + 1, zaman: y ? y.zaman : simdi });
          kayit.uyari("Eşleştirme reddedildi (kod yanlış ya da süresi dolmuş)", ws.adres);
          return gonder(ws, { tip: "red", sebep: T(ws, "sunucu.baglanti.kodGecersiz") });
        }
        kodGoster();
        // Kod doğru: bilgisayarda onay beklenir (10 sn kimlik süresi yerine onay süresi işler)
        clearTimeout(sure);
        const no = crypto.randomUUID();
        const o = { ws, ad: temizAd(m.ad) || "Yeni cihaz", // dil-tr
          sifresiz: !ws.sifreli && !ws.loopback, bitis: Date.now() + ONAY_SURESI,
          dogrulama: String(crypto.randomInt(0, 10000)).padStart(4, "0"),
          adres: String(istek.socket.remoteAddress || "").replace(/^::ffff:/, "").slice(0, 45), tur: cihazTuru(istek.headers["user-agent"]) };
        o.bitir = (izin, rol) => {
          ws.onayNo = null;
          if (ws.readyState !== ws.OPEN) return;
          // Şifresiz eşleşen cihaz Sahip olamaz (anahtarı ağda düz gitmiş olabilir)
          const s = izin ? cihazlar.ekle(o.ad, o.sifresiz, o.sifresiz && rol === "sahip" ? "normal" : rol) : null;
          if (!s) {
            if (izin === false) kayit.uyari("Yeni cihazın eşleşmesine izin verilmedi", `${o.ad} (${ws.adres})`);
            gonder(ws, { tip: "red", sebep: T(ws, "sunucu.baglanti.izinVerilmedi") });
            return setTimeout(() => ws.close(4003, "izin yok"), 200); // dil-tr
          }
          gonder(ws, { tip: "anahtar", anahtar: s.anahtar });
          girisYap(s.cihaz);
        };
        o.z = setTimeout(() => eslesmeKarar(no, false), ONAY_SURESI);
        onaylar.set(no, o); ws.onayNo = no;
        kayit.bilgi("Yeni cihaz bilgisayarda onay bekliyor", `${o.ad} (${ws.adres})`);
        gonder(ws, { tip: "eslesmeBekliyor", sure: ONAY_SURESI, dogrulama: o.dogrulama });
        return yerellere(onayMesaji(no, o));
      }
      if (m.tip === "merhaba") {
        // "Cihazı dene" (Düzenleyici; iş kartı R): bilgisayarın içinde açılan telefon arayüzü. Sadece bilgisayarın kendisi
        // (localhost + doğru yerel belirteç) kurabilir; başka her yerden gelen deneme isteği reddedilir (işaret yetki kazandırmaz).
        // Girince yetkisi kısılır: yerel değil, şifreli değil, tanım yazamaz; bütün mesajları komutlar.js denemeMesaji'nden geçer
        // ve hiçbir tetik çalışmaz. Cihaz listesine girmez, eşleşme istemez. Rol taklidi (Normal/Kilitli) sadece görünüştür.
        if (m.deneme !== undefined) {
          if (ws.loopback && yerelBelirtecDogru(m.yerel)) return denemeGiris(m.deneme);
          kayit.uyari("Deneme bağlantısı bilgisayarın kendisi dışından istendi, reddedildi", ws.adres);
          gonder(ws, { tip: "red", sebep: T(ws, "sunucu.baglanti.kendiPenceresi") });
          return setTimeout(() => ws.close(4003, "deneme yetkisiz"), 200);
        }
        // Bilgisayarın kendi penceresi: localhost + doğru yerel belirteç (S4). Anahtar istenmez.
        if (ws.loopback && yerelBelirtecDogru(m.yerel)) { ws.yerel = true; return girisYap({ id: "yerel", ad: "Bu bilgisayar" }); }
        const c = cihazlar.dogrula(m.anahtar);
        // Anahtar ağda şifresiz gittiyse cihaz kalıcı olarak "şifresiz" işaretlenir (localhost hariç: ağa çıkmaz)
        if (c && !ws.sifreli && !ws.loopback) cihazlar.sifresizIsaretle(c);
        if (c) return girisYap(c);
        // OBS'teki ekran sayfaları (tarayıcı kaynağı, aynı bilgisayar; adresleri OBS'te kayıtlı olduğu için belirteç taşımaz):
        // dar rol, sadece ekran ayarlarını ve ekran komutlarını alır, komut ya da ayar gönderemez
        if (ws.loopback && m.rol === "ekran") {
          clearTimeout(sure); ws.yetkili = true; ws.rol = "ekran"; ws.cihaz = { id: "ekran", ad: "OBS ekranı" }; // dil-tr
          gonder(ws, ayarMesaji());
          parcadaCalistir(P.ekranlar, "ekranlar", (e) => e.ekranGirdi(ws));
          parcadaCalistir(P.sayaclar, "sayaclar", (s) => s.ekranGirdi(ws));
          parcadaCalistir(P.listeler, "listeler", (l) => l.ekranGirdi(ws));
          parcadaCalistir(P.yayinEkranlari, "yayinEkranlari", (y) => y.ekranGirdi(ws));
          parcadaCalistir(P.uyarilar, "uyarilar", (u) => u.ekranGirdi(ws));
          return;
        }
        if (ws.loopback) {
          // Belirteçsiz localhost: tarayıcı olmayan bir program, aynı bilgisayardaki başka bir Windows kullanıcısı ya da programın
          // dışında elle açılmış bir tarayıcı sekmesi. Tam yetki verilmez (S4).
          kayit.uyari("Bu bilgisayardan belirteçsiz bağlantı reddedildi (programın kendi penceresi değil)", ws.adres);
          gonder(ws, { tip: "red", sebep: T(ws, "sunucu.baglanti.kendiPenceresi") });
          return setTimeout(() => ws.close(4003, "yerel belirteç yok"), 200); // dil-tr
        }
        kayit.uyari("Eşleşmemiş cihaz reddedildi", ws.adres);
        gonder(ws, { tip: "red", sebep: T(ws, "sunucu.baglanti.eslesmemis") });
        return setTimeout(() => ws.close(4003, "eşleşmemiş"), 200);
      }
      // giriş yapmadan başka bir şey kabul edilmez
    }

    // Deneme girişi: d = { cihaz: Düzenleyici'deki cihaz kaydının kimliği (sadece görünüş için geri yollanır), rol: "normal"|"kilitli" }.
    // Sunucunun içinde cihaz kimliği her zaman "deneme"dir: gerçek cihazın kaydına, bağlı listesine, kilidine karışmaz.
    function denemeGiris(d) {
      d = d && typeof d === "object" ? d : {};
      ws.deneme = true; ws.yerel = false; ws.sifreli = false;
      ws.denemeCihaz = typeof d.cihaz === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(d.cihaz) ? d.cihaz : "";
      girisYap({ id: "deneme", ad: "Deneme", rol: DENEME_ROLLER.includes(d.rol) ? d.rol : "normal" });
    }

    ws.on("close", () => {
      if (ws.onayNo) eslesmeKarar(ws.onayNo, false);
      parcadaCalistir(P.ekranlar, "ekranlar", (e) => e.baglantiKapandi(ws));
      if (ws.yetkili || ws.iptalEdildi) parcadaCalistir(P.makro, "makro", (mk) => mk.baglantiKapandi(ws)); // basılı kalan tuş/fare bırakılır
      clearTimeout(sure); if (ws.yetkili && !ws.yerel) { yerelListeGonder(); parcadaCalistir(P.yonetici, "yonetici", (y) => y.durumYayinla()); } });

    function girisYap(cihaz) {
      clearTimeout(sure);
      ws.yetkili = true;
      ws.cihaz = cihaz;
      // "Şifresiz" işaretli cihaz şifreli bağlantıyla gelse de sadece bakar: tetikleme ve kayıt denetimleri ws.sifreli'ye bakar
      if (cihaz.sifresiz) { ws.sifreli = false; ws.adres = istek.socket.remoteAddress + ", şifresiz cihaz"; } // dil-tr
      kayit.bilgi("Cihaz bağlandı", `${cihaz.ad} (${ws.adres})`);
      // Bilgisayarda açılan sayfa "yerel"dir: her şeyi düzenler. Telefon/tablet "uzak"tır: sadece Panel.
      gonder(ws, { tip: "hosgeldin", cihaz: { id: ws.deneme ? ws.denemeCihaz : cihaz.id, ad: cihaz.ad }, yerel: ws.yerel, deneme: !!ws.deneme, rol: cihazRolu(ws), tanim: tanimYazabilir(ws), klavye: klavyeKullanabilir(ws), sifresiz: !!cihaz.sifresiz, arayuzKod: arayuzKodZamani(), diller: diller(), surum: PROGRAM_SURUM, asama: PROGRAM_ASAMA,
        karsilama: !!ws.yerel && !ws.deneme && karsilamaGerekli(), sifirlama: sifirlamaNo });
      gonder(ws, ayarMesaji());
      parcadaCalistir(P.ekranlar, "ekranlar", (e) => e.cihazGirdi(ws));
      parcadaCalistir(P.otomasyon, "otomasyon", (o) => o.otoBildir(ws));
      parcadaCalistir(P.makro, "makro", (mk) => mk.cihazGirdi(ws));
      parcadaCalistir(P.topuz, "topuz", (t) => t.cihazGirdi(ws));
      parcadaCalistir(P.programlar, "programlar", (pr) => pr.cihazGirdi(ws));
      parcadaCalistir(P.sayaclar, "sayaclar", (s) => s.cihazGirdi(ws));
      parcadaCalistir(P.listeler, "listeler", (l) => l.cihazGirdi(ws));
      parcadaCalistir(P.sahneler, "sahneler", (sh) => sh.cihazGirdi(ws));
      parcadaCalistir(P.yayinEkranlari, "yayinEkranlari", (y) => y.cihazGirdi(ws));
      parcadaCalistir(P.medya, "medya", (md) => md.cihazGirdi(ws));
      parcadaCalistir(P.voicemeeter, "voicemeeter", (vm) => vm.cihazGirdi(ws));
      parcadaCalistir(P.widgetlar, "widgetlar", (wg) => wg.cihazGirdi(ws));
      parcadaCalistir(P.klasorDugmeleri, "klasorDugmeleri", (kd) => kd.cihazGirdi(ws));
      parcadaCalistir(P.baglantilar, "baglantilar", (bg) => bg.cihazGirdi(ws));
      parcadaCalistir(P.sohbet, "sohbet", (sh) => sh.cihazGirdi(ws));
      parcadaCalistir(P.olayBildirim, "olayBildirim", (ob) => ob.cihazGirdi(ws));
      parcadaCalistir(P.sohbetKomutlari, "sohbetKomutlari", (sk) => sk.cihazGirdi(ws));
      parcadaCalistir(P.uyarilar, "uyarilar", (u) => u.cihazGirdi(ws));
      parcadaCalistir(P.cokluYayin, "cokluYayin", (cy) => cy.cihazGirdi(ws));
      parcadaCalistir(P.yonetici, "yonetici", (y) => y.cihazGirdi(ws));
      gonder(ws, { tip: "obs", durum: obs.bagli ? "bagli" : "kopuk" });
      obsAcilisGirdi(ws);
      if (obs.bagli) obsDurumuGonder(obs.durumKopya(), ws);
      setTimeout(agDenetle, AG_ILK_MS); // yerel pencere açıldı ya da telefon bağlandı: uyarı hemen güncellensin, açılışı bekletmesin
      if (ws.yerel) { gonder(ws, agMesaji()); gonder(ws, cihazListesi()); for (const [no, o] of onaylar) gonder(ws, onayMesaji(no, o)); }
      else { gecisGirdi(ws, cihaz); yerelListeGonder(); }
    }
  });

  // ---------- "Ortak ağ" uyarısı (ag.js agTuru; sadece bilgisayardaki pencerelere) ----------
  // Güvenlik duvarı izni sadece "Özel ağ"da (bilerek). Windows bu ağı "Ortak" sayıyorsa telefon bağlanamaz: QR'ın yanında söylenir, ağ
  // düzelince kalkar. Başka bir cihaz o an bağlıysa (izin başka yoldan verilmiş) uyarı çıkmaz. Pencere açık değilken hiç bakılmaz.
  const AG_ILK_MS = 300, AG_YOKLAMA_MS = 10000;
  let agOrtak = false, agAdresi = agAdresleri()[0] || "";
  function agMesaji() { return { tip: "agDurumu", ortak: agOrtak, adres: agAdresi }; }
  const agDenetle = korumali("baglanti", () => {
    const acik = [...wss.clients].filter((w) => w.yetkili);
    if (!acik.some((w) => w.yerel)) return;
    const yeni = agTuru() === "ortak" && !acik.some((w) => w.baskaCihaz);
    if (yeni !== agOrtak) { agOrtak = yeni; yerellere(agMesaji()); }
  });
  setInterval(agDenetle, AG_YOKLAMA_MS);
  // Program açıkken ağ değişirse (başka Wi-Fi, kablo, modemin verdiği yeni adres) sertifika yeni adresi de kapsar, pencerelerdeki QR ve adres
  // yenilenir. Pencere kapalıyken de bakılır: telefon o sırada bağlanabilir. Ağ yokken eskisi kalır (aynı adresle geri gelebilir).
  setInterval(korumali("baglanti", () => {
    const adresler = agAdresleri();
    if (!S || !adresler.length) return;
    S.adresleriYenile(adresler);
    if (adresler[0] === agAdresi) return;
    agAdresi = adresler[0]; yerellere(agMesaji()); yerelListeGonder();
  }), AG_YOKLAMA_MS);

  // ---------- Sertifika geçişi (sertifika.js) ----------
  // Şifreli bağlanan cihaz o an asıl CA'ya güveniyor demektir (kaydedilir). Geçiş varken cihaza tek kullanımlık bir belirteç
  // gider; uygulama kurulum portuna şifreli istek atar (yeni sertifikayla). İstek ulaşırsa (gecisKaniti) cihaz yeni CA'ya güveniyor.
  let S = null;
  const belirtecler = new Map(); // belirteç -> { id, bitis }
  const GECIS_GUN = 60;
  function gecisGirdi(ws, cihaz) {
    if (!S || !ws.sifreli || cihaz.sifresiz) return;
    if (!cihaz.ca || (cihaz.ca !== S.aktifIz && (!S.gecis || cihaz.ca !== S.gecis.iz))) cihazlar.caIsaretle(cihaz, S.aktifIz);
    if (!S.gecis || cihaz.ca === S.gecis.iz) return;
    for (const [b, v] of belirtecler) if (v.bitis < Date.now()) belirtecler.delete(b);
    if (belirtecler.size > 200) belirtecler.clear();
    const b = crypto.randomBytes(16).toString("base64url");
    belirtecler.set(b, { id: cihaz.id, bitis: Date.now() + 5 * 60 * 1000 });
    gonder(ws, { tip: "sertifikaGecisi", port: ayar.port, belirtec: b });
  }
  function gecisKaniti(b) {
    const v = typeof b === "string" ? belirtecler.get(b) : null;
    if (!v || !S || !S.gecis) return;
    belirtecler.delete(b);
    if (v.bitis < Date.now()) return;
    const c = cihazlar.liste.find((x) => x.id === v.id);
    if (!c || !cihazlar.caIsaretle(c, S.gecis.iz)) return;
    kayit.bilgi("Cihaz yeni sertifikaya güveniyor", c.ad);
    for (const w of wss.clients) if (w.yetkili && w.cihaz && w.cihaz.id === c.id) gonder(w, { tip: "sertifikaGecisi", tamam: true });
    gecisDenetle();
    yerelListeGonder();
  }
  // Geçişi bekleten cihazlar: son 60 günde görülmüş, asıl (eski) CA'yla şifreli bağlanan ve yeni CA'yı henüz kanıtlamamış olanlar
  function gecisBekleyenler() {
    if (!S || !S.gecis) return [];
    const sinir = Date.now() - GECIS_GUN * 864e5;
    return cihazlar.liste.filter((c) => c.ca !== S.gecis.iz && Date.parse(c.sonGorulme || "") > sinir && (c.ca === S.aktifIz || (!c.ca && !c.sifresiz)));
  }
  function gecisDenetle() {
    if (S && S.gecis && !gecisBekleyenler().length) { S.gecisiBitir(); yerelListeGonder(); }
  }
  function sertifikaBagla(s) { S = s; gecisDenetle(); }
  function sertifikaGecisBitir() { if (S && S.gecis) S.gecisiBitir(); yerelListeGonder(); return cihazListesi(); }

  function cihazListesi() {
    const bagli = new Map([...wss.clients].filter((w) => w.yetkili && w.cihaz).map((w) => [w.cihaz.id, w]));
    const bekleyen = new Set(gecisBekleyenler().map((c) => c.id));
    return { tip: "cihazListesi", liste: cihazlar.liste.map((c) => ({ id: c.id, ad: c.ad, eklendi: c.eklendi, sonGorulme: c.sonGorulme,
      sifresiz: !!c.sifresiz, rol: c.rol || "normal", klavye: c.klavye === true, bagli: bagli.has(c.id), durus: bagli.get(c.id)?.durus || null, model: bagli.get(c.id)?.model || null,
      tls: bagli.get(c.id)?.tls || null, sertifikaBekliyor: bekleyen.has(c.id) })),
      sertifika: S ? { ...S.tur(), bekleyen: bekleyen.size, adres: agAdresleri()[0] ? `https://${agAdresleri()[0]}:${ayar.httpsPort}` : "" } : null };
  }
  function yerelListeGonder() {
    const l = cihazListesi();
    for (const w of wss.clients) if (w.yetkili && tanimYazabilir(w)) gonder(w, l);
  }
  // Rol değişince: kayıt, listeyi görenlere yeni liste, o cihazın açık bağlantılarına yeni rol (arayüz yeniden çizer)
  function rolDegistir(id, rol, kim) {
    const c = cihazlar.liste.find((x) => x.id === id);
    if (!c || !cihazlar.rolDegistir(id, rol)) return false;
    kayit.uyari("Cihaz rolü değişti", `${c.ad} → ${ROL_ADI[rol]} (${kim})`);
    for (const d of wss.clients) if (d.yetkili && d.cihaz && d.cihaz.id === id) {
      gonder(d, { tip: "rol", rol: cihazRolu(d), tanim: tanimYazabilir(d), klavye: klavyeKullanabilir(d) });
      gonder(d, ayarMesaji());
      parcadaCalistir(P.sahneler, "sahneler", (sh) => sh.rolDegisti(d)); // yetkisi kalkan cihazdan sahne şablonu listesi geri çekilir
    }
    yerelListeGonder();
    parcadaCalistir(P.yonetici, "yonetici", (y) => y.durumYayinla());
    return true;
  }
  // Klavye izni (E2): çağıran taraf "sadece bilgisayar" denetimini yapar (komutlar.js cihazKlavye). Kayıt, listeyi görenlere yeni liste,
  // o cihazın açık bağlantılarına yeni izin (klavye düğmesi hemen görünür/kaybolur). Değiştiyse true.
  function klavyeIzniDegistir(id, acik) {
    const c = cihazlar.liste.find((x) => x.id === id);
    if (!c || !cihazlar.klavyeIzni(id, acik)) return false;
    kayit.uyari(acik ? "Cihaza klavye izni verildi" : "Cihazın klavye izni kaldırıldı", `${c.ad} (Bilgisayar)`);
    for (const d of wss.clients) if (d.yetkili && d.cihaz && d.cihaz.id === id) gonder(d, { tip: "rol", rol: cihazRolu(d), tanim: tanimYazabilir(d), klavye: klavyeKullanabilir(d) });
    yerelListeGonder();
    return true;
  }
  // Cihazın yetkisini kaldırır ve o cihazın açık bağlantılarını kapatır (çağıran taraf "sadece bilgisayar" kontrolünü yapar)
  function cihazIptal(id) {
    const c = cihazlar.liste.find((x) => x.id === id);
    if (c && cihazlar.iptal(id)) {
      kayit.uyari("Cihazın yetkisi kaldırıldı", c.ad);
      // Açık bağlantı anında yetkisiz sayılır (kapanma sırasında gelen mesaj da işlenmez); 1 sn içinde kapanmazsa koparılır
      for (const d of wss.clients) if (d.cihaz && d.cihaz.id === id) {
        d.yetkili = false; d.iptalEdildi = true;
        gonder(d, { tip: "red", sebep: T(d, "sunucu.baglanti.yetkiKaldirildi") });
        d.close(4003, "iptal");
        setTimeout(() => d.terminate(), 1000);
      }
      parcadaCalistir(P.yonetici, "yonetici", (y) => y.durumYayinla());
    }
  }

  // Kopmuş telefon bağlantılarını temizle (Wi-Fi gidince soket açık kalabiliyor)
  // Programın kendi penceresi (ws.yerel: aynı bilgisayar, belirteçli) sayılmaz: Wi-Fi'ye bağlı değil, kopunca soket kendiliğinden kapanır.
  // Ana iş birkaç saniye meşgulken cevabı geç okunup kesilirse pencere yeniden bağlanıyor, açık pencereler kayboluyordu (Z9 A Ek).
  setInterval(korumali("baglanti", () => {
    for (const ws of wss.clients) {
      if (ws.yerel) { ws.canli = true; continue; }
      if (!ws.canli) { ws.terminate(); continue; }
      ws.canli = false;
      ws.ping();
    }
  }), 15000);

  return { yukseltme, eslestirmeAdresi, kodGoster, cihazListesi, agMesaji, yerelListeGonder, cihazIptal, eslesmeKarar, rolDegistir, klavyeIzniDegistir,
    cihazVar: (id) => cihazlar.liste.some((x) => x.id === id), sertifikaBagla, gecisKaniti, sertifikaGecisBitir,
    kodBitis: () => cihazlar.kodBitis };
}
