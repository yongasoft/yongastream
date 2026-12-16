// Denetim kapısı (kart DG): VAR OLAN bir denetim dosyasından satır silen/değiştiren (ya da onu silen/yeniden adlandıran) commit,
// mesajında "Denetim değişti: <neden>" satırı yoksa durur. Sadece ekleme yapan ve yeni denetim dosyası ekleyen commit'e karışmaz.
// Amaç denetimi değiştirmeyi yasaklamak değil, değişikliği görünür kılmak. Yorum ve boş satır değişikliği de sayılır.
// Kullanım:
//   node araclar/denetim-kapisi.mjs <mesaj dosyası>     commit-msg kancası çağırır (araclar/git-kancalari/commit-msg)
//   node araclar/denetim-kapisi.mjs --gecmis <a>..<b>   aralıkta denetim dosyasından satır silen commit'ler ve açıklamaları
//   node araclar/denetim-kapisi.mjs --dene              geçici depoda gerçek git commit ile kendi denemesi (GEÇTİ/KALDI)
// Çıkış: 0 geçer · 3 durur (nedeni yazıldı) · başka her kod kendi hatası: kanca mesajda açıklama satırı arar, yoksa durdurur.
// Sınır: --amend'de sadece HEAD'e göre fark bakılır; daha önceki commit'in farkı paket öncesi --gecmis ile yakalanır.
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, mkdtempSync, mkdirSync, copyFileSync, chmodSync, rmSync, appendFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Denetim dosyaları kalıpla (package.json denetim komutları ve onların çağırdığı yardımcılardan doğrulandı, 14.12).
export const DENETIM_KALIPLARI = [
  /^araclar\/(tiklama|saldiri|guvenlik|duman|dil|sahte)-[^/]+$/, // senaryolar, saldırı/güvenlik bölümleri, duman, dil, sahte sunucular
  /^araclar\/[^/]*-denetim[^/]*$/, // tasarım, güvenlik, dil, taşma, görsel, tıklama, hata günlüğü, performans denetimi
  /^araclar\/(pencere-ortak\.cjs|kopya-ortam\.mjs|mesaj-listesi\.mjs|tasma-pencere\.cjs|hata-gunlugu-pencere\.cjs|gorsel-karsilastir\.cjs|korunacaklar\.json|motor-izinli\.json|yayin-kopyasi\.(mjs|json)|yayin-yasak-sozler\.txt|commit-oncesi\.mjs|yasak-kilidi\.mjs|denetim-kapisi\.mjs)$/,
  /^araclar\/git-kancalari\//, // kancaların kendisi
  /^\.claude\/settings\.json$/, // yasak kilidini bağlayan ayar
];
export const denetimMi = (yol) => DENETIM_KALIPLARI.some((k) => k.test(yol));

// Mesajdaki açıklama satırı. -m ile ş/ğ bozulursa diye ASCII yazılış da kabul. Satır başında olmalı (yorum ve diff satırları sayılmaz).
export function aciklamaBul(mesaj) {
  let satirlar = String(mesaj || '').replace(/^﻿/, '').replace(/\r/g, '').split('\n');
  const makas = satirlar.findIndex((s) => /^\S -{8,} >8 -{8,}$/.test(s)); // git commit -v: altı diff
  if (makas >= 0) satirlar = satirlar.slice(0, makas);
  let kisa = null;
  for (const s of satirlar) {
    const m = /^Denetim de[ğg]i[şs]ti[ \t]*:[ \t]*(.*)$/i.exec(s);
    if (!m) continue;
    const neden = m[1].trim();
    const kelime = neden.replace(/<[^>]*>/g, ' ').split(/\s+/).filter((w) => /\p{L}{2,}/u.test(w));
    if (kelime.length >= 2) return { gecerli: true, neden };
    kisa = neden;
  }
  return { gecerli: false, kisa };
}

const git = (args, cwd) => execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });

// taban → hedef (hedef yoksa dizin) farkında denetim bulguları: [{ yol, ne, silinen }]
function denetimFarki(taban, hedef, cwd) {
  const ek = hedef ? [taban, hedef] : ['--cached', taban];
  const ortak = ['diff', '-M', '-z', '--no-color', '--no-ext-diff', '--no-textconv'];
  const d = git([...ortak, '--name-status', ...ek], cwd).split('\0');
  const n = git([...ortak, '--numstat', ...ek], cwd).split('\0');
  const silinen = new Map();
  for (let i = 0; i < n.length; i++) {
    if (!n[i]) continue;
    const [, sil, yol] = n[i].split('\t');
    if (yol === '') { silinen.set(n[i + 2], sil); i += 2; } else silinen.set(yol, sil);
  }
  const bulgu = [];
  for (let i = 0; i < d.length; i++) {
    const durum = d[i];
    if (!durum) continue;
    if (/^[RC]/.test(durum)) {
      const eski = d[i + 1], yeni = d[i + 2];
      i += 2;
      if (durum[0] === 'R' && denetimMi(eski)) {
        const s = silinen.get(yeni);
        bulgu.push({ yol: eski, ne: `yeniden adlandırıldı → ${yeni}` + (s && s !== '0' ? `, ${s === '-' ? 'ikili dosya değişti' : s + ' satır silindi/değişti'}` : ''), silinen: Infinity });
      }
      continue;
    }
    const yol = d[++i];
    if (!denetimMi(yol)) continue;
    if (durum === 'D') bulgu.push({ yol, ne: 'dosya silindi', silinen: Infinity });
    else if (durum === 'M' || durum === 'T') {
      const s = silinen.get(yol);
      if (s === '-') bulgu.push({ yol, ne: 'ikili dosya değişti', silinen: Infinity });
      else if (Number(s) > 0) bulgu.push({ yol, ne: `${s} satır silindi/değişti`, silinen: Number(s) });
    }
  }
  return bulgu;
}

// Birleştirmede: sadece BÜTÜN ebeveynlere göre değişen dosya sayılır (bir tarafı olduğu gibi almak sayılmaz; o taraf kendi commit'inde açıklandı).
function ortakBulgu(listeler) {
  if (!listeler.length) return [];
  return listeler[0].filter((b) => listeler.every((l) => l.some((x) => x.yol === b.yol)))
    .map((b) => listeler.map((l) => l.find((x) => x.yol === b.yol)).reduce((a, x) => (x.silinen < a.silinen ? x : a)));
}

function kanca(mesajDosyasi) {
  if (process.env.DENETIM_KAPISI_BOZ === '1') throw new Error('deneme için bilerek bozuldu');
  if (!mesajDosyasi) throw new Error('mesaj dosyası verilmedi');
  if (spawnSync('git', ['rev-parse', '--verify', '-q', 'HEAD^{commit}'], { stdio: 'ignore' }).status !== 0) return 0; // ilk commit: var olan denetim yok
  const ebeveyn = ['HEAD'];
  const birlesme = git(['rev-parse', '--git-path', 'MERGE_HEAD']).trim();
  if (existsSync(birlesme)) ebeveyn.push(...readFileSync(birlesme, 'utf8').split(/\s+/).filter(Boolean));
  const bulgu = ortakBulgu(ebeveyn.map((p) => denetimFarki(p, null)));
  if (!bulgu.length) return 0;
  const a = aciklamaBul(readFileSync(mesajDosyasi, 'utf8'));
  if (a.gecerli) {
    console.error(`Denetim kapısı: ${bulgu.length} denetim dosyası değişti, açıklama var ("${a.neden}"). Geçti.`);
    return 0;
  }
  const y = [];
  y.push('DENETİM KAPISI: commit durdu.');
  y.push('Bu commit var olan denetim dosyalarından satır siliyor ya da değiştiriyor:');
  for (const b of bulgu) y.push(`  - ${b.yol}: ${b.ne}`);
  if (a.kisa !== null) y.push(`Mesajdaki "Denetim değişti:" satırının nedeni yetersiz ("${a.kisa}"): en az iki kelimeyle neden yaz.`);
  y.push('Commit mesajına neden değiştiğini anlatan bir satır ekleyip commit\'i yeniden çalıştır. Örnek satır:');
  y.push('  Denetim değişti: Ayarlar düğmesi menüye taşındı, senaryo yeni yerinden basıyor');
  y.push('Bu satır denetimi gevşetmek için değil, değişikliği görünür kılmak içindir; yönetici paket öncesi bu commit\'lere bakar.');
  y.push('(--no-verify ile atlamak yasak)');
  console.error(y.join('\n'));
  return 3;
}

function gecmis(aralik) {
  if (!aralik) throw new Error('aralık verilmedi (ör. --gecmis a39134d..HEAD)');
  const shalar = git(['rev-list', '--reverse', aralik]).split('\n').filter(Boolean);
  let sayi = 0, aciklamasiz = 0;
  for (const sha of shalar) {
    const ebeveyn = git(['rev-list', '--parents', '-n', '1', sha]).trim().split(/\s+/).slice(1);
    if (!ebeveyn.length) continue;
    const bulgu = ortakBulgu(ebeveyn.map((p) => denetimFarki(p, sha)));
    if (!bulgu.length) continue;
    sayi++;
    const a = aciklamaBul(git(['log', '-1', '--format=%B', sha]));
    if (!a.gecerli) aciklamasiz++;
    console.log(`${sha.slice(0, 7)} ${git(['log', '-1', '--format=%s', sha]).trim()}`);
    console.log(a.gecerli ? `    açıklama: ${a.neden}` : '    AÇIKLAMA YOK');
    for (const b of bulgu) console.log(`    - ${b.yol}: ${b.ne}`);
  }
  console.log(`denetim kapısı geçmişi (${aralik}, ${shalar.length} commit): ${sayi} commit denetim değiştirdi, ${aciklamasiz} açıklamasız → ${aciklamasiz ? 'KALDI' : 'GEÇTİ'}`);
  return aciklamasiz ? 1 : 0;
}

// Kendi denemesi: geçici klasörde küçük depo; kanca ve bu dosya oraya kopyalanır, core.hooksPath o kopyaya bağlanır (bu depoya dokunulmaz).
function dene() {
  const bu = fileURLToPath(import.meta.url);
  const kok = mkdtempSync(join(tmpdir(), 'denetim-kapisi-'));
  const kancalar = join(kok, 'araclar', 'git-kancalari');
  mkdirSync(kancalar, { recursive: true });
  copyFileSync(join(dirname(bu), 'git-kancalari', 'commit-msg'), join(kancalar, 'commit-msg'));
  chmodSync(join(kancalar, 'commit-msg'), 0o755);
  copyFileSync(bu, join(kok, 'araclar', 'denetim-kapisi.mjs'));
  const bos = join(kok, 'bos-kancalar');
  mkdirSync(bos);
  const depo = join(kok, 'depo');
  mkdirSync(depo);
  const g = (args, env) => spawnSync('git', args, { cwd: depo, encoding: 'utf8', env: { ...process.env, ...env } });
  const gz = (...args) => { const r = g(args); if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`); return r.stdout; };
  const yaz = (yol, satirlar) => { mkdirSync(dirname(join(depo, yol)), { recursive: true }); writeFileSync(join(depo, yol), satirlar.join('\n') + '\n'); };
  const senaryo = ['// senaryo', 'adim(1);', 'adim(2);', 'adim(3);', 'bitir();'];
  let kaldi = 0, toplam = 0;
  const bekle = (ad, r, gecmeli, icermeli) => {
    toplam++;
    const gecti = r.status === 0;
    const metin = (r.stderr || '') + (r.stdout || '');
    const iyi = gecti === gecmeli && (!icermeli || metin.includes(icermeli));
    if (!iyi) { kaldi++; console.log(`KALDI ${ad}: beklenen ${gecmeli ? 'geçer' : 'durur'}${icermeli ? ` + "${icermeli}"` : ''}, çıkan ${gecti ? 'geçti' : 'durdu'}\n${metin.trim().split('\n').slice(0, 6).join('\n')}`); }
    else console.log(`geçti  ${ad}`);
  };
  const commit = (ek, mesaj, env) => g(['commit', '-q', ...ek, '-m', mesaj], env);
  const sifirla = () => gz('reset', '-q', '--hard');
  const ACIK = 'Denetim değişti: eski düğme kaldırıldı, adım gereksiz';
  try {
    gz('init', '-q');
    gz('config', 'user.name', 'Deneme'); gz('config', 'user.email', 'deneme@ornek.invalid');
    gz('config', 'core.autocrlf', 'false'); gz('config', 'commit.gpgsign', 'false');
    gz('config', 'core.hooksPath', kancalar.replace(/\\/g, '/'));
    yaz('araclar/tiklama-ornek.cjs', senaryo); yaz('araclar/baska.js', ['a();']); yaz('sunucu/is.js', ['x();', 'y();', 'z();']);
    gz('add', '-A');
    bekle('ilk commit (var olan denetim yok)', commit([], 'ilk'), true);
    const ilk = gz('rev-parse', 'HEAD').trim();

    yaz('araclar/tiklama-ornek.cjs', senaryo.filter((_, i) => i !== 2)); gz('add', '-A');
    bekle('senaryodan satır silindi, açıklama yok', commit([], 'senaryo kısaldı'), false, 'araclar/tiklama-ornek.cjs: 1 satır silindi');
    bekle('yorum satırındaki açıklama sayılmaz', commit([], 'senaryo kısaldı\n# Denetim değişti: gizli neden burada'), false, 'DENETİM KAPISI');
    bekle('boş neden', commit([], 'senaryo kısaldı\n\nDenetim değişti:'), false, 'yetersiz');
    bekle('yer tutucu neden', commit([], 'senaryo kısaldı\n\nDenetim değişti: <neden>'), false, 'yetersiz');
    bekle('boş mesaj (çökmeden karar)', commit(['--allow-empty-message'], ''), false, 'DENETİM KAPISI');
    bekle('açıklama satırıyla geçer', commit([], 'senaryo kısaldı\n\n' + ACIK), true, 'açıklama var');

    yaz('araclar/tiklama-ornek.cjs', [...senaryo.filter((_, i) => i !== 2), 'adim(4);', 'adim(5);']); gz('add', '-A');
    bekle('sadece satır ekleme', commit([], 'senaryo uzadı'), true);
    yaz('araclar/saldiri-yeni.mjs', ['bolum();']); gz('add', '-A');
    bekle('yeni denetim dosyası', commit([], 'yeni bölüm'), true);
    yaz('sunucu/is.js', ['x();']); gz('add', '-A');
    bekle('denetimle ilgisiz silme', commit([], 'sunucu kısaldı'), true);
    bekle('--amend (denetim değişikliği yok)', commit(['--amend'], 'sunucu kısaldı (düzeltildi)'), true);

    yaz('araclar/tiklama-ornek.cjs', ['// senaryo', 'bitir();']); gz('add', '-A'); yaz('araclar/baska.js', ['a();', 'b();']);
    bekle('--only ilgisiz dosya (denetim silmesi dizinde bekliyor)', commit(['--only', 'araclar/baska.js'], 'sadece başka'), true);
    bekle('--only denetim dosyası, açıklama yok', commit(['--only', 'araclar/tiklama-ornek.cjs'], 'sadece senaryo'), false, 'tiklama-ornek.cjs');
    bekle('--only denetim dosyası, açıklamalı', commit(['--only', 'araclar/tiklama-ornek.cjs'], 'sadece senaryo\n\n' + ACIK), true);
    sifirla();

    gz('rm', '-q', 'araclar/saldiri-yeni.mjs');
    bekle('denetim dosyası silindi', commit([], 'bölüm gitti'), false, 'dosya silindi');
    sifirla();
    gz('mv', 'araclar/saldiri-yeni.mjs', 'araclar/eski-bolum.mjs');
    bekle('denetim dosyası yeniden adlandırıldı', commit([], 'bölüm taşındı'), false, 'yeniden adlandırıldı');
    sifirla();


    gz('checkout', '-q', '-b', 'dal');
    yaz('araclar/tiklama-ornek.cjs', ['// senaryo', 'son();']); gz('add', '-A');
    bekle('dalda açıklamalı silme', commit([], 'dal: senaryo\n\n' + ACIK), true);
    gz('checkout', '-q', '-');
    yaz('sunucu/yeni.js', ['n();']); gz('add', '-A'); commit([], 'ana: ilgisiz');
    bekle('birleştirme (bir tarafı olduğu gibi alır)', g(['merge', '-q', '--no-ff', '--no-edit', '-m', 'birleştir', 'dal']), true);

    yaz('araclar/baska.js', ['c();']); gz('add', '-A');
    bekle('kapı çöktü, açıklama yok → durur (BOZ)', commit([], 'çökme', { DENETIM_KAPISI_BOZ: '1' }), false, 'kendi hatasıyla durdu');
    bekle('kapı çöktü, açıklamalı → geçer (BOZ)', commit([], 'çökme\n\nDenetim değişti: kapı hata verdi, sadece başka dosya', { DENETIM_KAPISI_BOZ: '1' }), true);

    yaz('araclar/tiklama-ornek.cjs', ['son();']); gz('add', '-A');
    gz('-c', 'core.hooksPath=' + bos.replace(/\\/g, '/'), 'commit', '-q', '-m', 'kancasız silme');
    const kancasiz = gz('rev-parse', '--short=7', 'HEAD').trim();
    const r = spawnSync(process.execPath, [join(kok, 'araclar', 'denetim-kapisi.mjs'), '--gecmis', `${ilk}..HEAD`], { cwd: depo, encoding: 'utf8' });
    toplam++;
    const iyi = r.status === 1 && new RegExp(`${kancasiz} kancasız silme\\n    AÇIKLAMA YOK`).test(r.stdout) && /açıklama: eski düğme/.test(r.stdout) && /4 commit denetim değiştirdi, 1 açıklamasız → KALDI/.test(r.stdout);
    if (!iyi) { kaldi++; console.log('KALDI --gecmis:\n' + r.stdout + r.stderr); } else console.log('geçti  --gecmis açıklamasız commit\'i buldu');
  } catch (e) {
    kaldi++; console.log('KALDI deneme kurulamadı: ' + e.message);
  } finally {
    rmSync(kok, { recursive: true, force: true });
  }
  console.log(`denetim-kapisi denemesi: ${kaldi ? 'KALDI' : 'GEÇTİ'} (${toplam - kaldi}/${toplam})`);
  return kaldi ? 1 : 0;
}

const anaMi = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (anaMi) {
  const arg = process.argv.slice(2);
  try {
    if (arg[0] === '--dene') process.exitCode = dene();
    else if (arg[0] === '--gecmis') process.exitCode = gecmis(arg[1]);
    else process.exitCode = kanca(arg[0]);
  } catch (e) {
    console.error('Denetim kapısı kendi hatası: ' + e.message);
    process.exitCode = 4;
  }
}
