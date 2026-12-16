// yongastream: OBS'teki ekran sayfasını (tarayıcı kaynağı) bilgisayardaki sunucuya bağlar.
// Ayarlar (başlık, süre, renk, hesaplar…) değişince sayfa yenilenmeden güncellenir.
// Sadece sayfa sunucudan açıldıysa ve adreste ?ekran=… varsa çalışır; dosyadan açılan eski kurulum etkilenmez.
window.yongaCanli = function (ozellik) {
  if (!/^https?:$/.test(location.protocol)) return false;
  var yuklenme = Date.now();
  var ws = null, bekleme = 1000;
  function baglan() {
    try { ws = new WebSocket((location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/ws"); }
    catch (e) { return setTimeout(baglan, bekleme); }
    ws.onopen = function () { bekleme = 1000; ws.send(JSON.stringify({ tip: "merhaba", rol: "ekran" })); if (ozellik.baglaninca) ozellik.baglaninca(); };
    ws.onmessage = function (e) {
      var m; try { m = JSON.parse(e.data); } catch (x) { return; }
      // Sayfa yüklendikten sonra program güncellendiyse (yeni görünüm/kod) sayfa kendini yeniler
      if (m.tip === "ayarlar" && m.ekranKod && m.ekranKod > yuklenme + 2000) { location.reload(); return; }
      if (m.tip === "ayarlar" && m.V && m.V.ekranlar && ozellik.ayarlar) ozellik.ayarlar(m.V.ekranlar);
      if (m.tip === "ekranKomut" && ozellik.komut) ozellik.komut(m.tur, m.veri || {});
    };
    // Sunucu kapanırsa birkaç saniyede bir yeniden dener; ekran son haliyle durmaya devam eder
    ws.onclose = function () { setTimeout(baglan, bekleme); bekleme = Math.min(bekleme * 1.6, 10000); };
  }
  baglan();
  // Sunucuya kısa bilgi gönderir (ör. sayacın kalan süresi); bağlı değilse sessizce atlanır
  window.yongaBildir = function (m) { try { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); } catch (e) {} };
  return true;
};

// Bu ekran OBS'te yayında mı (I9): OBS tarayıcı kaynağının resmi olayı obsSourceActiveChanged. null = henüz bilinmiyor.
// Ekran sesleri sadece kaynak yayındayken çalar; OBS dışında (tarayıcı önizlemesi, window.obsstudio yok) her zaman çalar.
// OBS'te olay gelene kadar ses çalmaz: arka planda açık tutulan ekranın sesi Masaüstü Ses ile yayına gitmesin.
window.yongaYayin = null;
window.addEventListener("obsSourceActiveChanged", function (e) { window.yongaYayin = !!(e && e.detail && e.detail.active); });
window.yongaSesCalabilir = function () { return !window.obsstudio || window.yongaYayin === true; };

// Zil sesleri (yongastream'deki "Sesi dene" ile aynı)
window.yongaZil = function (z) {
  if (!window.yongaSesCalabilir()) return;
  z = z || { tur: "ikiTon" };
  if (z.tur === "ozel") { if (z.veri) try { new Audio(z.veri).play().catch(function () {}); } catch (e) {} return; }
  try {
    var C = window.AudioContext || window.webkitAudioContext, ctx = new C();
    var notalar = { ikiTon: [[880, 0], [1320, .18]], tekBip: [[1000, 0]], ucTon: [[784, 0], [988, .16], [1319, .32]], gong: [[220, 0], [330, 0], [440, 0]] }[z.tur] || [[880, 0], [1320, .18]];
    var uzun = z.tur === "gong" ? 2.2 : .6;
    notalar.forEach(function (n) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = z.tur === "gong" ? "triangle" : "sine"; o.frequency.value = n[0];
      g.gain.setValueAtTime(0.0001, ctx.currentTime + n[1]);
      g.gain.exponentialRampToValueAtTime(z.tur === "gong" ? 0.25 : 0.35, ctx.currentTime + n[1] + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + n[1] + uzun);
      o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + n[1]); o.stop(ctx.currentTime + n[1] + uzun + 0.05);
    });
  } catch (e) {}
};
