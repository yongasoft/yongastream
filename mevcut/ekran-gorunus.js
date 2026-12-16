// yongastream: yayın ekranlarının ORTAK görünüşü (O10). Yayın listesi ve sonraki ekranlar (bilgi bandı, ilerleme çubuğu…) bunu kullanır.
// Ayarın doğrulanması sunucuda (sunucu/ekran-gorunus.js); burada sadece çizilir. Kullanıcıdan gelen yazı her zaman textContent ile girer.
//
// Kullanım (ekran sayfasında, canli.js'ten sonra):
//   <div class="yg-alan"><div class="yg-kutu"> <div class="yg-baslik"></div> …ekranın kendi içeriği… </div></div>
//   yongaGorunus(alan, kutu, gorunus)      → zemin, yazı rengi/konturu/gölgesi, yazı tipi/boyu, hizalama, ekrandaki yer
//   yongaBaslik(baslikKutusu, gorunus)     → başlık yazısı + başlığı taşıyan görsel (solda / üstte / arkada)
//   yongaOnizleme(tip, islev)             → ?deneme=1 iken bilgisayardaki ayar panelinden (aynı adres) gelen görünüşü dinler
(function () {
  var TIP = {
    sistem: '"Segoe UI", system-ui, Arial, sans-serif',
    kalin: '"Arial Black", "Segoe UI Black", Impact, sans-serif',
    yuvarlak: '"Trebuchet MS", "Segoe UI", sans-serif',
    serif: 'Georgia, "Times New Roman", serif',
    daktilo: 'Consolas, "Courier New", monospace',
    el: '"Segoe Print", "Comic Sans MS", cursive'
  };
  var YATAY = { sol: "flex-start", orta: "center", sag: "flex-end" }, DIKEY = { ust: "flex-start", orta: "center", alt: "flex-end" };
  var RESIM = /^data:image\/(png|jpeg|webp|gif);base64,/;

  function renk(v, d) { return typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v : d; }
  function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return "rgba(" + (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")"; }
  // Dış çizgi (kontur): her yöne sıfır bulanıklıklı gölge. text-stroke'tan farkı: harfin içine taşmaz, OBS'in eski tarayıcısında da çalışır
  function golgeler(g) {
    var l = [], w = Math.max(0, Math.min(8, +g.kontur || 0)), r = renk(g.konturRenk, "#000000");
    if (w > 0) {
      var adim = w > 3 ? 15 : 30;
      for (var a = 0; a < 360; a += adim) {
        var x = Math.cos(a * Math.PI / 180) * w, y = Math.sin(a * Math.PI / 180) * w;
        l.push(x.toFixed(2) + "px " + y.toFixed(2) + "px 0 " + r);
      }
    }
    if (g.golge !== false) l.push("0 .06em .18em rgba(0,0,0,.55)");
    return l.length ? l.join(",") : "none";
  }

  window.yongaGorunus = function (alan, kutu, g) {
    g = g || {};
    var s = kutu.style;
    s.setProperty("--yg-yazi", renk(g.yaziRenk, "#ffffff"));
    s.setProperty("--yg-golge", golgeler(g));
    s.setProperty("--yg-tip", TIP[g.yaziTipi] || TIP.sistem);
    s.setProperty("--yg-boy", Math.max(14, Math.min(120, +g.yaziBoyu || 36)) + "px");
    s.setProperty("--yg-hiza", ({ sol: "left", orta: "center", sag: "right" })[g.hizala] || "left");
    kutu.classList.toggle("yg-hiza-orta", g.hizala === "orta"); kutu.classList.toggle("yg-hiza-sag", g.hizala === "sag");
    var zemin = g.zemin === "resim" && RESIM.test(g.zeminResim || "") ? "resim" : g.zemin === "yok" ? "yok" : "renk";
    var saydam = Math.max(0, Math.min(100, g.zeminSaydam == null ? 80 : +g.zeminSaydam)) / 100;
    s.backgroundColor = zemin === "renk" ? rgba(renk(g.zeminRenk, "#101418"), saydam) : "transparent";
    s.backgroundImage = zemin === "resim" ? 'url("' + g.zeminResim + '")' : "none";
    kutu.classList.toggle("yg-zeminli", zemin !== "yok");
    kutu.classList.toggle("yg-koseli", g.kose === false);
    var k = String(g.konum || "sol-ust"), yatay = /^sol/.test(k) ? "sol" : /^sag/.test(k) ? "sag" : "orta";
    var dikey = /ust$/.test(k) ? "ust" : /alt$/.test(k) ? "alt" : "orta";
    alan.style.justifyContent = YATAY[yatay]; alan.style.alignItems = DIKEY[dikey];
  };

  window.yongaBaslik = function (kap, g) {
    g = g || {};
    var yazi = String(g.baslik || "").slice(0, 80), res = RESIM.test(g.baslikResim || "") ? g.baslikResim : "";
    var yer = ["sol", "ust", "arka"].indexOf(g.baslikResimYer) >= 0 ? g.baslikResimYer : "sol";
    var goster = g.baslikGoster !== false && (yazi || res);
    kap.textContent = "";
    kap.className = "yg-baslik" + (res ? " yg-resim-" + yer : "");
    kap.style.display = goster ? "" : "none";
    kap.style.backgroundImage = res && yer === "arka" ? 'url("' + res + '")' : "none";
    if (!goster) return;
    if (res && yer !== "arka") { var i = document.createElement("img"); i.className = "yg-baslik-resim"; i.alt = ""; i.src = res; kap.appendChild(i); }
    if (yazi) { var b = document.createElement("span"); b.className = "yg-baslik-yazi"; b.textContent = yazi; kap.appendChild(b); }
  };

  // Canlı önizleme: bilgisayardaki ayar paneli bu sayfayı ?deneme=1 ile çerçevede açar ve görünüşü postMessage ile yollar
  // (resim adrese sığmaz). Sadece aynı adresten gelen mesaj kabul edilir.
  window.yongaOnizleme = function (tip, islev) {
    if (!/[?&]deneme=1/.test(location.search)) return false;
    window.addEventListener("message", function (e) {
      if (e.origin !== location.origin || !e.data || e.data.tip !== tip) return;
      islev(e.data);
    });
    return true;
  };
})();
