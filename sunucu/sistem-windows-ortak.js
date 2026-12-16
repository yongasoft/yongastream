// yongastream · sistem-windows-ortak.js · Windows modüllerinin ortak temeli: DLL yüklemeleri ve COM çağırma yardımcıları (guid, işlev türleri F, cagir, hr, birak, nesneAl, comBaslat). Sadece sistem-windows-*.js dosyaları kullanır.
// Kapı sistem-windows.js'tir: başka dosyalar buradan değil oradan (sistem.js üzerinden) çağırır.
import koffi from "koffi";

const user32 = koffi.load("user32.dll");
const shell32 = koffi.load("shell32.dll");
const ole32 = koffi.load("ole32.dll");
const kernel32 = koffi.load("kernel32.dll");
const CoInitializeEx = ole32.func("int32 __stdcall CoInitializeEx(void *ayrilmis, uint32 tur)");
const CoCreateInstance = ole32.func("int32 __stdcall CoCreateInstance(void *clsid, void *dis, uint32 baglam, void *iid, _Out_ void **sonuc)");
const CoTaskMemFree = ole32.func("void __stdcall CoTaskMemFree(void *p)");
const PropVariantClear = ole32.func("int32 __stdcall PropVariantClear(void *pv)");
const OpenProcess = kernel32.func("void * __stdcall OpenProcess(uint32 erisim, int kalitim, uint32 pid)");
const QueryFullProcessImageNameW = kernel32.func("int __stdcall QueryFullProcessImageNameW(void *h, uint32 bayrak, void *ad, _Inout_ uint32 *boyut)");
const CloseHandle = kernel32.func("int __stdcall CloseHandle(void *h)");

function guid(s) {
  const h = s.replace(/[{}-]/g, ""), b = Buffer.alloc(16);
  b.writeUInt32LE(parseInt(h.slice(0, 8), 16), 0); b.writeUInt16LE(parseInt(h.slice(8, 12), 16), 4); b.writeUInt16LE(parseInt(h.slice(12, 16), 16), 6);
  Buffer.from(h.slice(16), "hex").copy(b, 8);
  return b;
}
const CLSCTX_ALL = 0x17, COINIT_APARTMENTTHREADED = 0x2, RPC_E_CHANGED_MODE = 0x80010106 | 0;

// İşlev türleri (ilk değişken her zaman nesnenin kendisi)
const F = {
  QI: koffi.proto("int32 __stdcall YS_QI(void *o, void *iid, _Out_ void **sonuc)"),
  Release: koffi.proto("uint32 __stdcall YS_Release(void *o)"),
  Enum: koffi.proto("int32 __stdcall YS_EnumEndpoints(void *o, int akis, uint32 durum, _Out_ void **sonuc)"),
  Varsayilan: koffi.proto("int32 __stdcall YS_DefaultEndpoint(void *o, int akis, int rol, _Out_ void **sonuc)"),
  Sayi: koffi.proto("int32 __stdcall YS_Count(void *o, _Out_ uint32 *n)"),
  Oge: koffi.proto("int32 __stdcall YS_Item(void *o, uint32 i, _Out_ void **sonuc)"),
  Activate: koffi.proto("int32 __stdcall YS_Activate(void *o, void *iid, uint32 baglam, void *param, _Out_ void **sonuc)"),
  Ozellik: koffi.proto("int32 __stdcall YS_OpenPropertyStore(void *o, uint32 erisim, _Out_ void **sonuc)"),
  Kimlik: koffi.proto("int32 __stdcall YS_GetId(void *o, _Out_ void **kimlik)"),
  Deger: koffi.proto("int32 __stdcall YS_GetValue(void *o, void *anahtar, void *deger)"),
  SeviyeYaz: koffi.proto("int32 __stdcall YS_SetLevel(void *o, float seviye, void *baglam)"),
  SeviyeOku: koffi.proto("int32 __stdcall YS_GetLevel(void *o, _Out_ float *seviye)"),
  SessizYaz: koffi.proto("int32 __stdcall YS_SetMute(void *o, int sessiz, void *baglam)"),
  SessizOku: koffi.proto("int32 __stdcall YS_GetMute(void *o, _Out_ int *sessiz)"),
  Nesne: koffi.proto("int32 __stdcall YS_GetObject(void *o, _Out_ void **sonuc)"),
  Tam: koffi.proto("int32 __stdcall YS_GetInt(void *o, _Out_ int *n)"),
  TamOge: koffi.proto("int32 __stdcall YS_ItemInt(void *o, int i, _Out_ void **sonuc)"),
  Pid: koffi.proto("int32 __stdcall YS_GetPid(void *o, _Out_ uint32 *pid)"),
  VarsayilanYap: koffi.proto("int32 __stdcall YS_SetDefaultEndpoint(void *o, const char16_t *kimlik, int rol)"),
};
// Nesnenin işlev tablosundaki n. işlevi çağırır
function cagir(o, n, tur, ...d) {
  const tablo = koffi.decode(o, "void *");
  const islev = koffi.decode(tablo, n * koffi.sizeof("void *"), "void *");
  return koffi.call(islev, tur, o, ...d);
}
// HRESULT hata ise anlaşılır bir hata verir
function hr(sonuc, ne) { if (sonuc < 0) throw new Error(ne + " (Windows hata kodu 0x" + (sonuc >>> 0).toString(16) + ")"); }
function birak(o) { if (o) try { cagir(o, 2, F.Release); } catch { /* temizlik */ } }
function nesneAl(o, n, tur, ne, ...d) { const c = [null]; hr(cagir(o, n, tur, ...d, c), ne); return c[0]; }

let comHazir = false;
// COM bu iş parçacığında bir kez başlatılır (ses ve kısayol okuma ortak kullanır)
function comBaslat() {
  if (comHazir) return;
  const s = CoInitializeEx(null, COINIT_APARTMENTTHREADED);
  if (s < 0 && s !== RPC_E_CHANGED_MODE) hr(s, "Windows COM başlatılamadı");
  comHazir = true;
}

// Öbür sistem-windows-*.js dosyalarının kullandıkları (dışarıya sistem-windows.js açar)
export { CLSCTX_ALL, CloseHandle, CoCreateInstance, CoTaskMemFree, F, OpenProcess, PropVariantClear, QueryFullProcessImageNameW, birak, cagir, comBaslat, guid, hr, kernel32, nesneAl, shell32, user32 };
