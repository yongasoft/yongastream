// Tepsideki "Tamamen kapat" (kart YD E3): yayın sürüyorsa önce sorar. Varsayılan ve Esc "Vazgeç"tir. Yayın yoksa ya da durum
// okunamıyorsa sormadan kapatır. Sadece bu düğmenin yolundadır: Windows kapanırken bir şey sorulmaz, kapanış bekletilmez.
// o: { dialog, T, ad, yayin() → { obs, coklu } (söz), kapat() }
export function kapatOnayKur(o) {
  let soruluyor = false;
  return async function kapatIste() {
    if (soruluyor) return;
    soruluyor = true;
    try {
      let y = null; try { y = await o.yayin(); } catch { /* okunamıyor: sorulmaz */ }
      if (y && (y.obs || y.coklu)) {
        const r = await o.dialog.showMessageBox({ type: "warning", title: o.ad, noLink: true, buttons: [o.T("masaustu.vazgec"), o.T("masaustu.kapat")], defaultId: 0, cancelId: 0,
          message: o.T("masaustu.yayindasin"), detail: o.T(y.coklu ? "masaustu.yayindaKapatCoklu" : "masaustu.yayindaKapatObs") });
        if (r.response !== 1) return;
      }
      o.kapat();
    } finally { soruluyor = false; }
  };
}
