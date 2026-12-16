// yongastream · sistem-windows-ag.js · Ağ: bayt sayaçları (ağ widget'ı), ağ kartlarının ağ geçidi, ağın türü (Ortak/Özel).
// Kapı sistem-windows.js'tir: başka dosyalar buradan değil oradan (sistem.js üzerinden) çağırır.
import koffi from "koffi";
import { CLSCTX_ALL, CoCreateInstance, F, birak, cagir, comBaslat, guid, hr, nesneAl } from "./sistem-windows-ortak.js";

// =====================================================================
// AĞ SAYAÇLARI (10d ağ widget'ı): GetIfTable2 (iphlpapi.dll). Sadece okuma; bağdaştırıcı adı/adresi döndürülmez.
// Sayılan: donanım bağdaştırıcısı (Wi-Fi, kablo), süzgeç katmanı değil, açık (OperStatus = 1). Döner: { alinan, gonderilen } bayt
// (açılıştan beri toplam; hız widgetlar.js'te iki okumanın farkından). Yapı boyutu beklenenden farklıysa null (widget görünmez).
// =====================================================================
const MIB_IF_ROW2 = koffi.struct("YS_MIB_IF_ROW2", {
  InterfaceLuid: "uint64", InterfaceIndex: "uint32", InterfaceGuid: koffi.array("uint8", 16), Alias: koffi.array("uint16", 257),
  Description: koffi.array("uint16", 257), PhysicalAddressLength: "uint32", PhysicalAddress: koffi.array("uint8", 32),
  PermanentPhysicalAddress: koffi.array("uint8", 32), Mtu: "uint32", Type: "uint32", TunnelType: "uint32", MediaType: "uint32",
  PhysicalMediumType: "uint32", AccessType: "uint32", DirectionType: "uint32", Bayraklar: "uint8", OperStatus: "uint32",
  AdminStatus: "uint32", MediaConnectState: "uint32", NetworkGuid: koffi.array("uint8", 16), ConnectionType: "uint32",
  TransmitLinkSpeed: "uint64", ReceiveLinkSpeed: "uint64", InOctets: "uint64", InUcastPkts: "uint64", InNUcastPkts: "uint64",
  InDiscards: "uint64", InErrors: "uint64", InUnknownProtos: "uint64", InUcastOctets: "uint64", InMulticastOctets: "uint64",
  InBroadcastOctets: "uint64", OutOctets: "uint64", OutUcastPkts: "uint64", OutNUcastPkts: "uint64", OutDiscards: "uint64",
  OutErrors: "uint64", OutUcastOctets: "uint64", OutMulticastOctets: "uint64", OutBroadcastOctets: "uint64", OutQLen: "uint64",
});
let GetIfTable2 = null, FreeMibTable = null;
try {
  const iphlp = koffi.load("iphlpapi.dll");
  GetIfTable2 = iphlp.func("uint32 __stdcall GetIfTable2(_Out_ void **tablo)");
  FreeMibTable = iphlp.func("void __stdcall FreeMibTable(void *tablo)");
} catch { /* yoksa ağ widget'ı görünmez */ }
const AG_SATIR = koffi.sizeof(MIB_IF_ROW2), AG_ALAN = {};
for (const a of ["Bayraklar", "OperStatus", "InOctets", "OutOctets"]) AG_ALAN[a] = koffi.offsetof(MIB_IF_ROW2, a);
export function agSayaclari() {
  if (!GetIfTable2 || AG_SATIR !== 1352) return null;
  const c = [null];
  if (GetIfTable2(c) !== 0 || !c[0]) return null;
  try {
    const n = Math.min(koffi.decode(c[0], "uint32"), 512);
    let alinan = 0, gonderilen = 0, sayilan = 0;
    for (let i = 0; i < n; i++) {
      const b = 8 + i * AG_SATIR; // NumEntries (4 bayt) + hizalama, sonra satırlar
      const bayrak = koffi.decode(c[0], b + AG_ALAN.Bayraklar, "uint8");
      if (!(bayrak & 1) || (bayrak & 2) || koffi.decode(c[0], b + AG_ALAN.OperStatus, "uint32") !== 1) continue; // donanım, süzgeç değil, açık
      alinan += Number(koffi.decode(c[0], b + AG_ALAN.InOctets, "uint64"));
      gonderilen += Number(koffi.decode(c[0], b + AG_ALAN.OutOctets, "uint64"));
      sayilan++;
    }
    return sayilan ? { alinan, gonderilen } : null;
  } finally { FreeMibTable(c[0]); }
}

// =====================================================================
// AĞ KARTLARI (kart YD A1): GetAdaptersInfo (iphlpapi.dll, resmî, izin istemez). Sadece okuma. Telefona verilecek adresi seçmek için
// (ag.js): internete / eve çıkan kartın ağ geçidi vardır, sanal ağlarınki çoğunlukla yoktur. Döner: [{ kimlik, adresler, gecitler }]; okunamazsa [].
// =====================================================================
const IP_YAZI = koffi.struct("YS_IP_ADDR_STRING", { Next: "void *", IpAddress: koffi.array("char", 16), IpMask: koffi.array("char", 16), Context: "uint32" });
const KART = koffi.struct("YS_IP_ADAPTER_INFO", {
  Next: "void *", ComboIndex: "uint32", AdapterName: koffi.array("char", 260), Description: koffi.array("char", 132), AddressLength: "uint32",
  Address: koffi.array("uint8", 8), Index: "uint32", Type: "uint32", DhcpEnabled: "uint32", CurrentIpAddress: "void *", IpAddressList: IP_YAZI, GatewayList: IP_YAZI,
  DhcpServer: IP_YAZI, HaveWins: "int", PrimaryWinsServer: IP_YAZI, SecondaryWinsServer: IP_YAZI, LeaseObtained: "int64", LeaseExpires: "int64",
});
let GetAdaptersInfo = null;
try { GetAdaptersInfo = koffi.load("iphlpapi.dll").func("uint32 __stdcall GetAdaptersInfo(void *liste, _Inout_ uint32 *boy)"); } catch { /* yoksa sıralama ağ geçidisiz */ }
const ERROR_BUFFER_OVERFLOW = 111;
export function agKartlari() {
  if (!GetAdaptersInfo) return [];
  const boy = [16384];
  let b = Buffer.alloc(boy[0]), s = GetAdaptersInfo(b, boy);
  if (s === ERROR_BUFFER_OVERFLOW) { b = Buffer.alloc(boy[0]); s = GetAdaptersInfo(b, boy); }
  if (s !== 0) return [];
  const yazilar = (y) => { const l = []; for (let n = 0; y && n < 32; n++) { if (y.IpAddress && y.IpAddress !== "0.0.0.0") l.push(y.IpAddress); y = y.Next ? koffi.decode(y.Next, IP_YAZI) : null; } return l; };
  const liste = [];
  for (let k = koffi.decode(b, KART), n = 0; k && n < 64; n++) {
    liste.push({ kimlik: k.AdapterName.toUpperCase(), adresler: yazilar(k.IpAddressList), gecitler: yazilar(k.GatewayList) });
    k = k.Next ? koffi.decode(k.Next, KART) : null;
  }
  return liste;
}

// =====================================================================
// AĞIN TÜRÜ (kart YD A2): INetworkListManager (netlistmgr.h, resmî COM arayüzü; izin istemez). Sadece okuma: program ağ türünü değiştirmez.
// Döner: Map(kart kimliği → "ortak" | "ozel" | "etki" (iş yeri etki alanı)). Ağın adı okunmaz.
// =====================================================================
const CLSID_NetworkListManager = guid("DCB00C01-570F-4A9B-8D69-199FDBA5723B"), IID_INetworkListManager = guid("DCB00000-570F-4A9B-8D69-199FDBA5723B");
const AG_TURU = ["ortak", "ozel", "etki"]; // NLM_NETWORK_CATEGORY
const Siradaki = koffi.proto("int32 __stdcall YS_EnumNext(void *o, uint32 n, _Out_ void **oge, _Out_ uint32 *alinan)");
const KartKimligi = koffi.proto("int32 __stdcall YS_GetAdapterId(void *o, _Out_ uint8 *kimlik)");
const guidYazi = (b) => { const h = (o, n) => b.subarray(o, o + n).toString("hex"); const t = (o, n) => Buffer.from(b.subarray(o, o + n)).reverse().toString("hex");
  return `{${t(0, 4)}-${t(4, 2)}-${t(6, 2)}-${h(8, 2)}-${h(10, 6)}}`.toUpperCase(); };
export function agTurleri() {
  const sonuc = new Map(), c = [null];
  comBaslat();
  hr(CoCreateInstance(CLSID_NetworkListManager, null, CLSCTX_ALL, IID_INetworkListManager, c), "Ağ listesi okunamadı");
  const yonetici = c[0]; let liste = null;
  try {
    liste = nesneAl(yonetici, 9, F.Nesne, "Ağ bağlantıları okunamadı"); // GetNetworkConnections
    for (let i = 0; i < 64; i++) {
      const b = [null], n = [0];
      if (cagir(liste, 8, Siradaki, 1, b, n) !== 0 || !b[0]) break; // IEnumNetworkConnections::Next
      let ag = null;
      try {
        const kimlik = Buffer.alloc(16), tur = [0];
        hr(cagir(b[0], 12, KartKimligi, kimlik), "Ağ kartı okunamadı"); // INetworkConnection::GetAdapterId
        ag = nesneAl(b[0], 7, F.Nesne, "Ağ okunamadı"); // INetworkConnection::GetNetwork
        hr(cagir(ag, 18, F.Tam, tur), "Ağın türü okunamadı"); // INetwork::GetCategory
        if (AG_TURU[tur[0]]) sonuc.set(guidYazi(kimlik), AG_TURU[tur[0]]);
      } finally { birak(ag); birak(b[0]); }
    }
  } finally { birak(liste); birak(yonetici); }
  return sonuc;
}
