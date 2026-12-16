// Test botunun bilgisayar denemesi için SAHTE ortam: sadece kuru çalışmada (YONGA_KURU=1) yüklenir (test-botu-bilgisayar.js). Pencere açılmaz,
// program başlatılmaz, ses çıkmaz. Deneme penceresi "gelen tuşları" sistem.js'in kuru-cagrilar.jsonl'a yazdığı gönderimlerden sayar:
// gönderilmeyen tuş sayılmaz. Veri klasöründeki sahte-test-botu.json durumu değiştirir (yoksa her şey yolunda):
//   { onde: false }        deneme penceresi hiç öne gelmez
//   { tusSonra: 2 }        iki tuştan sonra başka pencere öne gelir
//   { program: false }     program açılamaz
// Olanlar kuru-cagrilar.jsonl'a "testBotu" satırı olarak yazılır (pencere/program açıldı, kapandı, ses).
import fs from "node:fs";
import path from "node:path";
import { VERI } from "./ayarlar.js";

const DOSYA = path.join(VERI, "kuru-cagrilar.jsonl"), PID = 4242, PENCERE = "100", BASKA = "200", PROGRAM = "300";
const satirlar = () => { try { return fs.readFileSync(DOSYA, "utf8").split("\n").filter(Boolean).map((x) => JSON.parse(x)); } catch { return []; } };
const yaz = (olay) => fs.appendFileSync(DOSYA, JSON.stringify({ zaman: Date.now(), islev: "testBotu", arg: olay }) + "\n");

export function kuruOrtam() {
  let durum = {};
  try { durum = JSON.parse(fs.readFileSync(path.join(VERI, "sahte-test-botu.json"), "utf8")) || {}; } catch { /* her şey yolunda */ }
  const bas = satirlar().length;
  const gelen = () => {
    const r = { tuslar: [], yazi: "" };
    for (const s of satirlar().slice(bas)) {
      if (s.islev === "kisayolGonder") r.tuslar.push(...JSON.parse(s.arg)[0]);
      else if (s.islev === "metinYaz") r.yazi += JSON.parse(s.arg)[0];
    }
    return r;
  };
  let acik = false, programAcik = false;
  const onde = () => {
    if (programAcik) return PROGRAM;
    const n = gelen();
    return acik && durum.onde !== false && !(durum.tusSonra && n.tuslar.length + n.yazi.length >= durum.tusSonra) ? PENCERE : BASKA;
  };
  return {
    pencereAc: () => async () => {
      acik = true; yaz("pencereAcildi");
      return { no: PENCERE, acikMi: () => acik, oneAl() {}, gelen: async () => gelen(), sesCal: async () => { yaz("ses"); return true; },
        kapat: async () => { acik = false; yaz("pencereKapandi"); } };
    },
    ondekiNo: onde,
    ondekiPid: () => (onde() === PROGRAM ? PID : 0),
    pencereVar: (pid) => programAcik && pid === PID,
    programAc: async () => {
      if (durum.program === false) throw new Error("kuru");
      programAcik = true; yaz("programAcildi");
      return { pid: PID, kapat: async () => { programAcik = false; yaz("programKapandi"); return true; } };
    },
  };
}
