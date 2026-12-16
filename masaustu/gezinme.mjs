// Programın pencereleri (ana pencere, Sohbet'in ayrı penceresi) nereye gidebilir: tek kural, iki pencerede aynı (KU 3).
//  - Pencerenin kendisi: sadece programın kendi sayfası. Dış web adresi tarayıcıda açılır; sunucu yönlendirmesi de dışarı çıkaramaz.
//  - Yeni pencere: hiç; web adresiyse tarayıcıda açılır.
//  - Programın kendi sayfasındaki çerçeve: programın sayfası ya da platformların resmî oynatıcısı (sunucu/baglanti-onizleme.js kökenleri).
//  - Oynatıcının içindeki çerçeveler (reklam, izin sayfası): sadece https ve kendi ürettiği içerik; bu bilgisayar ve programın sayfası değil.
// Sayfanın içerik kuralı (sunucu/istekler.js frame-src) aynı şeyi tarayıcı tarafında söyler; burası onun ikinci katıdır.
const WEB = /^https?:\/\//i;
const YEREL = /^(localhost|.*\.localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|\[.*\])$/i;

// ust: çerçevenin üstündeki çerçevelerin adresleri, en yakından ana sayfaya. null: okunamadı (en dar kural)
export function cerceveIzinli(url, ust, ana, kokenler) {
  if (typeof url !== "string") return false;
  const bizim = (u) => typeof u === "string" && u.startsWith(ana);
  if (!ust || ust.every(bizim)) {
    if (bizim(url) || /^about:(blank|srcdoc)$/i.test(url)) return true;
    try { return kokenler.includes(new URL(url).origin); } catch { return false; }
  }
  if (/^(about|blob|data):/i.test(url)) return true;
  try { const u = new URL(url); return u.protocol === "https:" && !YEREL.test(u.hostname); } catch { return false; }
}

// wc: webContents · ana(): programın adresi ("http://localhost:<port>/") · disAc(url): tarayıcıda aç · kokenler(): oynatıcı kökenleri
export function gezinmeKur(wc, { ana, disAc, kokenler }) {
  const bizim = (url) => url.startsWith(ana());
  const ustler = (f) => { try { const l = []; for (let p = f.parent; p; p = p.parent) l.push(p.url); return l.length ? l : null; } catch { return null; } };
  const cerceve = (e) => { if (!cerceveIzinli(e.url, ustler(e.frame), ana(), kokenler())) e.preventDefault(); };
  wc.setWindowOpenHandler(({ url }) => {
    if (WEB.test(url) && !bizim(url)) disAc(url);
    return { action: "deny" };
  });
  wc.on("will-navigate", (e) => {
    if (bizim(e.url)) return;
    e.preventDefault();
    // Sadece normal web adresleri tarayıcıda açılır; dosya ya da başka program açtıran adresler yok sayılır
    if (WEB.test(e.url)) disAc(e.url);
  });
  wc.on("will-frame-navigate", (e) => { if (!e.isMainFrame) cerceve(e); });
  wc.on("will-redirect", (e) => { if (!e.isMainFrame) cerceve(e); else if (!bizim(e.url)) e.preventDefault(); });
}
