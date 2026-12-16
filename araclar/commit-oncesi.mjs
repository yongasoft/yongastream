// Commit öncesi hızlı denetim (kart W). Sadece commit'e giren dosyalar:
// 1) metin dosyasında CRLF  2) .js/.mjs/.cjs sözdizimi  3) sır kalıpları (SIR_KALIPLARI) / veri/ klasörü.
// Çıkış: 0 temiz, 1 KALDI (commit durur). Kendi hatası: 2 (kanca commit'i engellemez, uyarır).
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ikiliUzanti = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.bmp', '.svg', '.woff', '.woff2', '.ttf', '.otf', '.eot',
  '.zip', '.gz', '.7z', '.rar', '.exe', '.dll', '.node', '.pdf', '.mp3', '.wav', '.ogg', '.mp4', '.webm', '.bin']);
// Bilerek CRLF olan Windows betikleri.
const crlfSerbest = new Set(['.bat', '.cmd']);
// Depoda bilerek CRLF duran izlenen dosyalar (kurulum/önyükleme dosyaları, panel sayfası, araştırma notu): değişince yanlış alarm vermesin.
const crlfIstisna = new Set([...['tr', 'en', 'de', 'es', 'fr', 'id', 'ja', 'pt_BR', 'ru'].map((d) => `masaustu/kurulum/license_${d}.txt`), 'masaustu/onyukle.cjs', 'mevcut/yayin_paneli.html', 'arsiv/isler/kaynak/turkmorfizm-arastirma.txt']);
// Sır kalıpları: commit öncesi ve yayın kopyası taraması (araclar/yayin-kopyasi.mjs) bu listeyi ortak kullanır.
// Özel anahtar başlığı parçalı yazılır (bu dosya kendi taramasına takılmasın). md/txt belgelerinde sadece özel anahtar başlığı serbest (anlatım).
const baslik = new RegExp('-----BEGIN [A-Z ]*PRIVATE ' + 'KEY-----');
export const SIR_KALIPLARI = [
  { ad: 'özel anahtar başlığı', re: baslik, belgedeSerbest: true },
  { ad: 'GitHub belirteci', re: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{22,})/ },
  { ad: 'AWS erişim anahtarı', re: /\bAKIA[0-9A-Z]{16}\b/ },
  { ad: 'Slack belirteci', re: /\bxox[abprs]-[A-Za-z0-9-]{10,}/ },
  { ad: 'Google API anahtarı', re: /\bAIza[0-9A-Za-z_-]{35}/ },
  { ad: 'API gizli anahtarı (sk-…)', re: /\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{32,}/ },
  { ad: 'canlı ödeme anahtarı', re: /\b[rs]k_live_[0-9A-Za-z]{20,}/ },
];
// Metindeki sırlar: [{ ad, satir }]. uz: dosya uzantısı (küçük harf, noktalı).
export function sirBul(yazi, uz) {
  const bulunan = [];
  for (const k of SIR_KALIPLARI) {
    if (k.belgedeSerbest && ['.md', '.txt'].includes(uz)) continue;
    const m = k.re.exec(yazi);
    if (m) bulunan.push({ ad: k.ad, satir: yazi.slice(0, m.index).split('\n').length });
  }
  return bulunan;
}

const git = (...a) => execFileSync('git', a, { encoding: 'buffer', maxBuffer: 256 * 1024 * 1024 });

function calis() {
  const adlar = git('diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z').toString('utf8').split('\0').filter(Boolean);
  const kaldi = [];
  let gecici = null;
  let sira = 0;
  for (const ad of adlar) {
    const uz = extname(ad).toLowerCase();
    if (/(^|\/)veri\//.test(ad)) { kaldi.push(`${ad}: veri/ klasöründen dosya commit'e giremez`); continue; }
    if (ikiliUzanti.has(uz)) continue;
    let icerik;
    try { icerik = git('show', ':' + ad); } catch { continue; }
    if (icerik.includes(0)) continue; // ikili
    const yazi = icerik.toString('utf8');
    if (!crlfSerbest.has(uz) && !crlfIstisna.has(ad) && yazi.includes('\r\n')) kaldi.push(`${ad}: satır sonu CRLF (LF olmalı; içeriği değiştirmeden LF'e çevir)`);
    for (const b of sirBul(yazi, uz)) kaldi.push(`${ad}:${b.satir}: ${b.ad} içeriyor`);
    if (['.js', '.mjs', '.cjs'].includes(uz)) {
      gecici ??= mkdtempSync(join(tmpdir(), 'kanca-'));
      const dosya = join(gecici, 'k' + (sira++) + uz);
      writeFileSync(dosya, icerik);
      const r = spawnSync(process.execPath, ['--check', dosya], { encoding: 'utf8' });
      if (r.status !== 0) {
        const satir = (r.stderr || '').split('\n').filter(Boolean).slice(0, 4).join(' | ').split(dosya).join(ad);
        kaldi.push(`${ad}: sözdizimi hatası: ${satir}`);
      }
    }
  }
  if (gecici) rmSync(gecici, { recursive: true, force: true });
  return kaldi;
}

// Sadece doğrudan çalıştırılınca (kanca); yayin-kopyasi.mjs içe aktarınca çalışmaz.
const anaMi = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (anaMi) try {
  const kaldi = calis();
  if (kaldi.length) {
    console.error('COMMIT ÖNCESİ DENETİM: KALDI');
    for (const k of kaldi) console.error('  - ' + k);
    console.error('(--no-verify ile atlamak yasak)');
    process.exit(1);
  }
} catch (e) {
  console.error('UYARI: commit öncesi denetim hata verdi, atlandı: ' + e.message);
  process.exit(2);
}
