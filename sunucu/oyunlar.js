// Bilinen oyunlar (MAKRO-PLAN.md 3.2 "Oyun uyarısı"; aşama 4b).
// Öndeki program bu listedeyse makro paneli telefonda kısa bir uyarı gösterir ("Oyun açıkken makro kullanmak bazı oyunlarda
// yasak olabilir"). ENGELLEME YOK; karar kullanıcıda. Telefona program adı gitmez, sadece { oyun: true/false }.
// Liste programın içindedir, dışarıdan yüklenmez. Sadece dosya adı (küçük harf). Eksik olması sorun değil: sadece uyarı çıkmaz.
export const OYUNLAR = new Set([
  // Rekabetçi / çevrim içi nişancı
  "cs2.exe", "csgo.exe", "valorant.exe", "valorant-win64-shipping.exe", "r5apex.exe", "r5apex_dx12.exe", "fortniteclient-win64-shipping.exe",
  "overwatch.exe", "rainbowsix.exe", "rainbowsix_be.exe", "rainbowsix_vulkan.exe", "cod.exe", "modernwarfare.exe", "blackops6.exe",
  "blackopscoldwar.exe", "tslgame.exe", "escapefromtarkov.exe", "destiny2.exe", "bf2042.exe", "bfv.exe", "bf1.exe", "thefinals.exe",
  "marvel-win64-shipping.exe", "deltaforce-win64-shipping.exe", "pubg.exe", "hunt.exe", "huntgame.exe", "rustclient.exe",
  "arma3_x64.exe", "dayz_x64.exe", "squadgame.exe", "insurgencyclient-win64-shipping.exe", "halo infinite.exe", "splitgate.exe",
  "paladins.exe", "warframe.x64.exe", "crossfire.exe", "pointblank.exe", "zula.exe", "wolfteam.exe",
  // MOBA / strateji
  "league of legends.exe", "dota2.exe", "smite.exe", "starcraft ii.exe", "sc2_x64.exe", "aoe2de_s.exe", "aoe4.exe",
  "civilizationvi.exe", "civ7.exe", "hearthstone.exe", "teamfighttactics.exe",
  // MMO / RPG
  "wow.exe", "wowclassic.exe", "ffxiv_dx11.exe", "gw2-64.exe", "eldenring.exe", "nightreign.exe", "lostark.exe", "newworld.exe",
  "bdo.exe", "blackdesert64.exe", "pathofexile.exe", "pathofexile_x64.exe", "pathofexilesteam.exe", "pathofexile_x64steam.exe",
  "diablo iv.exe", "diablo iii64.exe", "d2r.exe", "throne and liberty.exe", "metin2client.exe", "knightonline.exe", "silkroad.exe",
  "genshinimpact.exe", "zenlesszonezero.exe", "starrail.exe", "wutheringwaves.exe", "client-win64-shipping.exe", "tera.exe",
  "maplestory.exe", "runescape.exe", "osclient.exe", "eve.exe", "exefile.exe", "albiononline.exe", "mabinogi.exe",
  // Spor / yarış / dövüş
  "fc25.exe", "fc24.exe", "fifa23.exe", "rocketleague.exe", "forzahorizon5.exe", "forzahorizon4.exe", "forzamotorsport.exe",
  "f1_24.exe", "f1_23.exe", "streetfighter6.exe", "tekken8.exe", "mk12.exe", "nba2k25.exe", "efootball.exe",
  // Diğer popüler çevrim içi oyunlar
  "gta5.exe", "gta5_enhanced.exe", "playgtav.exe", "rdr2.exe", "minecraft.exe", "robloxplayerbeta.exe",
  "deadbydaylight-win64-shipping.exe", "fallguys_client_game.exe", "amongus.exe", "palworld-win64-shipping.exe", "helldivers2.exe",
  "seaofthieves.exe", "warthunder.exe", "aces.exe", "worldoftanks.exe", "wotblitz.exe", "worldofwarships.exe", "lethal company.exe",
  "phasmophobia.exe", "valheim.exe", "naraka.exe", "narakabladepoint.exe", "brawlhalla.exe", "multiversus.exe", "xdefiant.exe",
  "marvelrivals.exe", "spectre.exe", "deadlock.exe", "project8.exe", "mir4g.exe",
  // Hile karşıtı sistem süreçleri (bazen öndeki pencere bunlara ait görünür)
  "easyanticheat.exe", "easyanticheat_eos.exe", "beservice.exe", "beservice_x64.exe", "vgc.exe", "faceit.exe", "faceitclient.exe",
  "esportal.exe", "xigncode.exe", "nprotect.exe",
]);

export function oyunMu(exe) { return !!exe && OYUNLAR.has(String(exe).toLowerCase()); }
