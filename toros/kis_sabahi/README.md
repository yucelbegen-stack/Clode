# KIŞ SABAHI – Video #3 Prodüksiyon Planı

## Asset Durumu Analizi

### MEVCUT (Yeniden Kullanılabilir)
| Asset | Dosya | Boyut | Not |
|-------|-------|-------|-----|
| Kırmızı sedan yan | `sprites/side_sedan_red.png` | 1664x697 | Sola bakan, tekerlek dahil |
| Kırmızı sedan ön | `sprites/front_red.png` | 1078x937 | Ön cephe |
| Sedan tekerlek | `sprites/wheel_sedan.png` | 250x250 | Jant + lastik |
| Kar yolu arka plan | `sprites/bg_snow.png` | - | Köy yolu, P sahneleri için |
| Sprite metadata | `sprites/side_meta.json` | - | Tekerlek pos, pxPerM |
| Font dosyaları | `fonts/Inter-*.otf` | - | 4 ağırlık |

### ÜRETİLMESİ GEREKEN – AI Görsel (ChatGPT / Midjourney)

#### Arka Planlar (5 adet)
| Kod | Açıklama | Öncelik |
|-----|----------|---------|
| N_BINA | 4 katlı apartman, kış sabahı, mavi saat | KRİTİK |
| M3_TARLA | Karlı tarla, kasaba kenarı | YÜKSEK |
| M4_OKUL | 90'lar ilkokul binası | YÜKSEK |
| K1_KONTAK_ONCE | Araç içi, gösterge tablosu | ORTA |
| P0 arka plan | Köy yolu, kar, çit (bg_snow.png düzenlenebilir) | DÜŞÜK |

#### Karakter Sprite Sheet'leri (15 adet) – EN KRİTİK
| Kod | Karakter | Kare | Poz |
|-----|----------|------|-----|
| CH0_KADRO_KIS | 5 kişi | 1 | Ön, tam boy, yan yana |
| G1_GOZ_KIRPMA | Baba+Anne+Oğul | 2x3 | Göz açık / kapalı |
| C01_BABA_KAZIMA | Baba | 4 | Yan, buz kazıma döngüsü |
| C02_OGUL_KOS | Oğul | 4 | Yan, koşma döngüsü |
| C03_ANNE_YURU | Anne | 4 | Yan, çaydanlıkla yürüme |
| C05_HASAN_YURU | Hasan Amca | 4 | Yan, terlikle hızlı yürüme |
| C06_GENC_YURU | Genç komşu | 4 | Yan, hızlı yürüme |
| C07_HASAN_IT | Hasan Amca | 4+1 | Yan sol, itme + durma |
| C08_GENC_IT | Genç komşu | 4+1 | Yan sol, itme + durma |
| C09_OGUL_IT | Oğul | 4+1 | Yan sol, itme + durma |
| C14_ANNE_DOKME | Anne | 2 | Yan sol, su dökme |
| C15_SEVINC | 3 kişi | 4 | Ön, sevinç (kol yukarı) |
| C12_OGUL_OKULA_KOS | Oğul | 4 | Arkadan, koşma |
| C13_TILKI | Tilki | 2+4 | Yan, durma + koşma |
| C16_BABA_DIREKSIYON | Baba | 2 | Arkadan görünüm, A/B |

#### Kompozit Sahneler (8 adet)
| Kod | İçerik | Kullanım |
|-----|--------|----------|
| N_S1_KARLI | Bina + araba karlı | Açılış sahnesi |
| N_YAN_CIZIM | Yan araba + baba + oğul cama çizim | Duygusal sahne |
| N_YAN_BABA | Yan araba + sadece baba | Geçiş |
| N_S6_KAPUT | Kaput açık + anne su döker + baba | Motor sahnesi |
| P0_PATINAJ | Araba karda patinaj | Gerilim |
| P2_ZINCIR_YERDE | Baba zincir yerde | Zincir takma |
| P1_ZINCIR_TAKILI | Baba zincir takıyor | Zincir takma |
| F1_AILE_FOTO | Aile fotoğrafı çizgi film | Final |

## Canvas ile Çizilebilecekler (Kod ile)
- Kar yağışı efekti (partiküller)
- Mavi saat ışığı (gradient + overlay)
- Buğu efekti (cam üstünde)
- Nefes buharı
- Far ışığı (radial gradient)
- Zincir takılı tekerlek (mevcut chains parametresi var!)
- Duman/buhar
- Metin ve altyazılar

## Sahne Zamanlaması (Tahmini 75-90 sn)

| # | Sahne | Süre | Açıklama |
|---|-------|------|----------|
| S1 | Açılış | 0-6 | Karlı araba + bina, hook metin |
| S2 | Cam kazıma | 6-14 | Baba cam kazır, oğul gelir |
| S3 | Kontak | 14-20 | Anahtar sekansı (K1-K3), motor çalışmaz |
| S4 | Cama çizim | 20-26 | Oğul buğuya araba çizer |
| S5 | Anne gelir | 26-32 | Anne çaydanlıkla gelir |
| S6 | Kaput/sıcak su | 32-38 | Karbüratöre sıcak su |
| S7 | Motor çalışır | 38-42 | Sevinç, hareket |
| S8 | Yolculuk | 42-52 | Tarla, kar, patinaj |
| S9 | Zincir takma | 52-60 | Hasan + komşu yardım |
| S10 | İtme | 60-68 | Hep birlikte iterler |
| S11 | Okula varış | 68-76 | Okul, oğul koşar, tilki |
| S12 | Final | 76-82 | Aile fotoğrafı, CTA |
