// Güvenlik denetimi, sunucusuz davranış denetimleri: paket açıkları (8), klavye (7), klasörden düğme (10k).
// Yürütücü: guvenlik-denetim.mjs.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { KOK, SUNUCU, sonuc, baslik } from "./guvenlik-ortak.mjs";

// ---------------------------------------------------------------- 8. Paketler
function paketDenemeleri() {
  baslik("8. Paketler");
  for (const [ad, klasor] of [["kök", KOK], ["sunucu/", SUNUCU]]) {
    let cikti;
    // npm_execpath: "npm run" ile çalışınca npm-cli.js (kabuk açılmaz); doğrudan çalıştırılınca node yanındaki npm aranır
    const npmJs = process.env.npm_execpath && /npm-cli\.js$/.test(process.env.npm_execpath) ? process.env.npm_execpath
      : path.join(path.dirname(process.execPath), "node_modules", "npm", "bin", "npm-cli.js");
    if (!fs.existsSync(npmJs)) { sonuc(`npm audit (${ad})`, null, "npm bulunamadı, atlandı"); continue; }
    try { cikti = execFileSync(process.execPath, [npmJs, "audit", "--omit=dev", "--json"], { cwd: klasor, encoding: "utf8", timeout: 60000, stdio: ["ignore", "pipe", "ignore"], windowsHide: true }); }
    catch (h) { cikti = h.stdout || ""; }
    let j = null; try { j = JSON.parse(cikti); } catch { /* ağ yok */ }
    if (!j || j.error) { sonuc(`npm audit (${ad})`, null, "ağ yok ya da npm cevap vermedi, atlandı"); continue; }
    const v = j.metadata && j.metadata.vulnerabilities || {};
    const ciddi = (v.high || 0) + (v.critical || 0) + (v.moderate || 0);
    sonuc(`npm audit (${ad}): orta/yüksek açık yok`, ciddi === 0, Object.keys(j.vulnerabilities || {}).join(", "));
    if (ciddi === 0 && v.low) sonuc(`npm audit (${ad}): düşük açık`, null, `${v.low} düşük (uyarı)`);
  }
}

// ---------------------------------------------------------------- 7. Klavye davranışı (iş kartı E, E2)
// sunucu/klavye.js doğrudan, sahte bilgisayarla (islem çağrıları sadece listeye yazılır; hiçbir tuş gitmez) denenir: izin, sabit liste,
// sınırlar (cihaz başına), sıra, görünmez karakter süzme, yarıda kalanın bırakılması, Hepsini durdur, yazının hiçbir kayda düşmemesi.
// Eskiden metin arayan denetimlerin davranışla ölçülebilenleri buraya taşındı (E2 6. madde).
async function klavyeDavranisDenemeleri() {
  baslik("7. Klavye davranışı (sahte bilgisayarla)");
  process.env.YONGA_VERI = process.env.YONGA_VERI || fs.mkdtempSync(path.join(os.tmpdir(), "yonga-klavye-")); // içe aktarma gerçek veri klasörüne dokunmasın
  const { klavyeKur, EN_COK_HARF, EN_COK_SANIYE_MESAJ, EN_COK_SANIYE_HARF } = await import(pathToFileURL(path.join(SUNUCU, "klavye.js")).href);
  const GIZ = "Gizli" + crypto.randomBytes(4).toString("hex");
  let saat = 1e6, hata = null;
  const islemler = [], giden = [], kayitlar = [];
  const kayitYaz = (tur) => (...a) => kayitlar.push(tur + " " + a.join(" "));
  const k = klavyeKur({
    islem: (ad, a, b) => { islemler.push([ad, a, b]); if (hata && ad === hata) throw new Error("Windows reddetti: " + GIZ); },
    sifreliMi: (ws) => ws.yerel || ws.sifreli, ondekiOku: () => null, kesikMi: () => false, simdi: () => saat,
    gonder: (ws, m) => giden.push({ ws: ws.ad, ...m }), kayit: { bilgi: kayitYaz("bilgi"), uyari: kayitYaz("uyari"), hata: kayitYaz("hata") },
  });
  const ws = (ad, o) => ({ ad, adres: "1.2.3.4", readyState: 1, ...o });
  const normal = (o = {}) => ws("normal", { sifreli: true, cihaz: { id: "cN", ad: "Normal", rol: "normal", ...o } });
  const gonderBak = (w, m) => { const n = islemler.length; saat += 1100; k.girdi(w, m); return islemler.slice(n); };
  // İzin
  const izin = {
    bilgisayar: gonderBak(ws("pc", { yerel: true, cihaz: { id: "pc", ad: "PC" } }), { tip: "klavye", t: "enter" }).length === 1,
    sahip: gonderBak(ws("s", { sifreli: true, cihaz: { id: "cS", ad: "S", rol: "sahip" } }), { tip: "klavye", t: "enter" }).length === 1,
    normalIzinsiz: gonderBak(normal(), { tip: "klavye", t: "enter" }).length === 0,
    normalIzinli: gonderBak(normal({ klavye: true }), { tip: "klavye", t: "enter" }).length === 1,
    normalIzinYanlisTur: gonderBak(normal({ klavye: "evet" }), { tip: "klavye", t: "enter" }).length === 0,
    kilitli: gonderBak(ws("k", { sifreli: true, cihaz: { id: "cK", ad: "K", rol: "kilitli", klavye: true } }), { tip: "klavye", t: "enter" }).length === 0,
    sifresizBaglanti: gonderBak(ws("z", { sifreli: false, cihaz: { id: "cS", ad: "S", rol: "sahip" } }), { tip: "klavye", t: "enter" }).length === 0,
    sifresizCihaz: gonderBak(ws("z2", { sifreli: true, cihaz: { id: "cS", ad: "S", rol: "sahip", sifresiz: true } }), { tip: "klavye", t: "enter" }).length === 0,
    deneme: gonderBak(ws("d", { sifreli: true, deneme: true, cihaz: { id: "deneme", ad: "Deneme", rol: "sahip" } }), { tip: "klavye", t: "enter" }).length === 0,
  };
  const izinsizBirak = gonderBak(normal(), { tip: "klavye", e: "birak" }).length === 0;
  sonuc("Klavye izni: bilgisayar ve Sahip evet; Normal sadece izinle (tam true); Kilitli, şifresiz bağlantı/cihaz ve deneme bağlantısı hayır",
    Object.values(izin).every(Boolean) && izinsizBirak, JSON.stringify(izin));
  // Sabit liste: Win'li birleşim izinli cihazda listedeki tuşla gider; listede olmayan tuş/değiştirici/alan gitmez
  const iz = normal({ klavye: true });
  const winTab = gonderBak(iz, { tip: "klavye", t: "tab", d: ["win"] });
  const kotu = [{ t: "F13" }, { t: "__proto__" }, { t: "enter", d: ["hyper"] }, { t: "enter", kod: 13 }, { h: "cc", d: ["ctrl"] }, { h: "c" }, { y: "a", t: "enter" }, { y: GIZ, d: ["ctrl"] }]
    .filter((m) => gonderBak(iz, { tip: "klavye", ...m }).length);
  sonuc("Klavye: tuş ve değiştirici sabit listeden; liste dışı tuş, değiştirici, alan ve iki iş birden reddedilir",
    winTab.length === 1 && JSON.stringify(winTab[0][1]) === '["MetaLeft","Tab"]' && !kotu.length, JSON.stringify(kotu));
  // Yazı: boy, yazılamaz karakter, görünmez yön çevirme süzme (ZWJ kalır)
  const yaz = (y) => { const l = gonderBak(iz, { tip: "klavye", y }); return l.length ? l[0][1] : null; };
  const y = { uzun: yaz("x".repeat(EN_COK_HARF + 1)), satir: yaz("a\nb"), denetim: yaz("a\u0007"), sinir: yaz("x".repeat(EN_COK_HARF)), yon: yaz("a‮b⁦c​"),
    zwj: yaz("👨‍👩‍👧"), bos: yaz("‮​") };
  sonuc("Klavye: yazı en çok " + EN_COK_HARF + " harf, denetim karakteri yok, görünmez yön çevirme süzülür (birleşik emoji kalır)",
    y.uzun === null && y.satir === null && y.denetim === null && y.sinir === "x".repeat(EN_COK_HARF) && y.yon === "abc" && y.zwj === "👨‍👩‍👧" && y.bos === null, JSON.stringify(y));
  // Sınır cihaz başına: aynı cihazın iki bağlantısı aynı saniyede
  saat += 2000;
  const a1 = normal({ klavye: true }), a2 = { ...normal(), cihaz: a1.cihaz };
  const n0 = islemler.length;
  for (let i = 0; i < 40; i++) { k.girdi(a1, { tip: "klavye", y: "s".repeat(64) }); k.girdi(a2, { tip: "klavye", y: "s".repeat(64) }); }
  const harf = islemler.slice(n0).reduce((t, x) => t + (x[0] === "yaz" ? x[1].length : 0), 0);
  saat += 2000;
  const n1 = islemler.length;
  for (let i = 0; i < 60; i++) { k.girdi(a1, { tip: "klavye", t: "sol" }); k.girdi(a2, { tip: "klavye", t: "sol" }); }
  const mesaj = islemler.length - n1;
  sonuc(`Klavye: saniyelik sınır cihaz başına (iki bağlantı birlikte en çok ${EN_COK_SANIYE_HARF} harf / ${EN_COK_SANIYE_MESAJ} mesaj)`,
    harf <= EN_COK_SANIYE_HARF && harf > 0 && mesaj <= EN_COK_SANIYE_MESAJ && mesaj > 0, `${harf} harf, ${mesaj} mesaj`);
  // Sıra: yazı tek işlem, arkasından gelen Enter ondan sonra
  saat += 2000;
  const n2 = islemler.length;
  k.girdi(iz, { tip: "klavye", y: "😀".repeat(64) }); k.girdi(iz, { tip: "klavye", t: "enter" });
  const sira = islemler.slice(n2).map((x) => x[0]);
  sonuc("Klavye: uzun yazı tek işlemde gider, arkasından gelen Enter ondan sonra (sıra korunur)", sira.join(",") === "yaz,tus", sira.join(","));
  // Yarıda kalan birleşim: değiştiriciler ve asıl tuş bırakılır; telefona ve kayda Windows'un yazısı (yazıyı içerebilir) gitmez
  saat += 2000; hata = "tus";
  const n3 = islemler.length, g3 = giden.length;
  k.girdi(iz, { tip: "klavye", t: "enter", d: ["ctrl", "shift"] });
  hata = "yaz";
  k.girdi(iz, { tip: "klavye", y: GIZ }); hata = null;
  const birak = islemler.slice(n3).filter((x) => x[0] === "birak").map((x) => x[1].join("+"));
  sonuc("Klavye: gönderme yarıda kalırsa değiştiriciler ve asıl tuş hemen bırakılır; telefona sabit söz gider",
    birak[0] === "ControlLeft+ShiftLeft+Enter" && giden.slice(g3).every((m) => !JSON.stringify(m).includes(GIZ)) && giden.slice(g3).some((m) => m.ok === false), birak.join(" | "));
  // Hepsini durdur: klavyeyi kullanmış bağlantılara iptal gider
  const g4 = giden.length;
  k.durdur();
  sonuc("Klavye: Hepsini durdur telefona 'iptal' yollar (telefondaki gönderme sırası boşalır)", giden.slice(g4).some((m) => m.iptal === true && m.ws === "normal"));
  // Yazı hiçbir kayda ve telefona giden hiçbir cevaba düşmez (yukarıdaki bütün denemeler boyunca)
  sonuc("Klavye: yazılan yazı kayda ve telefona giden cevaplara düşmez (hata yolu dahil)",
    !kayitlar.some((x) => x.includes(GIZ) || x.includes("sssss")) && !giden.some((m) => JSON.stringify(m).includes(GIZ)) && kayitlar.some((x) => /izni olmayan/.test(x)), kayitlar.slice(0, 4).join(" | "));
}

// ---------------------------------------------------------------- 10k. Klasörden düğme: tür, argüman ve adres kuralları (DK Ek 2)
// Ayrı süreçte (geçici veri klasörü, kuru çalışma) sunucu/klasor-dugmeleri.js'in oge() incelemesi gerçek dosyalarla denenir; hiçbir dosya
// çalıştırılmaz. Kısayol (.lnk) hedef/argüman ve onay akışı saldiri-denemesi 27'de.
async function klasorDugmeDenemeleri() {
  baslik("10k. Klasörden düğme: kabul edilen ve reddedilen türler (DK Ek 2)");
  const veri = fs.mkdtempSync(path.join(os.tmpdir(), "yonga-klasor-")), kl = path.join(veri, "kl");
  fs.mkdirSync(kl);
  const dosyalar_ = { "a.bat": "@echo x", "b.cmd": "x", "c.ps1": "x", "d.vbs": "x", "e.js": "x", "f.wsf": "x", "g.hta": "x", "h.scr": "MZ", "i.msi": "x", "j.txt": "x",
    "cmd.exe": "MZ", "powershell.exe": "MZ", "mshta.exe": "MZ", "Oyun.exe": "MZ",
    "Steam.url": "[InternetShortcut]\r\nURL=steam://rungameid/730\r\n", "Epic.url": "[InternetShortcut]\r\nURL=com.epicgames.launcher://apps/Fortnite?action=launch&silent=true\r\n",
    "Site.url": "[InternetShortcut]\r\nURL=https://example.com/\r\n", "Dosya.url": "[InternetShortcut]\r\nURL=file:///C:/Windows/System32/cmd.exe\r\n",
    "Ayar.url": "[InternetShortcut]\r\nURL=ms-settings:privacy\r\n", "Kabuk.url": "[InternetShortcut]\r\nURL=shell:startup\r\n",
    "Steamarg.url": "[InternetShortcut]\r\nURL=steam://rungameid/730 & calc\r\n", "Bolumsuz.url": "URL=steam://rungameid/730\r\n" };
  for (const [a, i] of Object.entries(dosyalar_)) fs.writeFileSync(path.join(kl, a), i);
  const BEKLE = { "a.bat": "komut", "b.cmd": "komut", "c.ps1": "komut", "d.vbs": "komut", "e.js": "komut", "f.wsf": "komut", "g.hta": "komut", "h.scr": "komut", "i.msi": "komut", "j.txt": "tur",
    "cmd.exe": "yorumlayici", "powershell.exe": "yorumlayici", "mshta.exe": "yorumlayici", "Oyun.exe": "ok", "Steam.url": "ok", "Epic.url": "ok",
    "Site.url": "adres", "Dosya.url": "adres", "Ayar.url": "adres", "Kabuk.url": "adres", "Steamarg.url": "adres", "Bolumsuz.url": "okunamadi" };
  // DK3 karar 1: izin listesi. Her sözcük "-ad" / "--ad=değer"; tek harfli, adı tehlikeli, değeri yol/uzantı olan ve çıplak sözcük ret.
  const ARG = { "": true, "-dx11 -windowed": true, "--launch-product=ad": true, "-novid -high -threads=4": true, "-applaunch 730": false, '--processStart "Discord.exe"': false,
    "x & calc": false, "%COMSPEC% /c x": false, "a | b": false, "C:\\x\\a.ps1": false, "-f kotu.bat": false, "https://x.example/a": false, "\\\\sunucu\\pay\\x.exe": false,
    "a`b": false, "$env:x": false, "--gpu-launcher=calc": false, "--utility-cmd-prefix=x": false, "--renderer-cmd-prefix=x": false, "--load-extension=x": false,
    "-enc SQBFAFgA": false, "-EncodedCommand=x": false, "-o ProxyCommand=x": false, "--remote-debugging-port=9222": false, "--inspect": false, "--inspect-brk=9229": false,
    "-c": false, "-e": false, "-x": false, "--no-sandbox": false, "--js-flags=x": false, "--user-data-dir=x": false, "--mod=oyun.dll": false, "--seviye=..": false,
    "/c calc": false, "-windowed\u00a0-x": false, "-ş": false };
  const betik = `const k = await import(${JSON.stringify(pathToFileURL(path.join(SUNUCU, "klasor-dugmeleri.js")).href)});
    const kl = ${JSON.stringify(kl)}, ad = ${JSON.stringify(Object.keys(dosyalar_))}, arg = ${JSON.stringify(Object.keys(ARG))};
    const oge = {}; for (const a of ad) { const o = await k.oge(kl, a); oge[a] = o.ok ? "ok" : o.sebep; }
    console.log(JSON.stringify({ oge, arg: Object.fromEntries(arg.map((a) => [a, k.argumanlarGecerli(a).ok])),
      yorumlayici: ["Python3.12.exe", "PowerShell.EXE.MUI", "pwsh.dll", "node", "Oyun.exe"].map((a) => k.yorumlayiciMi(a)) }));`;
  let r = null;
  try {
    const cikti = execFileSync(process.execPath, ["--input-type=module", "-e", betik], { env: { ...process.env, YONGA_VERI: veri, YONGA_KURU: "1" }, encoding: "utf8", timeout: 30000, windowsHide: true });
    r = JSON.parse(cikti.trim().split(/\r?\n/).pop());
  } catch (h) { r = null; sonuc("Klasörden düğme incelemesi çalıştı", false, h.message.slice(0, 200)); }
  try { fs.rmSync(veri, { recursive: true, force: true }); } catch { /* önemsiz */ }
  if (!r) return;
  const fark = Object.keys(BEKLE).filter((a) => r.oge[a] !== BEKLE[a]).map((a) => `${a}: ${r.oge[a]} (beklenen ${BEKLE[a]})`);
  sonuc("Komut dosyaları (.bat .cmd .ps1 .vbs .js .wsf .hta .scr .msi), yorumlayıcı exe'leri, web/dosya/ayar/kabuk adresli ve ek komutlu .url reddedilir; program .exe ve oyun mağazası .url kabul", !fark.length, fark.join(", "));
  const argFark = Object.keys(ARG).filter((a) => r.arg[a] !== ARG[a]);
  sonuc("Kısayol argümanı izin listesiyle: komut zinciri, ortam değişkeni, betik/kısayol dosyası, adres, ağ yolu, çıplak sözcük, tek harfli ve adı tehlikeli bayrak (launcher, cmd-prefix, load-extension, enc, ProxyCommand, inspect, remote-debugging…) reddedilir; sade oyun bayrakları kabul", !argFark.length, argFark.join(" · "));
  sonuc("Yorumlayıcı adı kökünden tanınır (sürüm eki, .mui, .dll: Python3.12.exe, PowerShell.EXE.MUI, pwsh.dll, node); oyun adı değil", JSON.stringify(r.yorumlayici) === "[true,true,true,true,false]", JSON.stringify(r.yorumlayici));
}

export { paketDenemeleri, klavyeDavranisDenemeleri, klasorDugmeDenemeleri };
