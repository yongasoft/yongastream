// yongastream service worker
// Telefonun uygulamayı "kurulabilir" görmesi için gerekli. Uygulamanın kendisini önbelleğe almaz: panel her zaman bilgisayardaki
// sunucudan güncel gelir (eski bir sürümün takılı kalması yayında tehlikeli olur).
// Tek istisna "çevrimdışı takımı" (C kartı; karar 6.12: "ağ değişince telefonda logo ekranında takılı kalıyor"): bilgisayara
// ulaşılamayınca açılan sayfa (cevrimdisi.html) ve onun motor dosyaları. Sayfa isteği SAYFA_SURE içinde cevap almazsa ya da ağ hatası
// verirse gerçek sayfanın yerine bu verilir: askıda kalmaz, "bağlanıyor → ulaşılamıyor + Tekrar dene" gösterir, program cevap verince
// kendiliğinden gerçek sayfayı açar (js/cevrimdisi.js). Takım dosyaları sadece o sayfaya önbellekten verilir; uygulama her zaman ağdan alır.
// Sürüm: bu dosya değişince telefon yeni service worker'ı ve manifesti (görünüm ayarı) yeniden alır.
// C2 kartı: yayın ekranları (/mevcut/, OBS'teki tarayıcı kaynakları) hiç karışılmaz; bilgisayar yavaşken yenileme döngüsü olmaz (SABIR_SURE).
const SURUM = "2026-12-14-dl-diller";
// Kurulum portu (baslat.js kaydederken verir): bağlantı yokken "Sertifikayı yenile" düğmesi oraya gider
const KURULUM_PORT = (/^\d{1,5}$/.exec(new URL(self.location.href).searchParams.get("p") || "") || [""])[0];
const TAKIM = "yongastream-cevrimdisi";
const TAKIM_DOSYALARI = ["/cevrimdisi.html", "/js/cevrimdisi.js", "/js/tema-erken.js", "/dil/dil.js", "/dil/tr.json",
  "/turkmorfizm/dil.js", "/turkmorfizm/simgeler.js", "/turkmorfizm/motifler.js", "/turkmorfizm/parcalar.js", "/turkmorfizm/parcalar-durum.js", "/turkmorfizm/parcalar-girdi.js", "/turkmorfizm/parcalar-pencere.js", "/turkmorfizm/parcalar-panel.js", "/turkmorfizm/parcalar-duzen.js", "/turkmorfizm/parcalar-bilgisayar.js",
  "/turkmorfizm/olcu.css", "/css/tasarim.css", "/turkmorfizm/turkmorfizm.css", "/css/temel.css", "/turkmorfizm/parcalar.css",
  "/turkmorfizm/bilesenler.css", "/css/yonga.css"];
// Diğer dil dosyaları (/dil/<kod>.json; DL 14.12): liste sabit değil, uygulama açılınca seçili dilin dosyasını ister (baslat.js), o istek
// buradan geçerken takıma girer; takım tazelenirken önbellekteki dil dosyaları da tazelenir. Türkçe her zaman listede.
const DIL_DOSYASI = /^\/dil\/[a-z]{2,3}(-[a-z0-9]{2,8})?\.json$/;
const SAYFA_SURE = 5000;            // sayfa isteği bundan uzun sürerse çevrimdışı sayfası
// Çevrimdışı sayfası programın cevap verdiğini gördüyse (/saglik iyi) hemen yeniler. Bilgisayar yavaşsa (sağlık hızlı, sayfa 5 sn'den
// yavaş) bu yenileme yine süreye takılıp "sağlık iyi → yenile → yine çevrimdışı" döngüsü olurdu: sağlık iyi geldikten sonraki ilk sayfa
// isteği SABIR_SURE kadar beklenir (bu sırada ekranda "Yükleniyor…" durur).
const SABIR_SURE = 60000, SABIR_PENCERE = 15000;
const YENILEME_ARALIK = 10 * 60000; // takım en çok bu sıklıkta tazelenir (uygulama başarıyla açıldıktan biraz sonra)
const cevrimdisiSayfalar = new Set(); // çevrimdışı sayfasını alan pencereler (takım dosyaları onlara önbellekten)
let cevrimdisiAn = 0, sonYenileme = 0, sabirAn = 0;
// Ortak güvenlik başlıkları (sunucu/istekler.js TEMEL_BASLIKLAR ile aynı): service worker'ın kendi ürettiği sayfada da
const TEMEL_BASLIKLAR = { "X-Content-Type-Options": "nosniff", "X-Frame-Options": "SAMEORIGIN", "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "geolocation=(), payment=(), usb=(), serial=(), hid=()" };

// Takımı ağdan baştan doldurur; biri gelmezse eskisi kalır (bağlantı yokken hiçbir şey silinmez)
function takimiDoldur() {
  sonYenileme = Date.now();
  return caches.open(TAKIM).then((c) => c.keys().then((l) => {
    const diller = l.map((r) => new URL(r.url).pathname).filter((y) => DIL_DOSYASI.test(y) && !TAKIM_DOSYALARI.includes(y));
    return Promise.all(TAKIM_DOSYALARI.concat(diller).map((y) =>
      fetch(y, { cache: "no-store" }).then((r) => (r.ok ? c.put(y, r) : null)).catch(() => null)));
  })).catch(() => null);
}
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(takimiDoldur()); });
self.addEventListener("activate", (e) => e.waitUntil(Promise.all([self.clients.claim(),
  caches.keys().then((l) => Promise.all(l.filter((a) => a !== TAKIM).map((a) => caches.delete(a)))).catch(() => null)])));

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  // Yayın ekranları (OBS'teki tarayıcı kaynakları, Ekranlar önizlemesi) hiç karışılmaz: program yeniden başlarken yayında
  // "Bilgisayara ulaşılamıyor" sayfası görünmesin; ekran sayfası kendi bağlantısını kendisi kurar
  if (url.pathname.startsWith("/mevcut/")) return;
  if (e.request.mode === "navigate") return e.respondWith(sayfa(e));
  if (!url.search && TAKIM_DOSYALARI.includes(url.pathname)) return e.respondWith(takimDosyasi(e, url.pathname));
  if (!url.search && DIL_DOSYASI.test(url.pathname)) return e.respondWith(dilDosyasi(e, url.pathname));
  if (url.pathname === "/saglik" && cevrimdisiIstemci(e)) return e.respondWith(saglik(e));
  // Geri kalanını tarayıcı kendisi ağdan alır
});

// İstek çevrimdışı sayfasından mı? Pencere kimliği bilinmeyen tarayıcıda çevrimdışı sayfası verildikten sonraki kısa süre aynı sayılır.
function cevrimdisiIstemci(e) { return e.clientId ? cevrimdisiSayfalar.has(e.clientId) : Date.now() - cevrimdisiAn < 15000; }
// Çevrimdışı sayfasının yoklaması: program cevap verdiyse sıradaki sayfa isteği sabırla beklenir (yenileme döngüsü olmasın)
async function saglik(e) {
  const y = await fetch(e.request);
  if (y.ok) sabirAn = Date.now();
  return y;
}

async function sayfa(e) {
  const sabirli = Date.now() - sabirAn < SABIR_PENCERE;
  sabirAn = 0; // tek sefer: sonraki istekler yine kısa süreyle (ağ değişince askıda kalınmasın)
  let zaman = null;
  const sure = new Promise((c) => { zaman = setTimeout(c, sabirli ? SABIR_SURE : SAYFA_SURE, null); });
  const y = await Promise.race([fetch(e.request).catch(() => null), sure]);
  clearTimeout(zaman);
  if (y) {
    if (Date.now() - sonYenileme > YENILEME_ARALIK) e.waitUntil(new Promise((c) => setTimeout(c, 8000)).then(takimiDoldur));
    return y;
  }
  cevrimdisiAn = Date.now();
  if (e.resultingClientId) cevrimdisiSayfalar.add(e.resultingClientId);
  const c = await caches.match("/cevrimdisi.html").catch(() => null);
  return c || yedekSayfa();
}
// Çevrimdışı sayfasının dosyaları önbellekten (ağı beklemeden); uygulamanınkiler ağdan, ağ hata verirse önbellekten.
async function takimDosyasi(e, yol) {
  if (cevrimdisiIstemci(e)) { const c = await caches.match(yol).catch(() => null); if (c) return c; }
  try { return await fetch(e.request); }
  catch (h) { const c = await caches.match(yol).catch(() => null); if (c) return c; throw h; }
}

// Dil dosyası: takım dosyası gibi verilir; ağdan gelen sağlam cevap takıma da konur (çevrimdışı sayfası o dilde açılsın)
async function dilDosyasi(e, yol) {
  if (cevrimdisiIstemci(e)) { const c = await caches.match(yol).catch(() => null); if (c) return c; }
  try {
    const y = await fetch(e.request);
    if (y.ok) { const k = y.clone(); caches.open(TAKIM).then((c) => c.put(yol, k)).catch(() => null); }
    return y;
  } catch (h) { const c = await caches.match(yol).catch(() => null); if (c) return c; throw h; }
}

// Takım hiç önbelleğe girememişse (ör. ilk açılışta bağlantı koptu): motorsuz en sade sayfa
async function yedekSayfa() {
  const betik = "var Y={tr:['Bilgisayara ulaşılamıyor',\"yongastream bilgisayarda açık mı? Telefon ve bilgisayar aynı Wi-Fi'de mi?\",'Tekrar dene','Bağlantıyı yeniden kur']," + // dil-tr
    "en:[\"Can't reach the computer\",'Is yongastream open on the computer? Are the phone and the computer on the same Wi-Fi?','Try again','Set up the connection again']};" +
    // Dil: dil dosyası yüklenemez (bağlantı yok); seçim dil.js'teki gibi (bu cihaz > bilgisayar > sistem dili), Türkçe değilse İngilizce
    "var k='';try{var p=localStorage.getItem('yongastream_dil_pc')||'oto';k=localStorage.getItem('yongastream_dil')||(p!=='oto'?p:'')}catch(e){}" +
    "k=(k||navigator.language||'tr').slice(0,2).toLowerCase();var y=Y[k==='tr'?'tr':'en'];document.documentElement.lang=k==='tr'?'tr':'en';" +
    "['b','a','d','s'].forEach(function(i,n){var e=document.getElementById(i);if(e)e.textContent=y[n]});" +
    "document.getElementById('d').onclick=function(){location.reload()};" +
    "var s=document.getElementById('s');if(s)s.href='http://'+location.hostname+':" + KURULUM_PORT + "/kurulum.html?yeni=1';" +
    // Askıda kalmasın: program cevap verince kendiliğinden gerçek sayfa (sekme arka plandayken yoklama yok; dönünce hemen)
    "function o(){if(document.hidden)return;fetch('/saglik',{cache:'no-store'}).then(function(r){if(r.ok)location.reload()}).catch(function(){})}" +
    "setInterval(o,4000);document.addEventListener('visibilitychange',o)";
  // Sayfadaki tek betik özetiyle izinli (sunucunun içerik güvenlik kuralı gibi); başka hiçbir kaynak yüklenmez
  let ozet = "";
  try { ozet = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(betik))))); } catch (h) { /* özet yoksa betik çalışmaz, sayfa yine görünür */ }
  return new Response(
    "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width'>" +
    "<body style='background:#0b0e0f;color:#eef3ef;font:16px system-ui;padding:24px'>" + // tasarim-istisna: bağlantı yokken gösterilen tek başına sayfa (CSS yüklenemez)
    "<h2 id=b></h2><p id=a></p><button id=d style='font:inherit;padding:12px 18px;border-radius:10px'></button>" +
    // Sertifika yenilendiyse telefon eskisine güveniyor olabilir: kurulum sayfası yeni sertifikayı yükletir (sunucu/sertifika.js)
    (KURULUM_PORT ? "<p><a id=s href='http://' style='color:inherit'></a></p>" : "") +
    "<script>" + betik + "</script>",
    { headers: { ...TEMEL_BASLIKLAR, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store",
      "Content-Security-Policy": "default-src 'none'; script-src 'sha256-" + ozet + "'; style-src 'unsafe-inline'; connect-src 'self'; " +
        "base-uri 'none'; form-action 'none'; frame-ancestors 'self'; object-src 'none'" } });
}
