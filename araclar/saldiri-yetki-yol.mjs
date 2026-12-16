// Saldırı denemesi 58 (kart KU Parça 3): kilitli cihazın sahne şablonu işleri ve uyarısının dili, Sahip'in
// yol denetimi, "Aç" yolunun biçimi, ağdaki kısayol hedefinin simgesi, OBS adları. Yürütücü: saldiri-denemesi.mjs.
// Gömülü çerçevenin gezinmesi (K7 b) Electron ister: araclar/sohbet-pencere-dene.cjs.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { uyu, girisYap, yazanSahip, komut, istek, ayarKaydet, sunucuV, kopya, calis, deneme } from "./saldiri-ortak.mjs";
import { obsluDeneme } from "./saldiri-obs-kapisi.mjs";

export async function bolum58() {
if (!calis(58)) return;
const d = deneme(58, "Yetki ve yol küçük bulguları (KU 3): kilitli cihazda şablon, uyarının dili, yol denetimi, kısayol hedefi, OBS adları");

// ---- Yol denetimi (K2, K4): işlevler doğrudan
const { acilacakYolGecerli } = await import("../sunucu/program-yolu.js");
const { yeniYol } = await import("../sunucu/roller.js");
const kotu = ["::{20D04FE0-3AEA-1069-A2D8-08002B30309D}", "shell:::{20D04FE0-3AEA-1069-A2D8-08002B30309D}", "C:\\a.txt:gizli.exe", "klasor\\::{x}", "ms-settings:", "\\\\sunucu\\pay\\x.exe", "\\\\?\\C:\\x.exe"].filter((y) => acilacakYolGecerli(y));
d.kontrol("\"Aç\": kabuk nesnesi (::{…}), gizli akış, adres, ağ ve aygıt yolu reddedilir", !kotu.length, kotu.join(" | "));
const iyi = ["notepad", "notepad.exe", "C:\\Program Files\\A B\\x.exe", "D:\\", "C:/klasor/x.txt", "klasor\\x.exe", "C:\\%x\\y.exe"].filter((y) => !acilacakYolGecerli(y));
d.kontrol("Eskiden geçerli yalın ad, sürücülü ve göreli yol çalışmaya devam eder", !iyi.length, iyi.join(" | "));
const makro = (...adimlar) => ({ liste: [{ id: "m", adimlar }] });
const yon = (yol) => ({ tur: "voicemeeter", islem: "yon", kanal: "giris", no: 0, yol, mod: "degistir" }), ac = (yol) => ({ tur: "ac", yol }), sahip = { sifreli: true };
const { ISLEMLER } = await import("../sunucu/islemler.js");
d.kontrol("Voicemeeter yönlendirme adımının türü listede (deneme gerçek türü kullanıyor)", Object.hasOwn(ISLEMLER, yon("A1").tur));
d.kontrol("Sahip yeni Voicemeeter yönlendirmesi (A1) ekleyebilir: çıkış adı dosya sayılmaz", yeniYol(sahip, makro(), makro(yon("A1"))) === "");
d.kontrol("Eski tanımdaki çıkış adı \"Aç\" adımına izin olmaz", yeniYol(sahip, makro(yon("A1")), makro(ac("A1"))) !== "");
d.kontrol("Sahip yeni program, iç içe adımda program ve ses dosyası yolu ekleyemez; eski yol kalır",
  yeniYol(sahip, makro(), makro(ac("C:\\x.exe"))) !== "" && yeniYol(sahip, makro(), makro({ tur: "tekrar", adimlar: [ac("C:\\x.exe")] })) !== "" &&
  yeniYol(sahip, makro(), makro({ tur: "sesCal", yol: "C:\\x.mp3" })) !== "" && yeniYol(sahip, makro(ac("C:\\x.exe")), makro(ac("C:\\x.exe"))) === "");

// ---- Kısayol hedefi (K3): simgeyi veren işleve bu bilgisayarın kendi paylaşımına (\\localhost\C$) giden kısayol verilir; başka bilgisayara bağlanılmaz
const gecici = fs.mkdtempSync(path.join(os.tmpdir(), "yonga-ku3-"));
try {
  const asil = path.join(process.env.SystemRoot || "C:\\Windows", "System32", "notepad.exe"), ag = "\\\\localhost\\" + asil[0] + "$" + asil.slice(2);
  const { exeSimgesi } = await import("../sunucu/sistem-windows.js");
  const lnk = (ad, hedef) => { const y = path.join(gecici, ad);
    spawnSync("powershell", ["-NoProfile", "-Command", "$k=(New-Object -ComObject WScript.Shell).CreateShortcut($env:KU_LNK);$k.TargetPath=$env:KU_HEDEF;$k.Save()"], { env: { ...process.env, KU_LNK: y, KU_HEDEF: hedef }, windowsHide: true }); return y; };
  const yerel = exeSimgesi(lnk("yerel.lnk", asil), 32);
  d.kontrol("Yerel hedefli kısayolun simgesi okunur", yerel.startsWith("data:image/png"));
  if (!fs.existsSync(ag)) d.zayif("Ağ hedefli kısayol ölçülemedi: bu bilgisayarda yönetim paylaşımı kapalı");
  else d.kontrol("Hedefi ağda olan kısayolun ve programın simgesi için ağa gidilmez", exeSimgesi(lnk("ag.lnk", ag), 32) === "" && exeSimgesi(ag, 32) === "");
} catch (h) { d.kontrol("Kısayol denemesi hatasız bitti", false, h.stack || h.message); }
finally { fs.rmSync(gecici, { recursive: true, force: true }); }

// ---- Kilitli cihaz ve şablon (K1), uyarının dili, OBS adları (K6)
await obsluDeneme(d, async ({ sahte, pc, yazan }) => {
  const rol = yazanSahip(), id = rol === "sahip2" ? "cSahip2" : "cSahip";
  const sh = await girisYap(rol);
  const kutular = [{ x: 0, y: 0, w: 1, h: 1, tur: "kayan" }];
  const s0 = await istek(pc, { tip: "sahneSablonKaydet", istek: 58001, sablon: { ad: "KU3", kutular } }, "sahneSablonSonuc");
  d.kontrol("Sahip girdi, bilgisayar şablon kaydetti", !!sh && !!s0 && s0.ok === true, s0 && s0.hata);
  if (!sh || !s0 || !s0.ok) return;
  const Vonce = kopya(await sunucuV()), V1 = kopya(Vonce);
  V1.cihazlar = V1.cihazlar.filter((c) => c.id !== id).concat([{ id, ad: "KU3 Sahip", tur: "tablet", kilit: true, sayfalar: ["kilitSayfa"] }]);
  const kv = await ayarKaydet(pc, V1);
  d.kontrol("Bilgisayar Sahip tableti sayfaya kilitledi", !!kv && kv.tip === "ayarlarKaydedildi");
  await uyu(300);
  const b1 = sahte.ayrinti.length, KILIT = /kilitli/i;
  const r1 = await istek(sh, { tip: "sahneOlustur", sablon: s0.id, ad: "KU3 sahne" }, "sahneOlusturSonuc", 6000);
  d.kontrol("Kilitli Sahip şablondan sahne kuramaz, OBS'e yazılmaz", !!r1 && r1.ok === false && KILIT.test(r1.hata || "") && !yazan(b1).length, JSON.stringify(r1) + " " + yazan(b1).map((x) => x.tur).join(","));
  const r2 = await istek(sh, { tip: "sahneSablonKaydet", istek: 58002, sablon: { ad: "KU3 kilitli", kutular } }, "sahneSablonSonuc"), r3 = await istek(sh, { tip: "sahneSablonSil", istek: 58003, id: s0.id }, "sahneSablonSonuc");
  d.kontrol("Kilitli Sahip şablon kaydedemez, silemez (cevap isteğin numarasıyla)", !!r2 && r2.ok === false && r2.istek === 58002 && KILIT.test(r2.hata || "") && !!r3 && r3.ok === false && r3.istek === 58003 && KILIT.test(r3.hata || ""), JSON.stringify([r2, r3]));
  // Uyarı cihazın dilinde
  const DIL = fs.readdirSync(new URL("../arayuz/dil/", import.meta.url)).filter((x) => x.endsWith(".json")).map((x) => x.slice(0, -5)), soz = {};
  for (const kod of DIL) { sh.gonder({ tip: "dil", kod }); await uyu(60); const r = await komut(sh, "yayin", {}); soz[kod] = r && r.ok === false ? r.hata : ""; }
  sh.gonder({ tip: "dil", kod: "tr" }); await uyu(60);
  d.kontrol(`Kilitli uyarısı ${DIL.length} dilin her birinde kendi dilinde`, DIL.length === 9 && DIL.every((k) => soz[k]) && new Set(Object.values(soz)).size === DIL.length, JSON.stringify(soz).slice(0, 160));
  const geri = await ayarKaydet(pc, Object.assign(kopya(await sunucuV()), { cihazlar: Vonce.cihazlar }));
  await uyu(300);
  const r4 = await istek(sh, { tip: "sahneSablonKaydet", istek: 58004, sablon: { id: s0.id, ad: "KU3 yeni", kutular } }, "sahneSablonSonuc");
  d.kontrol("Kilidi açılan Sahip şablonunu yine kaydeder", !!geri && geri.tip === "ayarlarKaydedildi" && !!r4 && r4.ok === true, r4 && r4.hata);

  // OBS adları: denetim karakteri ve 80'den uzun ad üç yerde de reddedilir; düzgün ad çalışır
  const sahneUuid = "5c000001-0000-4000-8000-000000000001", mik = "a1000001-0000-4000-8000-000000000001";
  const turler = (await komut(pc, "kaynakTurleri", {})) || {}, tur = ((turler.liste || [])[0] || {}).tur || (turler.liste || [])[0] || "color_source_v3";
  const b2 = sahte.ayrinti.length, gecen = [];
  for (const ad of ["KU\u0007zil", "KU\u007fsil", "K".repeat(81)]) for (const [t, v] of [["sahneAdi", { sahneUuid, yeniAd: ad }], ["kaynakEkle", { sahneUuid, tur, ad }], ["kaynakAyarKaydet", { kaynakUuid: mik, ad, ayar: {} }]]) {
    const r = await komut(pc, t, v); if (!r || r.ok !== false || !/80/.test(r.hata || "")) gecen.push(t + ": " + JSON.stringify(r && (r.hata || r.ok)));
  }
  d.kontrol("Sahne adı, yeni kaynak ve kaynak adında denetim karakteri ve uzun ad reddedilir; OBS'e yazılmaz", !gecen.length && !yazan(b2).length, gecen.concat(yazan(b2).map((x) => "OBS:" + x.tur)).join(", "));
  const b3 = sahte.ayrinti.length, o1 = await komut(pc, "kaynakEkle", { sahneUuid, tur, ad: "KU3 ığüşöç 🎬" });
  const asilAd = (await komut(pc, "kaynakOzellik", { kaynakUuid: mik }) || {}).ad, o2 = await komut(pc, "kaynakAyarKaydet", { kaynakUuid: mik, ad: asilAd, ayar: {} });
  d.kontrol("Düzgün adla kaynak eklenir; adı değişmeyen kaynak kaydedilir", !!o1 && o1.ok === true && yazan(b3).some((x) => x.tur === "CreateInput") && !!asilAd && !!o2 && o2.ok === true, JSON.stringify([o1, o2]));
  await istek(pc, { tip: "sahneSablonSil", istek: 58005, id: s0.id }, "sahneSablonSonuc");
  sh.kapat();
});
}
