// OBS'teki ekran sayfası "yayında mıyım?" diye sorar (16.12). OBS tarayıcı kaynağına obsSourceActiveChanged olayını sadece durum DEĞİŞİNCE
// verir: zaten açık sahneye eklenen ya da yeniden yüklenen sayfa olayı hiç almaz ve sesi çıkmazdı. Sayfa bunu sadece ses çalacağı an ve
// durumu bilmiyorsa sorar (mevcut/canli.js yongaSesIcin). Adres sayfanın sözüdür: sadece OBS'teki kaynak adresleriyle karşılaştırılır,
// hiçbir yere istek atılmaz, kayda yazılmaz. Cevap: true / false; OBS bağlı değilse ya da kaynak bulunamazsa null (sayfa sessiz kalır).
const YOL = /^\/mevcut\/[a-z_]{1,40}\.html\?[A-Za-z0-9_=&%.-]{1,200}$/;
const ARA = 400; // ms: aynı sayfa daha sık soramaz

function yolu(adres) { try { const u = new URL(adres); return u.pathname + u.search; } catch { return ""; } }

export function ekranYayindaKur({ obs }) {
  const son = new WeakMap(); // bağlantı → son soru
  async function bul(yol) {
    if (!obs.bagli) return null;
    const { inputs } = await obs.obs.call("GetInputList", { inputKind: "browser_source" });
    let bulundu = false;
    for (const g of inputs) {
      try {
        const { inputSettings } = await obs.obs.call("GetInputSettings", { inputUuid: g.inputUuid });
        if (yolu(inputSettings.url) !== yol) continue;
        const { videoActive } = await obs.obs.call("GetSourceActive", { sourceUuid: g.inputUuid });
        if (videoActive) return true;
        bulundu = true;
      } catch { /* bu arada silinmiş kaynak */ }
    }
    return bulundu ? false : null;
  }
  return async function sor(ws, yol) {
    const simdi = Date.now();
    if (typeof yol !== "string" || !YOL.test(yol) || simdi - (son.get(ws) || 0) < ARA) return undefined;
    son.set(ws, simdi);
    try { return await bul(yol); } catch { return null; }
  };
}
