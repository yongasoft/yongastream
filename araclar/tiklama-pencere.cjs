// Tıklama bekçisinin penceresi (npm run tiklama-denetim): kopya sunucudaki arayüzü Electron'un gizli penceresinde açar ve kullanıcı gibi
// düğmelere basar. Kendi başına çalıştırılmaz; tiklama-denetim.mjs başlatır (adresler KOPYA_*, sonuç dosyası TIKLAMA_CIKTI).
// Tıklama: Chromium'un DevTools girdi komutlarıyla (Input.dispatchMouseEvent / dispatchTouchEvent / dispatchKeyEvent) sayfanın İÇİNE
// fare/dokunuş/tuş olayı verilir; işletim sistemine gerçek tuş/fare gitmez. Önce hedefin ekranda o noktada gerçekten en üstte olduğu
// bakılır: başka bir şey (takılı karartma, görünmez kutu) üstünü örtüyorsa bu bir bulgudur ("tıklama hedefe ulaşmıyor").
// Dosya seçme penceresi, yeni pencere, indirme ve başka siteye gitme engellenir (kullanıcının masaüstünde hiçbir şey açılmaz).
// Bilerek bozma (bekçinin kendisini denemek için): TIKLAMA_BOZ=kapanmayan → onay penceresinin Vazgeç düğmesi pencereyi kapatmaz;
// TIKLAMA_BOZ=sessiz → bildirimler susturulur (onayda uyarısız açık kalan pencere bulgu olmalı).
const fs = require("node:fs");
const { app, uyu, SAGLIK, uygulamaKur, pencereAc, olcuVer, cihazAc } = require("./pencere-ortak.cjs");

const CIKTI = process.env.TIKLAMA_CIKTI, HIZLI = !!process.env.TIKLAMA_HIZLI, BOZ = process.env.TIKLAMA_BOZ || "";
const ilerleme = (m) => { try { fs.appendFileSync(CIKTI + ".ilerleme", new Date().toISOString().slice(11, 19) + " " + m + "\n"); } catch { /* önemsiz */ } };
const sonuc = { bulgular: [], adimlar: [], uyariliKalan: [], sayac: { ekran: 0, tiklama: 0, pencere: 0, senaryo: 0 }, hata: "" };
const adim = (ad, ok, bilgi = "") => { sonuc.adimlar.push({ ad, ok: !!ok, bilgi: String(bilgi).slice(0, process.env.TIKLAMA_INCELE ? 5000 : 600) }); if (!ok) ilerleme("✗ " + ad + " " + String(bilgi).slice(0, 200)); };
// Aynı bulgu birçok yerde tekrar ederse tek satır (ilk görüldüğü yer + kaç kez)
const gorulen = new Map();
function bulgu(cihaz, yer, metin) {
  const k = cihaz + "|" + metin.slice(0, 200);
  if (gorulen.has(k)) { gorulen.get(k).kez++; return; }
  const b = { cihaz, yer, metin: metin.slice(0, 600), kez: 1 };
  gorulen.set(k, b); sonuc.bulgular.push(b); ilerleme("BULGU " + cihaz + " " + yer + ": " + metin.slice(0, 200));
}

const GENIS = { dar: [360, 780], orta: [1024, 760], genis: [1366, 900] };
const TEMALAR = ["koyu", "oled", "gece", "acik"];
// Açılan katmanlar (pencere, alttan sayfa, menü, karşılama, sürükleme hayaleti). Kapanması beklenen her şey burada.
// Yan panel (Parca.yanPanel) perdesiyle birlikte gelir: perde ve panel iki ayrı öğe, en üstteki paneldir.
const KATMAN = ".onay-perde, .p-alt-perde, .karsilama, .dz-menu, .hayalet, .sayfa-hayalet, .p-dizici-hayalet, .ayar-menu, .perde, .panel[role=dialog]";
// Dışarı tıklanınca kapanan perdeler
const PERDE = ".onay-perde, .p-alt-perde, .perde";

// Sayfaya bir kez konan yardımcı (her yüklemede yeniden): görünürlük, katmanlar, tıklanabilir öğeler, isabet yoklaması.
// Ayrıca dosya seçme penceresi ve yeni pencere engellenir.
const YARDIMCI = `(function () {
  if (window.__tk) return true;
  var KATMAN = ${JSON.stringify(KATMAN)};
  document.addEventListener("click", function (e) { var t = e.target; if (t && t.matches && t.matches("input[type=file]")) e.preventDefault(); }, true);
  var ic = HTMLInputElement.prototype.click; HTMLInputElement.prototype.click = function () { if (this.type === "file") return; return ic.apply(this, arguments); };
  HTMLInputElement.prototype.showPicker = function () {};
  window.open = function () { return null; };
  window.showOpenFilePicker = window.showSaveFilePicker = window.showDirectoryPicker = function () { return Promise.reject(new Error("tıklama bekçisi")); };
  function gor(e) { if (!e || !e.isConnected) return false; var r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
    return e.checkVisibility ? e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) : true; }
  function ad(e) {
    if (!e) return "?";
    var y = (e.getAttribute && (e.getAttribute("aria-label") || e.getAttribute("title"))) || (e.textContent || "").replace(/\\s+/g, " ").trim();
    var s = e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + (typeof e.className === "string" && e.className.trim() ? "." + e.className.trim().split(/\\s+/).slice(0, 2).join(".") : "");
    return s + (y ? " \\u201c" + y.slice(0, 40) + "\\u201d" : "");
  }
  function katmanlar() { return [].slice.call(document.querySelectorAll(KATMAN)).filter(gor); }
  var SEC = "button, [role=button], [role=tab], [role=switch], [role=menuitem], [role=option], [role=radio], [role=checkbox], a[href], input[type=checkbox], input[type=radio], select, summary";
  window.__tk = {
    gor: gor, ad: ad,
    katmanlar: function () { return katmanlar().map(function (k) { var h = k.querySelector("h4, .p-alt-baslik, h3"); return { ad: ad(k), baslik: h ? h.textContent.trim().slice(0, 60) : "", esc: k.getAttribute("data-esc") !== "hayir", disari: k.getAttribute("data-disari") !== "hayir" }; }); },
    // Tıklanabilir öğeler: en üstteki katman açıksa sadece onun içi; değilse sayfanın görünen bölümü (alt çubuk/menü dahil)
    liste: function () {
      var k = katmanlar(), kok = k.length ? k[k.length - 1] : document.body, l = [], say = {};
      [].slice.call(kok.querySelectorAll(SEC)).forEach(function (e) {
        // seçilemez (inert) öğenin önceki listeden kalan etiketi silinir: giden Deneme şeridine eski adıyla basılmasın (HG 9.12 yanlış alarmı).
        // Başka atlanan öğelere dokunulmaz (gizlenen katlama düğmelerinin eski etiketi taramanın sırasını belirliyor).
        if (e.closest("[inert]")) e.removeAttribute("data-tk");
        if (!gor(e) || e.disabled || e.getAttribute("aria-disabled") === "true" || e.closest("[inert], [aria-hidden=true], #kayitlar, .p-okuyucu, iframe")) return;
        if (e.matches("input[type=file]")) return;
        var a = ad(e), n = (say[a] = (say[a] || 0) + 1);
        e.setAttribute("data-tk", a + "#" + n);
        l.push({ anahtar: a + "#" + n, tur: e.tagName === "SELECT" ? "secim" : "tik", tehlike: e.matches(".kirmizi-ana, .tehlike") });
      });
      return l;
    },
    // Aynı anahtar birden çok öğede olabilir: liste() sadece o anki köke (en üst katman ya da sayfa) yeni etiket verir, gizli bölümlerde eski
    // etiketler kalır (sıra onlara bağlı). Önce en üst katmanın içindeki görünen öğe, sonra herhangi görünen öğe, sonra ilk eşleşen
    // (DT kalan bulgular 15.12: telefonda "Yeni komut"un Kaydet'i yerine gizli Panel'deki eski "Kaydet"#1 bulunuyor, "yok" deniyordu).
    bul: function (anahtar) {
      var l = [].slice.call(document.querySelectorAll("[data-tk]")).filter(function (e) { return e.getAttribute("data-tk") === anahtar; });
      if (l.length < 2) return l[0] || null;
      var k = katmanlar(), ust = k.length ? k[k.length - 1] : null;
      return l.filter(function (e) { return ust && ust.contains(e) && gor(e); })[0] || l.filter(gor)[0] || l[0];
    },
    // Hedefin ortası; o noktada en üstte duran öğe hedefin kendisi (ya da içi) mi
    nokta: function (e) {
      if (typeof e === "string") e = window.__tk.bul(e);
      if (!e || !gor(e)) return null;
      e.scrollIntoView({ block: "center", inline: "center" });
      var r = e.getBoundingClientRect(), x = Math.max(1, Math.min(innerWidth - 2, r.left + r.width / 2)), y = Math.max(1, Math.min(innerHeight - 2, r.top + r.height / 2));
      var h = document.elementFromPoint(x, y), lab = h && h.closest && h.closest("label");
      var ok = !!h && (h === e || e.contains(h) || (lab && lab.contains(e)) || (e.labels && [].indexOf.call(e.labels, h) >= 0));
      // Örten öğenin yolu (hangi katmanın/kartın parçası olduğu görünsün)
      var yol = []; for (var u = h, i = 0; u && u !== document.body && i < 5; u = u.parentElement, i++) if (u.id || getComputedStyle(u).position === "fixed" || i === 0) yol.push(i === 0 ? ad(u) : u.tagName.toLowerCase() + (u.id ? "#" + u.id : "") + "." + String(u.className).split(" ")[0]);
      return { x: x, y: y, ok: ok, ust: ok ? "" : yol.join(" < ") + " [hedef " + Math.round(r.left) + "," + Math.round(r.top) + " " + Math.round(r.width) + "×" + Math.round(r.height) + ", ekran " + innerWidth + "×" + innerHeight + "]" };
    },
    secimDegistir: function (anahtar) { var e = window.__tk.bul(anahtar); if (!e || e.options.length < 2) return false; e.selectedIndex = (e.selectedIndex + 1) % e.options.length; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); return true; },
    yer: function () { return { bolum: typeof aktifBolum !== "undefined" ? aktifBolum : "", dz: typeof dzBolum !== "undefined" ? dzBolum : "", ayar: typeof ayarGrup !== "undefined" ? ayarGrup : "", adres: location.pathname }; },
  };
  return true;
})()`;

let p = null, cihaz = "", tel = false;
const js = (k, ms) => p.js(k, ms);
async function yardimci() { try { await js(YARDIMCI); } catch (h) { adim(cihaz + ": yardımcı yüklenemedi", false, h.message); } }

// ---------- Girdi: sayfanın içine fare/dokunuş/tuş ----------
async function fareBas(x, y) {
  if (tel) {
    await p.cdp("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    await p.cdp("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    return;
  }
  await p.cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  await p.cdp("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1 });
  await p.cdp("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", buttons: 0, clickCount: 1 });
}
// Sürükle-bırak (fareyle, adım adım; kullanıcının elinin titremesi gibi ara noktalar da var)
async function surukle(x1, y1, x2, y2, adimSayisi = 8) {
  await p.cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: x1, y: y1 });
  await p.cdp("Input.dispatchMouseEvent", { type: "mousePressed", x: x1, y: y1, button: "left", buttons: 1, clickCount: 1 });
  for (let i = 1; i <= adimSayisi; i++) {
    await p.cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: x1 + (x2 - x1) * i / adimSayisi, y: y1 + (y2 - y1) * i / adimSayisi, button: "left", buttons: 1 });
    await uyu(16);
  }
  await p.cdp("Input.dispatchMouseEvent", { type: "mouseReleased", x: x2, y: y2, button: "left", buttons: 0, clickCount: 1 });
}
async function tus(key, code, kod) {
  await p.cdp("Input.dispatchKeyEvent", { type: "keyDown", key, code, windowsVirtualKeyCode: kod });
  await p.cdp("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: kod });
}
const esc = () => tus("Escape", "Escape", 27);
// Anahtarı (ya da sayfadaki ifadeyle bulunan öğeyi) tıklar. Döner: "tamam" | "yok" | "ortulu: <üstteki>"
async function tikla(hedef) {
  const n = await js(`(function () { var e = ${hedef.startsWith("$") ? hedef.slice(1) : "__tk.bul(" + JSON.stringify(hedef) + ")"}; return __tk.nokta(e); })()`);
  if (!n) return "yok";
  if (!n.ok) return "ortulu: " + n.ust;
  await fareBas(n.x, n.y);
  sonuc.sayac.tiklama++;
  return "tamam";
}

// ---------- Her adımdan sonra sağlık ----------
async function saglik(yer) {
  let cevap = false;
  const t0 = Date.now();
  try { cevap = (await js("1 + 1", 4000)) === 2; } catch { /* aşağıda */ }
  if (!cevap) { bulgu(cihaz, yer, "arayüz 4 sn içinde cevap vermedi (donmuş olabilir)"); return false; }
  if (Date.now() - t0 > 1500) bulgu(cihaz, yer, `arayüz geç cevap verdi (${Date.now() - t0} ms)`);
  try {
    await yardimci();
    const s = await js(SAGLIK);
    for (const h of s.hatalar) bulgu(cihaz, yer, "kayıtta hata: " + h);
    for (const b of s.isaret) bulgu(cihaz, yer, "\"bölüm açılamadı\" işareti: #" + b);
  } catch (h) { bulgu(cihaz, yer, "sağlık yoklaması çalışmadı: " + h.message); }
  for (const m of p.konsol.splice(0)) bulgu(cihaz, yer, "konsol hatası: " + m);
  return true;
}
const katmanlar = () => js("__tk.katmanlar()").catch(() => []);

// Açık katmanları kapatır. yontem: "vazgec" | "esc" | "disari" | "evet". Kapanmayan pencere bulgudur.
// Pencerenin Esc'si ya da dışarı tıklaması bilerek kapalıysa (data-esc/data-disari="hayir", Parca.pencere) o yol beklenmez.
async function katmanKapat(yer, yontem) {
  for (let tur = 0; tur < 6; tur++) {
    const k = await katmanlar();
    if (!k.length) return true;
    const ust = k[k.length - 1], ad = ust.baslik || ust.ad;
    let yol = yontem;
    if (yol === "esc" && !ust.esc) yol = "vazgec";
    if (yol === "disari" && !ust.disari) yol = "vazgec";
    // Karşılama bilerek Vazgeç'siz: adımlar İleri ile geçilir, sonda "Okudum" işaretlenip Başla'ya basılır
    if (/#karsilama/.test(ust.ad)) {
      for (let i = 0; i < 12; i++) {
        const d = await js(`(function () { var b = document.getElementById("krsIleri"); if (!__tk.gor(b)) return "yok"; if (!b.disabled) return "ileri"; return document.getElementById("krsOkudum").checked ? "takili" : "okudum"; })()`);
        if (d === "yok") break;
        if (d === "takili") { bulgu(cihaz, yer, "Karşılama: Okudum işaretliyken Başla basılamıyor"); break; }
        const s = await tikla(d === "ileri" ? `$document.getElementById("krsIleri")` : `$document.getElementById("krsOkudum").closest("label") || document.getElementById("krsOkudum")`);
        if (s !== "tamam") { bulgu(cihaz, yer, "Karşılama düğmesine basılamadı: " + s); break; }
        await uyu(150);
      }
      await uyu(200);
      if ((await katmanlar()).some((x) => /#karsilama/.test(x.ad))) { bulgu(cihaz, yer, "Karşılama sonuna kadar gidilince kapanmadı"); await js(`document.getElementById("karsilama").classList.add("gizli"); true`); }
      continue;
    }
    if (/hayalet/.test(ust.ad)) { bulgu(cihaz, yer, "sürükleme hayaleti ekranda kaldı: " + ust.ad); await js(`document.querySelectorAll(".hayalet, .sayfa-hayalet, .p-dizici-hayalet").forEach(function (e) { e.remove(); }); true`); continue; }
    if (yol === "esc") await esc();
    else if (yol === "disari") {
      // Perdenin boş bir köşesine (kutunun dışına) dokun
      const n = await js(`(function () { var k = [].slice.call(document.querySelectorAll(${JSON.stringify(KATMAN)})).filter(__tk.gor).pop(); if (!k) return null;
        var pts = [[4, 4], [innerWidth - 4, 4], [4, innerHeight - 4], [innerWidth - 4, innerHeight - 4]];
        for (var i = 0; i < pts.length; i++) { var h = document.elementFromPoint(pts[i][0], pts[i][1]); if (h && h.matches(${JSON.stringify(PERDE)}) && (h === k || h.nextElementSibling === k || h.contains(k))) return { x: pts[i][0], y: pts[i][1] }; } return null; })()`);
      if (n) { await fareBas(n.x, n.y); sonuc.sayac.tiklama++; } else yol = "vazgec";
    }
    if (yol === "vazgec" || yol === "evet") {
      // Katmandaki düğmeler: "evet" → vurgulu (ana) düğme, tehlikeli değilse; "vazgec" → vurgusuz düğme ya da kapat düğmesi
      const anahtar = await js(`(function () { __tk.liste(); var k = [].slice.call(document.querySelectorAll(${JSON.stringify(KATMAN)})).filter(__tk.gor).pop();
        var d = [].slice.call(k.querySelectorAll("[data-tk]")).filter(function (e) { return e.matches("button, [role=button]"); });
        var kapat = d.filter(function (e) { return e.matches(".p-kapat, [aria-label]") && /kapat|close/i.test(e.className + " " + (e.getAttribute("aria-label") || "")); })[0];
        var sira = d.filter(function (e) { return e.closest(".satir, .uc-secenek"); });
        var ana = sira.filter(function (e) { return e.classList.contains("ana") && !e.matches(".kirmizi-ana, .tehlike"); })[0];
        var vaz = sira.filter(function (e) { return !e.matches(".ana, .kirmizi-ana, .tehlike"); });
        var x = ${yol === "evet" ? "ana || null" : "kapat || vaz[vaz.length - 1] || vaz[0] || null"};
        return x ? x.getAttribute("data-tk") : null; })()`);
      if (!anahtar) {
        if (yol === "evet") return katmanKapat(yer, "vazgec");
        // Kapatacak düğme yok: Esc ile dene (alttan sayfa, menü)
        if (ust.esc) await esc(); else { bulgu(cihaz, yer, `"${ad}" kapatılamıyor: Vazgeç/Kapat düğmesi yok, Esc de kapalı`); break; }
      } else {
        const s = await tikla(anahtar);
        if (s !== "tamam") bulgu(cihaz, yer, `"${ad}" penceresindeki düğmeye basılamadı (${anahtar}): ${s}`);
      }
    }
    await uyu(250);
    const k2 = await katmanlar();
    if (k2.length >= k.length && k2[k2.length - 1].ad === ust.ad && k2.length === k.length) {
      // Onaya (Kaydet/Ekle) basınca açık kalan pencere, ancak şu üçü ölçülürse doğru davranıştır (boş/eksik formun kendi uyarısı):
      // (1) bir uyarı görünür: pencerenin içinde hatalı alan + görünen hata yazısı ya da rol=alert, veya ekranda açık bir bildirim;
      // (2) pencere sonra Vazgeç/Kapat (ya da Esc) ile kapanır; (3) arayüz cevap veriyor (kilitli değil; her adımdan sonraki sağlık
      // yoklaması). Uyarısız açık kalan ya da sonra kapanmayan pencere bulgu olarak kalır (bekçi gevşemez, ayrım ölçüye bağlı).
      if (yol === "evet") {
        const uyari = await js(`(function () { var k = [].slice.call(document.querySelectorAll(${JSON.stringify(KATMAN)})).filter(__tk.gor).pop();
          var ici = k ? [].slice.call(k.querySelectorAll("[aria-invalid=true]")).map(function (g) { var d = document.getElementById(g.getAttribute("aria-describedby") || ""); return d && __tk.gor(d) && d.textContent.trim(); }).filter(Boolean)
            .concat([].slice.call(k.querySelectorAll("[role=alert]")).filter(__tk.gor).map(function (e) { return e.textContent.trim(); }).filter(Boolean)) : [];
          var t = document.getElementById("toast"), tr = t && t.getBoundingClientRect();
          if (t && t.classList.contains("acik") && t.textContent.trim() && tr.width > 2 && tr.top >= 0 && tr.bottom <= innerHeight) ici.push(t.textContent.trim());
          return ici[0] || ""; })()`).catch(() => "");
        if (uyari) {
          const kapandi = await katmanKapat(yer + " · uyarıdan sonra Vazgeç", "vazgec");
          if (kapandi) { sonuc.uyariliKalan.push({ cihaz, yer, pencere: ad, uyari: uyari.slice(0, 80) }); ilerleme("uyarı verip açık kaldı (doğru): " + ad + " — " + uyari.slice(0, 80)); }
          return kapandi;
        }
        bulgu(cihaz, yer, `pencere kapanmadı: "${ad}" (onay ile) ve görünür bir uyarı da vermedi (kullanıcı neden kapanmadığını bilemez)`);
        await js(`(function () { [].slice.call(document.querySelectorAll(${JSON.stringify(KATMAN)})).forEach(function (e) { if (e.kapat) e.kapat(); else if (!e.id) e.remove(); else e.classList.add("gizli"); }); return true; })()`).catch(() => {});
        return false;
      }
      bulgu(cihaz, yer, `pencere kapanmadı: "${ad}" (${yol === "vazgec" ? "Vazgeç/Kapat" : yol === "esc" ? "Esc" : yol === "disari" ? "dışarı tıklama" : "onay"} ile)`);
      // Kurtar: bir sonraki adım bozulmasın
      await js(`(function () { [].slice.call(document.querySelectorAll(${JSON.stringify(KATMAN)})).forEach(function (e) { if (e.kapat) e.kapat(); else if (!e.id) e.remove(); else e.classList.add("gizli"); }); return true; })()`).catch(() => {});
      return false;
    }
    yontem = yontem === "evet" ? "vazgec" : yontem; // onaydan sonra açılan ikinci pencere vazgeçle kapanır
  }
  const son = await katmanlar();
  if (son.length) { bulgu(cihaz, yer, "katman kapanmadı: " + son.map((x) => x.baslik || x.ad).join(", ")); return false; }
  return true;
}

module.exports = { sonuc, adim, bulgu, ilerleme, GENIS, TEMALAR, KATMAN, BOZ, HIZLI,
  durum: () => ({ p, cihaz, tel }), olcu: (g, h, dpr) => olcuVer(p, g, h, tel, dpr), js, yardimci, tikla, fareBas, surukle, tus, esc, saglik, katmanlar, katmanKapat };

// ---------- Akış ----------
const { senaryolar } = require("./tiklama-senaryolar.cjs");
const { tara } = require("./tiklama-tara.cjs");

async function cihazHazirla(c, g, h) {
  cihaz = c; tel = c === "telefon";
  if (p) { try { p.destroy(); } catch { /* kapalı */ } }
  p = pencereAc();
  p.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  const kaynak = new URL(tel ? process.env.KOPYA_TEL : process.env.KOPYA_PC).origin;
  p.webContents.on("will-navigate", (o, adres) => { if (new URL(adres).origin !== kaynak) o.preventDefault(); });
  p.webContents.on("dom-ready", () => { p.webContents.executeJavaScript(YARDIMCI, true).catch(() => {}); });
  const ok = await cihazAc(p, c, g, h, ilerleme);
  if (!ok) return false;
  await yardimci();
  // İlk açılış karşılaması görülmüş sayılır (Karşılama taramada ayrıca açılıp kapatılır)
  await js(`(function () { try { localStorage.setItem("yongastream_karsilama_v1", "tiklama"); } catch (e) {} var k = document.getElementById("karsilama"); if (k) k.classList.add("gizli"); return true; })()`);
  if (BOZ === "kapanmayan") await js(`(function () { var o = Parca.onay; Parca.onay = function (a) { var b = Object.assign({}, a); var perde = o(b);
    perde.querySelectorAll(".satir .dugme:not(.ana)").forEach(function (d) { d.addEventListener("click", function (e) { e.stopImmediatePropagation(); }, true); }); return perde; }; return true; })()`);
  // Bilerek bozma "sessiz": bildirimler susturulur; onayda açık kalan pencere artık uyarı göstermez → bekçi KALDI demeli
  if (BOZ === "sessiz") await js(`(function () { Parca.bildirim = function () { return document.createElement("div"); }; window.toast = function () {}; return true; })()`);
  await saglik("açılış");
  return true;
}
async function genislikTema(g, tema) {
  await olcuVer(p, g[0], g[1], tel);
  await js(`(function () { try { localStorage.setItem("yongastream_tema", "${tema}"); } catch (e) {} zeminUygula(); window.dispatchEvent(new Event("resize")); return true; })()`);
  await uyu(250);
}

// Turun planı (DT Parça D madde 7): her birim bir senaryo turu (cihaz · genişlik · tema · senaryo) ya da bir cihazın genel taraması,
// tam turdaki sırayla. TIKLAMA_PARCA="i/n" ise plan ağırlığa göre n ardışık parçaya bölünür ve sadece i. parça koşar (sıra bozulmaz;
// her parça kendi taze kopya sunucusuyla başlar). Genel tarama bir senaryo turundan çok uzun sürer: ağırlığı TARAMA_AGIRLIK
// (ölçüm 15.12: senaryo turu ortalama ~6 sn, tarama en çok 10 dk + açılış ≈ 100 senaryo turu). Tam tur ~65 dk: 4 parça.
const TARAMA_AGIRLIK = 100;
// Ön koşul: senaryo { onKosul: "Z3-53a" } başka bir senaryonun (çoğu kez telefon geçişindeki) bıraktığı durumu denetler. Seçilen birimler
// arasında o yoksa, tam turdaki ilk yeriyle (kendi cihaz geçişinde, sırası bozulmadan) eklenir; parçalar ayrı sunucuyla başladığı için gerekir.
function planKur() {
  const hepsi = [];
  for (const c of ["telefon", "bilgisayar"]) {
    if (c === "telefon" && !process.env.KOPYA_TEL) continue;
    const genisler = c === "telefon" ? [GENIS.dar, GENIS.orta] : (HIZLI ? [GENIS.orta] : [GENIS.dar, GENIS.orta, GENIS.genis]);
    const temalar = HIZLI ? ["koyu"] : TEMALAR;
    for (const g of genisler) for (const t of temalar) for (const s of senaryolar) {
      if (s.cihaz && s.cihaz !== c) continue;
      if (s.birKez && (g !== genisler[0] || t !== temalar[0]) && !(s.genislikler || []).includes(g[0])) continue;
      hepsi.push({ c, g, t, s, agirlik: 1 });
    }
    if (!process.env.TIKLAMA_SADECE_SENARYO) hepsi.push({ c, tara: true, agirlik: TARAMA_AGIRLIK });
  }
  const adla = (b, ad) => !b.tara && b.s.ad.startsWith(ad);
  const ad = process.env.TIKLAMA_SENARYO;
  let l = ad ? hepsi.filter((b) => !b.tara && ad.split(",").some((a) => adla(b, a.trim()))) : hepsi;
  const m = /^(\d+)\/(\d+)$/.exec(process.env.TIKLAMA_PARCA || "");
  if (m) {
    const i = +m[1], n = +m[2], top = l.reduce((x, b) => x + b.agirlik, 0);
    let once = 0;
    // Birim, başladığı yerin ağırlığına göre parçaya düşer: [(i-1)/n, i/n)
    l = l.filter((b) => { const bas = once; once += b.agirlik; return bas >= ((i - 1) * top) / n && bas < (i * top) / n; });
  }
  const secili = new Set(l);
  for (const b of l) if (!b.tara && b.s.onKosul && !l.some((x) => adla(x, b.s.onKosul))) { const o = hepsi.find((x) => adla(x, b.s.onKosul)); if (o) secili.add(o); }
  return hepsi.filter((b) => secili.has(b));
}
const plan = { birimler: [], yapilan: 0 };

async function calis() {
  session_kur();
  plan.birimler = planKur();
  sonuc.plan = { toplam: plan.birimler.length, senaryo: plan.birimler.filter((b) => !b.tara).length, tarama: plan.birimler.filter((b) => b.tara).map((b) => b.c) };
  // Taze sunucuda ortak ayar yok: ilk kez bilgisayar bağlanınca sunucuya geçer (telefon o zamana kadar bekler)
  if (await cihazHazirla("bilgisayar", GENIS.orta[0], GENIS.orta[1])) { await p.bekle("sunucuAyarHazir === true", 10000); await uyu(600); await p.bekle("!ayarGonderimde && !bekleyenAyar && sunucuSurum > 0", 8000); }
  // Sonra telefon: bağlanan telefon kendini Düzenleyici'ye tanıtır (kullanıcının kurulumundaki gibi bilgisayarda en az bir cihaz olur).
  // Parçada o cihazın birimi olmasa da telefon bağlanıp tanıtılır: bilgisayar senaryoları bu cihazla çalışır.
  for (const c of ["telefon", "bilgisayar"]) {
    if (c === "telefon" && !process.env.KOPYA_TEL) { adim("telefon: ev ağı adresi yok, telefon geçişi yapılamadı", false); continue; }
    const g0 = c === "telefon" ? GENIS.dar : GENIS.orta;
    const birimler = plan.birimler.filter((b) => b.c === c);
    if (!(await cihazHazirla(c, g0[0], g0[1]))) { adim(c + ": arayüz açıldı", false); continue; }
    adim(c + ": arayüz açıldı", true);
    // Telefon kendini Düzenleyici'ye tanıtana kadar bekle (bilgisayar geçişi bu cihazla çalışır)
    if (c === "telefon") adim("telefon: Düzenleyici'ye kendini tanıttı", await p.bekle("V.cihazlar.some(function (x) { return x.id === baglanti.kimlik.id; })", 10000),
      await js("JSON.stringify({ hazir: sunucuAyarHazir, kimlik: baglanti.kimlik, cihaz: V.cihazlar.map(function (x) { return x.id; }) })").catch((h) => h.message));
    // 1) Elle yazılmış çekirdek senaryolar: üç genişlik (telefonda dar) × dört tema; hızlı kipte orta/dar × koyu
    // 2) Genel tarama: her bölüm / Düzenleyici bölümü / Ayarlar sekmesi; görünen her düğmeye basılır, açılan her pencere kapatılır
    // Genişlik/tema geçişleri, parçada o geçişin senaryosu olmasa da eski sırayla yapılır: akış tam turla aynı kalsın (geçişler sunucuya
    // ve telefon kaydına zaman tanıyor; atlanınca bilgisayar senaryoları cihazı görmüyordu)
    const genisler = c === "telefon" ? [GENIS.dar, GENIS.orta] : (HIZLI ? [GENIS.orta] : [GENIS.dar, GENIS.orta, GENIS.genis]);
    const temalar = HIZLI ? ["koyu"] : TEMALAR;
    for (const g of genisler) for (const t of temalar) {
      await genislikTema(g, t);
      for (const b of birimler) {
        if (b.tara || b.g !== g || b.t !== t) continue;
        const s = b.s, yer = `${s.ad} · ${g[0]}px · ${t}`;
        ilerleme(`[${plan.yapilan + 1}/${plan.birimler.length}] ${c} · ${yer}`);
        sonuc.sayac.senaryo++;
        try { const r = await s.calis(module.exports, yer, g); if (r !== undefined) adim(`${c} ${yer}`, r === true, r === true ? "" : r); }
        catch (h) { adim(`${c} ${yer}`, false, h.message); }
        await katmanKapat(yer, "vazgec");
        plan.yapilan++;
        if (!(await saglik(yer))) { if (!(await cihazHazirla(c, g[0], g[1]))) return; await genislikTema(g, t); }
      }
    }
    if (!birimler.some((b) => b.tara)) continue;
    ilerleme(`[${plan.yapilan + 1}/${plan.birimler.length}] ${c} · genel tarama`);
    await genislikTema(g0, "koyu");
    try { await tara(module.exports, c, async () => cihazHazirla(c, g0[0], g0[1])); } catch (h) { adim(c + ": tarama", false, h.stack || h.message); }
    plan.yapilan++;
  }
}
function session_kur() {
  const { session } = require("electron");
  session.defaultSession.on("will-download", (o) => o.preventDefault());
}

{
  uygulamaKur().then(async () => {
    // Süre sınırı (25 dk; tiklama-denetim.mjs pencereyi 26,6 dk'da kapatır): dolarsa koşmayan birim sayısı sonuca yazılır, denetim "BİTMEDİ" der
    const z = setTimeout(() => { sonuc.hata = "zaman aşımı (25 dk)"; bitir(); }, 1500000);
    try { await calis(); } catch (h) { sonuc.hata = String(h && h.stack || h); }
    clearTimeout(z);
    bitir();
  });
}
function bitir() {
  if (sonuc.plan) sonuc.plan.kalan = plan.birimler.slice(plan.yapilan).reduce((x, b) => { if (b.tara) x.tarama.push(b.c); else x.senaryo++; return x; }, { senaryo: 0, tarama: [] });
  try { fs.writeFileSync(CIKTI, JSON.stringify(sonuc)); } catch { /* tiklama-denetim "sonuç yok" der */ }
  app.exit(0);
}
