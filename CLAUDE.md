# Clode - Cizgi Film Produksiyon Sistemi

## Proje Ozeti
Turk kultur ve otomotiv tarihini anlatan kisa cizgi film / belgesel videoları uretim hatti.
Hedef: YouTube Shorts (dikey 1080x1920, 60 fps).

## Mimari

### Render Pipeline
```
Senaryo -> Sahne JS -> HTML Canvas -> Playwright (kare yakalama) -> ffmpeg -> MP4
```

1. **Sahne tanimi**: Her sahne `render/` altinda JS dosyasinda tanimlanir
2. **Canvas render**: `render(t)` fonksiyonu t (saniye) anindaki kareyi cizer
3. **Kare yakalama**: `drive.js` Playwright ile her kareyi yakalar (JPEG 0.95 kalite)
4. **Video birlestirme**: ffmpeg ile libx264, CRF 16, 60 fps
5. **Ses**: `tools/audio.py` ile muzik, efekt, seslendirme eklenir

### Dizin Yapisi
```
toros/
  render/
    index.html          # Station wagon sahneleri icin ana sayfa
    keci.html           # Keci sahneleri icin (tum script'leri yukler)
    scene.js            # Ana sahne motoru + sahne tanimlari (S1-S8)
    real.js             # "Realistic cartoon" stil katmani (ink, hatch, paper)
    style.js            # Illustration stil override'lari
    keci.js             # Keci projesi sahneleri
    scenes2.js          # Ek sahneler
    gpt.js              # GPT ile olusturulan sahneler
    drive.js            # Playwright render driver
  assets/
    sprites/            # Araba sprite'lari (renk varyantlari)
      side_meta.json    # Sprite olculeri, tekerlek pozisyonlari, pxPerM
      side_station_*.png
      side_sedan_*.png
      wheel_hi.png, wheel_sedan.png
      front_*.png
    src/                # Kaynak gorseller (referans cizimler)
    gpt/                # GPT ile olusturulan arka plan gorselleri
    fonts/              # Inter font ailesi (Black, Bold, ExtraBold)
  tools/                # Python yardimci scriptler
    audio.py            # Ses miksi
    prep_side.py        # Sprite hazirlama
  out/                  # Render ciktilari
```

## Temel Kurallar (HATALI OLMA!)

### Canvas Sistemi
- **Canvas boyutu**: DAIMA `W = 1080, H = 1920` (dikey shorts)
- **render(t) DETERMINISTIC**: Ayni t degeri her zaman ayni kareyi uretmeli
- **Global fonksiyonlar**: `sky()`, `cloud()`, `mountains()`, `road()`, `grass()`, `drawCar()`, `txt()`, `chip()` etc. zaten scene.js'de tanimli
- **Style override'lar**: real.js ve style.js ayni isimli fonksiyonlari override eder (cloud, sky, mountains, poplar, etc.)

### Araba Cizimi - drawCar()
```js
drawCar(g, {
  kind: 'station' | 'sedan',   // Araba tipi
  color: 'white'|'red'|'green'|'blue'|'black'|'taxi'|'police',
  x: number,       // Ekran piksel - araba merkezi
  gy: number,      // Zemin cizgisi piksel (tekerlekler buraya oturur)
  ppm: number,     // Piksel/metre (perspektif olcegi, tipik: 200-210)
  dist: number,    // Metre cinsinden yuvarlanma mesafesi (tekerlek donusu)
  v: number,       // m/s hiz (tekerlek blur + egzoz icin)
  t: number,       // Zaman (polis isigi, egzoz animasyonu)
  // Opsiyonel:
  chains: bool,    // Kar zinciri
  noExhaust: bool, // Egzoz dumani kapatma
  bob: number,     // Supansiyon sallanma carpani (default 1)
  bodyBlur: number // Govde blur (hareket etkisi)
})
```

### Tekerlek Fizigi - KRITIK
- Tekerlek donusu **fiziksel**: `aci = mesafe / lastik_yaricapi`
- Station wagon: rTire = 114 px, pxPerM = 378.4, rM = 0.3013 m
- Sedan: rTire = 121.5 px, pxPerM = 382.5, rM = 0.3177 m
- 60 fps + 360 derece shutter hareketi bulaniklik (stroboskop yok)
- Tekerlek ile yol cizgileri AYNI mesafe birimini kullanmali

### Hareket Sistemi - makeMotion()
```js
// Hiz fonksiyonundan pozisyon integratoru olusturur
const M = makeMotion(
  t => hizFonksiyonu(t),  // m/s cinsinden hiz (zaman fonksiyonu)
  sure,                    // Toplam sure (saniye)
  baslangicX               // Baslangic pozisyonu (metre)
);
// Kullanim:
M.pos(t)  // t anindaki pozisyon (metre)
M.vel(t)  // t anindaki hiz (m/s)
```

### Yardimci Fonksiyonlar
```js
seg(t, a, b)      // t'nin [a,b] araliginda 0-1 normalize degeri
smooth(k)          // k*k*(3-2*k) yumusak gecis
easeOut(k)         // 1-(1-k)^3
easeIn(k)          // k^3
easeOutBack(k)     // Geri sekmeli ease
lerp(a, b, k)      // Lineer interpolasyon
clamp(x, min, max) // Deger sinirlandirma
hash(n)            // Deterministic pseudo-random 0-1
```

### Sahne Zamanlama Sistemi
```js
const S = { a: baslangicSaniye, b: bitisSaniye };
// lt = t - S.a (yerel zaman, 0'dan baslar)
// seg(lt, 0, 0.5) -> ilk 0.5 saniyede 0'dan 1'e gecis (fade-in)
```

### Metin ve UI
```js
txt(g, 'METIN', x, y, {
  size: 64, font: 'IBlack',
  fill: '#fff', stroke: '#000', sw: 10,
  alpha: 1, scale: 1, rot: 0,
  shadow: 0, align: 'center', base: 'alphabetic'
});
chip(g, 'ETİKET', x, y, {
  size: 40, bg: '#1c1a17', fill: '#fff',
  border: '#ffd84a', alpha: 1
});
```

### Dunya Olusturma - villageWorld()
```js
villageWorld(g, camM, ppm, t, {
  horizon: 930,         // Ufuk cizgisi (piksel)
  skyTop: '#6fb1e0',    // Gokyuzu gradyan renkleri
  skyMid: '#a7d3ee',
  skyBot: '#dcefee',
  sunX: 860, sunY: 300, sunR: 62,
  roadY0: 1120,         // Yol ust kenari
  roadY1: 1330,         // Yol alt kenari
  poles: true,           // Elektrik direkleri
  fieldCols: ['#b8cf6a', '#a9c45b', '#d7c46a', '#c3d27a']
});
```

### Parallax Sistemi
- `layer(g, camPx, parallaxFaktor, aralik, ciziFunc, seed)` tekrarlanan elemanlar icin
- Parallax faktorleri: 0.03 (bulutlar) - 1.0 (yol) - 1.15 (cim detaylari)
- camPx = camM * ppm (kamera pozisyonu piksele cevirilir)

## Render Komutlari

### Onizleme (belirli kareler)
```bash
cd toros
python3 -m http.server 8765 &
cd render && node drive.js preview ../out/frames 0 2.5 5 10 15
```

### Tam video render
```bash
cd toros/render
node drive.js video ../out/video.mp4 0 3540  # 3540 = 59s * 60fps
```

### Keci projesi render
```bash
PAGE=keci.html node drive.js video ../out/keci.mp4 0 3600
```

## Yeni Sahne Olusturma Sablonu

```js
// SN: [sahne_adi] [baslangic]-[bitis] saniye
const SN = { a: BASLANGIC, b: BITIS };
const MN = makeMotion(t => HIZ_FONKSIYONU, SURE, X0);

function sceneN(g, t) {
  const lt = t - SN.a;      // Yerel zaman
  const ppm = 205;           // Piksel/metre
  const camM = MN.pos(lt);   // Kamera pozisyonu (metre)

  // 1. Arka plan
  villageWorld(g, camM, ppm, t, { /* parametreler */ });

  // 2. Araba(lar)
  const carX = (MN.pos(lt) - camM) * ppm + W / 2;
  drawCar(g, {
    kind: 'station', color: 'white',
    x: carX, gy: 1290, ppm,
    dist: MN.pos(lt), v: MN.vel(lt), t
  });

  // 3. Metin / UI
  chapter(g, t, SN.a + 0.1, SN.b, 'BASLIK', 'Alt baslik');
  captions(g, t);

  // 4. Son islem (grain + vignette)
  finish(g, t);
}
```

## Hibrit Adobe Express Pipeline

### Statik sahne tasarimi icin Adobe Express kullan:
1. **Arka plan gorselleri**: Koy manzarasi, sehir, fabrika gibi karmasik arka planlari Adobe Express'te tasarla
2. **Baslik karti / kapak**: Profesyonel tipografi ile baslik kartlari
3. **Karakter tasarimi**: Referans karakterleri Adobe'de tasarlayip PNG olarak export et

### Animasyon icin mevcut canvas pipeline'i kullan:
1. Adobe'den alinan PNG'leri `assets/` altina koy
2. Canvas'ta `loadImg()` ile yukle
3. Parallax, hareket, tekerlek fizigi gibi dinamik ogeleri JS ile ciz

### Adobe Express Workflow:
```
1. mcp__Adobe__create_visual_design_express_skill  -> Tasarim kurallarini yukle
2. mcp__Adobe__suggest_type_palettes               -> Font secimi
3. HTML tasarimi olustur                            -> Sahne tasarimi
4. mcp__Adobe__html_export_readiness_skill          -> Dogrulama
5. mcp__Adobe__export_html_to_express               -> Express'e aktar
6. download_design                                  -> PNG/PDF export
7. PNG'yi assets/ altina koy                        -> Pipeline'a entegre
```

## Sik Yapilan Hatalar - BUNLARI YAPMA

1. **Canvas boyutunu degistirme** - DAIMA 1080x1920
2. **render(t) icinde random kullanma** - hash() kullan, Math.random() YASAK
3. **Tekerlek acisini yanlis hesaplama** - dist/rM formulu, kendi formul turetme
4. **ppm degerini tutarsiz kullanma** - Bir sahnede tek ppm degeri, tum elemanlar ayni
5. **Mevcut fonksiyonlari yeniden yazma** - drawCar, villageWorld vs. kullan
6. **loadAll() promise zincirini bozma** - Tum assetler yuklenmeden render baslamaz
7. **finish() cagirmayi unutma** - Her sahnenin sonunda grain + vignette sart
8. **Font isimlerini yanlis yazma** - IBlack, IBlackI, IXB, IBold (@ yok)
9. **Sahne zamanlamasinda bosluk birakma** - Sahneler kesiksiz olmali
10. **Yol cizgileri ile araba hizini eslestirmeme** - Ikisi de camPx ile kayar
