// yongastream · simgeler.js · Çizgi simgeler
"use strict";
// =====================================================================
// 1) SİMGELER (çizgi simgeler, harici dosya yok). Izgara (Türkmorfizm, BENIOKU): 24×24 tuval, 2 birim güvenli kenar (çizim 2…22),
//    tek çizgi kalınlığı 2, açılar 45°/90°; daire çapı 20, kare 18×18, dikdörtgen 20×16. Yeni simge vitrinde ölçülür (getBBox 2…22).
// =====================================================================
var SIMGE = {
  pencereBuyut: '<rect x="5" y="5" width="14" height="14" rx="1"/>',
  pencereGeri: '<rect x="5" y="8" width="11" height="11" rx="1"/><path d="M8 5h10a1 1 0 0 1 1 1v10"/>',
  izgara: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  ekran: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  bocek: '<path d="M8 8a4 4 0 0 1 8 0v1H8z"/><rect x="7" y="9" width="10" height="11" rx="5"/><path d="M3 13h4M17 13h4M4 6l3 3M20 6l-3 3M4 20l3-3M20 20l-3-3M12 9v11"/>',
  ayar: '<g transform="matrix(.909 0 0 .909 1.09 1.09)"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></g>',
  kur: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  katman: '<path class="s-durum" d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  kilitAcik: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>',
  // Göz (göster/gizle, 13.12-f3a): Türkmorfizm göz motifinden (motifler.js goz, iç içe elmas) yatık hâli; koruma işareti dik elmastır.
  // Kapalı hâli öbür kapalılar gibi aynı çapraz çizgi (M3 3l18 18).
  gozKapali: '<path d="M3 12l9-6.5 9 6.5-9 6.5z"/><path d="M8 12l4-2.9 4 2.9-4 2.9z"/><path d="M3 3l18 18"/>',
  yukari: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  geri: '<path d="M15 18l-6-6 6-6"/>',
  ileri: '<path d="M9 18l6-6-6-6"/>',
  asagi: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  // Sohbet (PB): konuşma balonu, içinde iki satır; çerçeve 3…21 × 4…21
  sohbet: '<path d="M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-9l-5 4v-4H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M7 9h10M7 13h6"/>',
  rehber: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.8"/><path d="M12 17.2v.1"/>',
  tamekran: '<path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4"/>',
  tamekrancik: '<path d="M9 4v4a1 1 0 0 1-1 1H4M20 9h-4a1 1 0 0 1-1-1V4M15 20v-4a1 1 0 0 1 1-1h4M4 15h4a1 1 0 0 1 1 1v4"/>',
  yukle: '<path d="M12 15V4M7.5 8.5L12 4l4.5 4.5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  // İşaret parmağı eli (canlı gösterimin sahte eli, Parca.gosterim): kapalı ve dolgulu çizilir (dolguyu gosterim.css jetondan verir);
  // parmağın ucu (9.5, 3) basılan nokta. Parmak araları çizgi, başparmak solda.
  isaretParmak: '<path d="M8 15V4.5a1.5 1.5 0 0 1 3 0V11V9.5a1.5 1.5 0 0 1 3 0V11V10.5a1.5 1.5 0 0 1 3 0V12V11.5a1.5 1.5 0 0 1 3 0V16a6 6 0 0 1-6 6h-1.5a5.5 5.5 0 0 1-4.4-2.2L3.4 16.3a1.5 1.5 0 0 1 2.3-1.9L8 16.5z"/>',
  el: '<g transform="matrix(1.000 0 0 1.000 0.45 0.00)"><path d="M8 13V6a1.5 1.5 0 0 1 3 0v5M11 10.5V4.5a1.5 1.5 0 0 1 3 0v6M14 10.5V6a1.5 1.5 0 0 1 3 0v6.5a7.5 7.5 0 0 1-7.5 7.5h-.4a6 6 0 0 1-4.7-2.3L2.8 15.6a1.5 1.5 0 0 1 2.3-1.9L8 16"/></g>',
  kronometre: '<g transform="matrix(0.973 0 0 0.973 0.32 0.57)" stroke-width="2.055"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2.5M9.5 2.5h5M12 2.5V6"/></g>',
  oynat: '<path d="M9 5v14l7-7z"/>',
  durdur: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  duraklat: '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>',
  sonraki: '<path d="M6 5v14l7-7z"/><path d="M17 5v14"/>',
  onceki: '<path d="M18 5v14l-7-7z"/><path d="M7 5v14"/>',
  kalem: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
  oyun: '<rect x="3" y="7" width="18" height="10" rx="5"/><path d="M7.5 10.5v3M6 12h3"/><circle cx="15.5" cy="11" r="0.9"/><circle cx="17.5" cy="13.5" r="0.9"/>',
  kahve: '<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M8 3v3M12 3v3"/>',
  baslat: '<circle cx="12" cy="12" r="9"/><path d="M10 8v8l4-4z"/>',
  gecis: '<path d="M4 7h13l-3-3M20 17H7l3 3"/>',
  uyari: '<g transform="matrix(0.900 0 0 0.900 1.20 1.20)" stroke-width="2.222"><path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/></g>',
  mikrofon: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  ses: '<g transform="matrix(1.000 0 0 1.000 -0.48 0.00)"><path d="M4 9h4l4-4v14l-4-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></g>',
  canli: '<g transform="matrix(0.913 0 0 0.913 1.05 1.05)" stroke-width="2.191"><circle class="s-durum" cx="12" cy="12" r="2.5"/><path class="s-durum-ic" d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4"/><path d="M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/></g>',
  kayit: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/>',
  tekrar: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  goz: '<path d="M3 12l9-6.5 9 6.5-9 6.5z"/><path d="M8 12l4-2.9 4 2.9-4 2.9z"/>',
  kalp: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
  saat: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',
  arti: '<path d="M12 5v14M5 12h14"/>',
  eksi: '<path d="M5 12h14"/>',
  kamera: '<rect x="3" y="7" width="12" height="10" rx="2"/><path d="M15 12l5-5v10z"/>',
  yildiz: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  sayfa: '<path d="M9 6l6 6-6 6"/>',
  kilit: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  cop: '<path d="M4 7h16M9 7V4h6v3M6 7v13h12V7"/>',
  kapat: '<path d="M6 6l12 12M18 6L6 18"/>',
  sessiz: '<path d="M6 9h4l4-4v14l-4-4H6z"/>',
  mikser: '<path d="M6 4v16M12 4v16M18 4v16"/><rect x="3.5" y="13" width="5" height="3" rx="1"/><rect x="9.5" y="7" width="5" height="3" rx="1"/><rect x="15.5" y="11" width="5" height="3" rx="1"/>',
  tasi: '<circle cx="9" cy="6" r="0.9"/><circle cx="15" cy="6" r="0.9"/><circle cx="9" cy="12" r="0.9"/><circle cx="15" cy="12" r="0.9"/><circle cx="9" cy="18" r="0.9"/><circle cx="15" cy="18" r="0.9"/>',
  kartlar: '<rect x="7" y="4" width="10" height="16" rx="2"/><path d="M3 7v10M21 7v10"/>',
  topuz: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><path d="M12 3v3"/>',
  tekerlek: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="7" r="1.4"/><path d="M3.5 19.5l1.5-1.5M20.5 19.5L19 18"/>',
  dokunmatik: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 15h18M12 15v4"/>',
  kaydirici: '<rect x="9" y="3" width="6" height="18" rx="3"/><path d="M6.5 12h11"/>',
  bant: '<rect x="3" y="14" width="18" height="6" rx="2"/><path d="M6 17h7M16 17h2M4 9h9M16 9h4"/>',
  makas: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.6 7.6L20 19M8.6 16.4L20 5"/>',
  mikrofonKapali: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/><path d="M3 3l18 18"/>',
  sesKapali: '<path d="M4 9h4l4-4v14l-4-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M3 3l18 18"/>',
  klavye: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M6.5 10h1M11.5 10h1M16.5 10h1M8 14h8"/>',
  filtre: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
  fotograf: '<rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="12" cy="13.5" r="3.5"/><path d="M8 7l3-3h2l3 3"/>',
  cerceve: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 9v12"/>',
  telefon: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
  tablet: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M11 18h2"/>',
  fold: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 3v18"/>',
  kopyala: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  site: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z"/>',
  nota: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  klasor: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  // Kurulu program (başlık çubuklu pencere) ve dosya (köşesi kıvrık kâğıt): Başlat listesine ekleme düğmeleri (Z7 13.12 not 9c)
  program: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 9h20"/>',
  // Programdan simge al (pencerenin içindeki küçük kare = programın simgesi), öne/arkaya al (katman + ok), dışa aktar, resim yükle (13.12-f3a)
  programSimgesi: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 9h20"/><rect x="9" y="12" width="6" height="5" rx="1"/>',
  oneAl: '<path d="M12 14l9 3.5-9 3.5-9-3.5z"/><path d="M12 11V3M8 7l4-4 4 4"/>',
  arkayaAl: '<path d="M12 3l9 3.5-9 3.5-9-3.5z"/><path d="M12 13v8M8 17l4 4 4-4"/>',
  disaAktar: '<path d="M14 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8"/><path d="M10 12h11M17 8l4 4-4 4"/>',
  resimYukle: '<path d="M21 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8"/><path d="M3 17l5-5 4 4 3-3 6 6"/><path d="M18 10V3M15 6l3-3 3 3"/>',
  dosya: '<path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7z"/><path d="M14 2v5h5"/>',
  // Kısayol çekme (aşama 5): işi anlatan simgeler; programların araç simgeleri kopyalanmaz
  tasima: '<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>',
  secim: '<rect x="4" y="5" width="16" height="14" rx="2" stroke-dasharray="3 2.5"/>',
  kement: '<ellipse cx="13" cy="9" rx="8" ry="5"/><path d="M7.5 12.5c-1.5 1.5-1.5 3.5 0 4.5s1 3-1 4"/>',
  degnek: '<g transform="matrix(1.000 0 0 1.000 -0.50 0.00)"><path d="M4 20L14 10"/><path d="M17 3v4M15 5h4M20 10v3M18.5 11.5h3M11 3v2M10 4h2"/></g>',
  kirp: '<g transform="matrix(0.900 0 0 0.900 1.20 1.20)" stroke-width="2.222"><path d="M6 2v16h16"/><path d="M2 6h16v16"/></g>',
  damlalik: '<g transform="matrix(1.000 0 0 1.000 0.00 0.62)"><path d="M13 7l4 4M15 5l2-2a2.1 2.1 0 0 1 3 3l-2 2M14 8l-8 8-1.5 3.5L8 18l8-8"/></g>',
  yara: '<g transform="matrix(0.979 0 0 0.979 0.25 0.25)" stroke-width="2.043"><rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="M10.5 10.5h.01M13.5 13.5h.01M10.5 13.5h.01M13.5 10.5h.01"/></g>',
  firca: '<g transform="matrix(0.978 0 0 0.978 0.07 0.27)" stroke-width="2.045"><path d="M10 14L19 5a1.4 1.4 0 0 1 2 2l-9 9"/><path d="M8 14a3.5 3.5 0 0 0-3.5 3.5c0 1.5 0 2.5-1.5 3.5h3.5a5 5 0 0 0 5-5z"/></g>',
  damga: '<path d="M9 13V9a3 3 0 1 1 6 0v4"/><rect x="4" y="13" width="16" height="4" rx="1"/><path d="M6 21h12"/>',
  silgi: '<path d="M8 20h12"/><path d="M4.5 15.5l9-9a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L11 19H8z"/><path d="M9 11l5 5"/>',
  egim: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M8 5v14M12 9v6M16 11v2"/>',
  kova: '<g transform="matrix(1.000 0 0 1.000 -0.50 0.00)"><path d="M5 10l6-6 8 8-6 6a2 2 0 0 1-2.8 0L5 12.8a2 2 0 0 1 0-2.8z"/><path d="M5 11h14M20 15s1.5 2 1.5 3a1.5 1.5 0 0 1-3 0c0-1 1.5-3 1.5-3z"/></g>',
  yolKalemi: '<path d="M12 3l6 9-6 9-6-9z"/><path d="M12 3v8"/><circle cx="12" cy="12.5" r="1.5"/>',
  yazi: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
  sekil: '<rect x="3" y="3" width="10" height="10" rx="2"/><circle cx="16" cy="16" r="5"/>',
  dondur: '<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/>',
  yakinlastir: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M10.5 7.5v6M7.5 10.5h6"/>',
  uzaklastir: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M7.5 10.5h6"/>',
  fircaArti: '<g transform="matrix(0.947 0 0 0.947 0.16 0.63)" stroke-width="2.112"><circle cx="10" cy="13" r="7"/><path d="M19 3v6M16 6h6"/></g>',
  fircaEksi: '<g transform="matrix(1.000 0 0 1.000 -1.00 0.00)"><circle cx="10" cy="13" r="4"/><path d="M16 6h6"/></g>',
  sertlik: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>',
  varsayilanRenk: '<rect x="3" y="3" width="11" height="11" rx="2"/><rect x="10" y="10" width="11" height="11" rx="2"/>',
  renkDegis: '<g transform="matrix(0.947 0 0 0.947 0.16 0.63)" stroke-width="2.112"><rect x="3" y="10" width="11" height="11" rx="2"/><path d="M10 6h7a3 3 0 0 1 3 3v5M14 3l-3 3 3 3M17 11.5l3 3 2-2"/></g>',
  maske: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="12" cy="12" r="5"/>',
  cetvel: '<rect x="3" y="8" width="18" height="8" rx="2"/><path d="M7 8v3M10.5 8v4M14 8v3M17.5 8v4"/>',
  kilavuz: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M3 15h18" stroke-dasharray="3 2"/>',
  geri10: '<path d="M4 4v5h5"/><path d="M4.6 9A8 8 0 1 1 4 12"/><text x="12" y="15.4" text-anchor="middle" font-size="8" font-weight="700" fill="currentColor" stroke="none">10</text>',
  ileri10: '<path d="M20 4v5h-5"/><path d="M19.4 9A8 8 0 1 0 20 12"/><text x="12" y="15.4" text-anchor="middle" font-size="8" font-weight="700" fill="currentColor" stroke="none">10</text>',
  geriAl: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
  ileriAl: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>',
  yapistir: '<g transform="matrix(0.947 0 0 0.947 0.63 1.11)" stroke-width="2.112"><path d="M9 4H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2"/><rect x="9" y="2" width="6" height="4" rx="1"/></g>',
  donustur: '<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="3" y="3" width="4" height="4" rx="1"/><rect x="17" y="3" width="4" height="4" rx="1"/><rect x="3" y="17" width="4" height="4" rx="1"/><rect x="17" y="17" width="4" height="4" rx="1"/>',
  ters: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M12 7h4M12 11h6M12 15h5"/>',
  birlestir: '<path d="M6 3v6a6 6 0 0 0 6 6M18 3v6a6 6 0 0 1-6 6v6"/><path d="M9 18l3 3 3-3"/>',
  seviye: '<path d="M3 20h18"/><path d="M5 20v-4M9 20V9M13 20v-7M17 20V6"/>',
  egri: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M4 20c6 0 6-16 16-16"/>',
  zil: '<path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 1.5h-15z"/><path d="M10 21h4M12 3v2"/>',
  tamam: '<path d="M5 12l5 5 9-9"/>',
  // İlerleme çubuğu (yayın ekranındaki yatay çubuk)
  cubuk: '<rect x="3" y="9" width="18" height="6" rx="2"/><path d="M6 12h7"/>',
  liste: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="0.9"/><circle cx="4.5" cy="12" r="0.9"/><circle cx="4.5" cy="18" r="0.9"/>',
  kaydet: '<path d="M6 3h10l4 4v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/>'
};
// Tehlike simgeleri (1.23.0, 13.12 not 9b): silme simgesi her yerde tehlike renginde (svg.s-tehlike, --silme-simge-renk); ekran rengi vermez
var SIMGE_TEHLIKE = { cop: true };
var SIMGE_SECIM = ["oyun","kahve","baslat","gecis","uyari","mikrofon","ses","canli","kayit","tekrar","goz","kalp","saat","arti","eksi","kamera","yildiz","sayfa","ekran"];
function simge(ad) {
  var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor");
  s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round");
  s.setAttribute("aria-hidden", "true");
  s.setAttribute("class", SIMGE_TEHLIKE[ad] ? "s-simge s-tehlike" : "s-simge");
  s.innerHTML = SIMGE[ad] || SIMGE.yildiz; // sadece sabit, bizim yazdığımız simgeler
  // Küçültülerek ortalanmış çizimler (g transform="matrix(a …)"): çizgi a ile küçülmesin diye grup aynı kalınlığı a'ya böler
  s.querySelectorAll("g[transform^=matrix][stroke-width]").forEach(function (g) {
    var a = parseFloat(g.getAttribute("transform").slice(7)) || 1;
    g.removeAttribute("stroke-width"); g.style.strokeWidth = "calc(var(--simge-cizgi) * 1px / " + a + ")";
  });
  return s;
}
// Sayfadaki simge yer tutucuları (<i data-simge="ad">; eski yazım svg[data-simge] de) motorun simgesiyle değiştirilir: ekran dosyası elle SVG yazmaz
document.querySelectorAll("i[data-simge], svg[data-simge]").forEach(function (s) {
  var y = simge(s.dataset.simge); y.style.cssText = s.style.cssText; s.replaceWith(y);
});

// Küçük DOM yardımcısı: metin her zaman textContent ile girer (kod çalıştırılamaz)
function el(etiket, ozellik, cocuklar) {
  var e = document.createElement(etiket);
  if (ozellik) Object.keys(ozellik).forEach(function (k) {
    var v = ozellik[k];
    if (k === "metin") e.textContent = v;
    else if (k === "sinif") e.className = v;
    else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v);
    else if (k === "stil") e.style.cssText = v;
    else if (k === "yer") yerlestir(e, v);
    else if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v);
  });
  (cocuklar || []).forEach(function (c) { if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
  return e;
}
// Hesaplanan yer/ölçü (sürükleme, önizleme ölçeği, ızgara konumu) tek kapıdan: ekran satır içi stil yazmaz, nesne verir (TASARIM.md 7d yerlestir).
// Sayı → px (gecikme → ms); "" ya da null → temizler; "--ad" → değişken. Renk/ölçü JETONU buradan geçmez: sadece hesaplanan değer ve kullanıcının zemini.
var YER_ADLARI = { sol: "left", ust: "top", sag: "right", alt: "bottom", en: "width", boy: "height", boyAz: "minHeight",
  kaydir: "transform", zemin: "background", zeminYeri: "backgroundPosition", gecikme: "animationDelay", satirBoyu: "gridAutoRows" };
function yerlestir(e, o) {
  Object.keys(o || {}).forEach(function (k) {
    var v = o[k];
    if (v == null) v = "";
    else if (typeof v === "number") v = k === "gecikme" ? v + "ms" : v + "px";
    if (k.slice(0, 2) === "--") { if (v === "") e.style.removeProperty(k); else e.style.setProperty(k, v); }
    else if (YER_ADLARI[k]) e.style[YER_ADLARI[k]] = v;
  });
  return e;
}
// İskelet yükleme (TASARIM.md → Yükleniyor): içerik gelene kadar parlayan gri satırlar; ekran okuyucuya "etiket" söylenir
function iskelet(sayi, etiket) {
  var c = []; for (var i = 0; i < (sayi || 3); i++) c.push(el("span", { sinif: "iskelet satir-i" }));
  return el("div", { sinif: "iskelet-grup", role: "status", "aria-label": etiket || T("a.simgeler.yukleniyor") }, c);
}
var $ = function (id) { return document.getElementById(id); };
// Renk açık mı (üstüne koyu yazı mı gelmeli): renk kartları, düğme yazısı, tema rengi. "#rrggbb" bekler
function parlakMi(hex) {
  var n = parseInt((hex || "#000").slice(1), 16); // tasarim-istisna: hesaplanan ya da veri rengi
  return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 150;
}
