// Türkmorfizm · motifler.js · Türk esinli dijital motif takımı ve kaya resimleri
"use strict";
// =====================================================================
// Kaynak: Türk görsel mirasının (bozkır, tamga, Selçuklu, Osmanlı, halı-kilim, Kırım) motifleri; hepsi OLDUĞU GİBİ KOPYA DEĞİL,
// dijitalleştirilmiş modern varyasyon: simge ızgarası (24×24, çizim 2…22, tek çizgi kalınlığı 2, açılar 45°/90°, uçlar ve merkezler tam birimde; P3 dijital göz: yıldız, çintemani, lale, servi düzeltildi), currentColor,
// her temada çalışır. Anlam iddiası arayüze yazılmaz; ad ve köken (kok) sadece vitrinde/Rehber'de gösterilir.
// Kullanım: motif(ad) → svg (simge gibi), kayaResmi(ad) → svg.bos-kaya (boş ekran çizimi).
// Bir ekranda tek güçlü motif: motifler ayraç, köşe süsü, rozet, logo yardımcısı, boş ekran olarak tek tek kullanılır, üst üste konmaz.
// =====================================================================
var MOTIF = {
  // ---- Bozkır ----
  tunduk: { ad: "Tündük / Şanırak", kok: "Kazak, Kırgız ve bütün bozkır: yurt kubbesinin tepe açıklığı", // dil-tr
    cizim: '<circle cx="12" cy="12" r="9"/><path d="M9 3.5v17M15 3.5v17M3.5 9h17M3.5 15h17"/>' },
  kocboynuzu: { ad: "Koçboynuzu", kok: "Kırgız-Kazak şırdak keçesi, Başkurt, Anadolu Yörük kilimi", // dil-tr
    cizim: '<path d="M12 21v-8M12 13L8 9H4V5h4v2M12 13l4-4h4V5h-4v2"/>' },
  ulzii: { ad: "Sonsuz düğüm (Ulzii)", kok: "Tuva, Altay, bozkır: 3×3 ızgarada kesintisiz şerit", // dil-tr
    cizim: '<path d="M12 3l9 9-9 9-9-9z"/><path d="M9 6l9 9M6 9l9 9M15 6l-9 9M18 9l-9 9"/>' },
  // ---- Tamga ve yazı (biçim esini; tamga harf değildir) ----
  tamga: { ad: "Oğuz boy tamgası esini", kok: "24 Oğuz boyu tamgaları (Kâşgarlı Mahmud, Reşîdüddin): mülkiyet ve aidiyet mührü", // dil-tr
    cizim: '<path d="M12 21V3M6 15l6-6 6 6M6 21l6-6 6 6"/>' },
  tarak: { ad: "Tarak tamga esini", kok: "Kırım Tatarları, Altın Orda mirası (15. yy Giray sikkeleri)", // dil-tr
    cizim: '<path d="M5 3v8h14V3M12 3v18M8 21h8"/>' },
  koz: { ad: "Köz (çift daire) tamgası", kok: "Kazak Orta Cüz, Argın boyu", // dil-tr
    cizim: '<circle cx="7.5" cy="12" r="4.5"/><circle cx="16.5" cy="12" r="4.5"/>' },
  orhun: { ad: "Orhun harf geometrisi", kok: "Eski Türk (Orhun-Yenisey) yazısı, 6.–10. yy: köşeli 45°/90° çizgi karakteri", // dil-tr
    cizim: '<path d="M7 3v18M7 12l9-9M7 12l9 9"/>' },
  // ---- Selçuklu ----
  yildiz: { ad: "Sekiz köşeli Selçuklu yıldızı", kok: "Türkistan yıldızı, Anadolu Selçuklu (taş, çini, kündekâri)", // dil-tr
    cizim: '<rect x="5" y="5" width="14" height="14"/><path d="M12 2l10 10-10 10L2 12z"/>' },
  kundekari: { ad: "Kündekâri", kok: "Selçuklu ahşap işçiliği: çivisiz geçme sekizgen ve yıldız bloklar", // dil-tr
    cizim: '<path d="M9 3h6l6 6v6l-6 6H9l-6-6V9z"/><path d="M12 8l4 4-4 4-4-4z"/>' },
  mukarnas: { ad: "Mukarnas", kok: "Selçuklu ve Osmanlı mimarisi: basamaklı kovuk dizisi", // dil-tr
    cizim: '<path d="M3 21v-6h6V9h6v6h6v6M9 9V3h6v6"/>' },
  // ---- Halı, kilim, keçe ----
  gol: { ad: "Türkmen halı gölü", kok: "Türkmen halıları (Teke, Yomut, Salor, Ersarı, Sarık)", // dil-tr
    cizim: '<path d="M8 4h8l6 6v4l-6 6H8l-6-6v-4z"/><path d="M12 7l5 5-5 5-5-5zM12 7v10M7 12h10"/>' },
  goz: { ad: "Göz (nazarlık)", kok: "Anadolu kilim dili (sözlü gelenek)", // dil-tr
    cizim: '<path d="M12 3l9 9-9 9-9-9z"/><path d="M12 8l4 4-4 4-4-4z"/>' },
  suyolu: { ad: "Su yolu", kok: "Anadolu kilim ve çuval kenar suyu", // dil-tr
    cizim: '<path d="M2 15l5-5 5 5 5-5 5 5"/>' },
  // ---- Saray ve nakış ----
  cintemani: { ad: "Çintemani", kok: "Klasik Osmanlı sarayı (İznik çinisi, Topkapı kaftanları)", // dil-tr
    cizim: '<circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="7" r="2.5"/><circle cx="12" cy="13" r="2.5"/><path d="M3 21l3-3 3 3 3-3 3 3 3-3 3 3"/>' },
  lale: { ad: "Lale", kok: "Klasik Osmanlı (İznik çinisi, tezhip), Kırım örnek", // dil-tr
    cizim: '<path d="M12 21v-9M12 12L7 7V3l5 5 5-5v4z"/>' },
  servi: { ad: "Servi", kok: "Kırım Tatar örnek sistemi (UNESCO 2021), Osmanlı çinisi", // dil-tr
    cizim: '<path d="M12 2l4 4h-2l4 4h-2l4 4H4l4-4H6l4-4H8zM12 14v7"/>' }
};
var MOTIF_SIRA = ["tunduk", "kocboynuzu", "ulzii", "tamga", "tarak", "koz", "orhun", "yildiz", "kundekari", "mukarnas", "gol", "goz", "suyolu", "cintemani", "lale", "servi"];
function motif(ad) {
  var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor");
  s.setAttribute("stroke-width", "2"); s.setAttribute("stroke-linecap", "square"); s.setAttribute("stroke-linejoin", "miter");
  s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "p-motif");
  s.innerHTML = (MOTIF[ad] || MOTIF.yildiz).cizim; // sadece sabit, bizim yazdığımız çizimler
  return s;
}

// Sayfa deseni (P3): motif takımından tekrarlanan maske karosu. "tema" (temanın çini deseni) ya da "yok" ise null.
// Dönen değer CSS url(...): .desenli öğesine --desen-cini olarak verilir (rengi/opaklığı temadan; desen kapalıysa hiç çizilmez).
// Sunucu aynı adları kabul eder (sunucu/komutlar.js SAYFA_DESENLERI): yeni motif eklenince orası da güncellenir.
var SAYFA_DESENLERI = ["tema", "yok"].concat(MOTIF_SIRA);
function motifDesen(ad) {
  if (!MOTIF[ad]) return null;
  var svg = "<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 48 48' fill='none' stroke='black' stroke-width='1.5' stroke-linecap='square' stroke-linejoin='miter'>" +
    "<g transform='translate(12 12)'>" + MOTIF[ad].cizim.replace(/"/g, "'") + "</g></svg>";
  return 'url("data:image/svg+xml;utf8,' + encodeURIComponent(svg) + '")';
}

// ---- Bayraklar (DL, 14.12): dil seçeneklerinin yanında. Emoji bayrak kullanılmaz (Windows iki harf çizer). Dil koduna bağlı;
// tanımı olmayan dil bayraksız görünür (bayrak(kod) → null). Tuval 30×20, sadeleştirilmiş düz çizim (arma ve ince ayrıntı yok).
// Renkler sınıftan (.p-bayrak .by-*; değerleri turkmorfizm.css --bayrak-*): ulusal renkler temaya göre değişmez.
var BAYRAK = {
  tr: '<rect class="by-k" width="30" height="20"/><circle class="by-b" cx="11" cy="10" r="5"/><circle class="by-k" cx="12.25" cy="10" r="4"/>' +
    '<path class="by-b" d="M14.3 10L15.89 9.48 15.89 7.81 16.87 9.16 18.46 8.65 17.48 10 18.46 11.35 16.87 10.84 15.89 12.19 15.89 10.52z"/>',
  en: '<rect class="by-l" width="30" height="20"/><path class="by-bc" stroke-width="4" d="M0 0L30 20M30 0L0 20"/><path class="by-kc" stroke-width="1.4" d="M0 0L30 20M30 0L0 20"/>' +
    '<path class="by-b" d="M12 0h6v7h12v6H18v7h-6v-7H0V7h12z"/><path class="by-k" d="M13.2 0h3.6v8.2H30v3.6H16.8V20h-3.6v-8.2H0V8.2h13.2z"/>',
  es: '<rect class="by-k" width="30" height="20"/><rect class="by-a" y="5" width="30" height="10"/>',
  "pt-br": '<rect class="by-y" width="30" height="20"/><path class="by-a" d="M15 2.5L27 10 15 17.5 3 10z"/><circle class="by-l" cx="15" cy="10" r="4.2"/>',
  de: '<rect class="by-s" width="30" height="6.67"/><rect class="by-k" y="6.67" width="30" height="6.66"/><rect class="by-a" y="13.33" width="30" height="6.67"/>',
  fr: '<rect class="by-m" width="10" height="20"/><rect class="by-b" x="10" width="10" height="20"/><rect class="by-k" x="20" width="10" height="20"/>',
  ru: '<rect class="by-b" width="30" height="6.67"/><rect class="by-m" y="6.67" width="30" height="6.66"/><rect class="by-k" y="13.33" width="30" height="6.67"/>',
  ja: '<rect class="by-b" width="30" height="20"/><circle class="by-k" cx="15" cy="10" r="6"/>',
  id: '<rect class="by-k" width="30" height="10"/><rect class="by-b" y="10" width="30" height="10"/>'
};
function bayrak(kod) {
  var c = typeof kod === "string" && Object.prototype.hasOwnProperty.call(BAYRAK, kod) ? BAYRAK[kod] : null;
  if (!c) return null;
  var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 30 20"); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false");
  s.setAttribute("class", "p-bayrak"); s.setAttribute("data-bayrak", kod);
  s.innerHTML = c; // sadece sabit, bizim yazdığımız çizimler
  return s;
}

// ---- Kaya resimleri (boş ekran): Saymalıtaş, Tamgalı, Gobustan ve Doğu Anadolu petroglifleri esini; tek çizgi, her bölüme ayrı ----
// Tuval 120×80, yer çizgisi y=72. Dijitale uyarlanmış tek çizgi dili (P3, karar 8.12): 2 birimlik ızgara, bacaklar dik ve eşit aralıklı çiftler,
// boyun/kol/kanat 45°, eğriler sadece daire yayı (gövde tek yay, boynuz/kuyruk yay), simetrik figürler ekseninde; el çizimi pürüz yok.
var KAYA = {
  keci: { ad: "Dağ keçisi", kok: "Saymalıtaş, Borluk Vadisi (çizimlerin çoğu dağ keçisi)", // dil-tr
    cizim: '<path d="M36 46A60 60 0 0 1 76 46M36 46L30 40M40 45V68M48 43V68M68 44V68M76 46V68M76 46L84 38H92M84 38A16 16 0 0 0 68 22A6 6 0 0 0 64 28"/>' },
  geyik: { ad: "Geyik", kok: "Altay, Kağızman Geyikli Tepe, Pazırık", // dil-tr
    cizim: '<path d="M36 46A60 60 0 0 1 76 46M36 46L30 40M40 45V68M48 43V68M68 44V68M76 46V68M76 46L84 38H92M84 38V18M84 30L90 24M84 26L78 20M84 18L88 14M84 18L80 14"/>' },
  atli: { ad: "Atlı", kok: "Tamgalı: sancak taşıyan süvari", // dil-tr
    cizim: '<path d="M36 46A60 60 0 0 1 76 46M36 46A10 10 0 0 0 28 58M40 45V68M48 43V68M68 44V68M76 46V68M76 46L86 36L94 44M86 36V32M56 44V30M56 36L64 28M64 40V10M64 10L72 18H64"/><circle cx="56" cy="24" r="4"/>' },
  kurt: { ad: "Kurt", kok: "Tamgalı ve bozkır kaya resimleri: kurt başlı sancak", // dil-tr
    cizim: '<path d="M36 46A60 60 0 0 1 76 46M36 46A12 12 0 0 1 24 58M40 45V68M48 43V68M68 44V68M76 46V68M76 46L82 40H94M82 40V34L88 40"/>' },
  kartal: { ad: "Kartal", kok: "Bozkır kaya resimleri, Pazırık grifonunun kartal yanı", // dil-tr
    cizim: '<path d="M60 28V58M60 34H24L32 42H60M60 34H96L88 42H60M60 58L52 66H68ZM64 22L70 24L64 26"/><circle cx="60" cy="24" r="4"/>' },
  gunes: { ad: "Güneş başlı insan", kok: "Saymalıtaş ve Tamgalı: güneş başlı figürler", // dil-tr
    cizim: '<path d="M60 9V5M60 39V29M47 22H43M77 22H73M51 13L48 10M69 13L72 10M60 29V54M60 38L48 26M60 38L72 26M60 54L52 62V70M60 54L68 62V70"/><circle cx="60" cy="22" r="7"/>' },
  deve: { ad: "Deve", kok: "Bozkır ve İpek Yolu kaya resimleri; Kerey boyu çift hörgüç", // dil-tr
    cizim: '<path d="M36 48A6 6 0 0 1 48 48A6 6 0 0 1 60 48H76M36 48L32 54M40 48V68M48 48V68M68 48V68M76 48V68M76 48L84 40V32H92"/>' },
  at: { ad: "At", kok: "Altay ve Gobustan kaya resimleri, Pazırık atları", // dil-tr
    cizim: '<path d="M36 46A60 60 0 0 1 76 46M36 46A10 10 0 0 0 28 58M40 45V68M48 43V68M68 44V68M76 46V68M76 46L86 36L94 44M86 36V32"/>' }
};
var KAYA_SIRA = ["keci", "geyik", "atli", "kurt", "kartal", "gunes", "deve", "at"];
// Boş ekranın simgesinden çizim: her bölüm kendi hayvanıyla gelir; bilinmeyen simge adı sabit bir çizime düşer (her açılışta aynı)
var KAYA_SIMGE = { izgara: "keci", kartlar: "keci", yildiz: "keci", klavye: "atli", klasor: "atli", katman: "geyik", kamera: "kartal", ekran: "kartal",
  uyari: "kurt", ses: "deve", cubuk: "deve", kronometre: "gunes", oynat: "gunes", liste: "at", bant: "at", kaydirici: "at", telefon: "atli", tablet: "atli", kalp: "geyik", ara: "kurt" };
function kayaResmi(ad, simgeAdi) {
  if (!KAYA[ad]) {
    ad = KAYA_SIMGE[simgeAdi];
    if (!ad) { var t = 0, s0 = String(simgeAdi || ""); for (var i = 0; i < s0.length; i++) t = (t * 31 + s0.charCodeAt(i)) % 997; ad = KAYA_SIRA[t % KAYA_SIRA.length]; }
  }
  var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 120 80"); s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor");
  s.setAttribute("stroke-width", "2.4"); s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round");
  s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false"); s.setAttribute("class", "bos-kaya"); s.setAttribute("data-kaya", ad);
  s.innerHTML = KAYA[ad].cizim + '<path d="M14 72H52M62 72H106" stroke-width="1.6"/>'; // yer çizgisi: ortada aralık
  return s;
}
