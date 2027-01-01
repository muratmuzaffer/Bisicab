# Bisicab — Tasarım ekibi kılavuzu

Bu belge **tasarım / arayüz** tarafında çalışan ekip arkadaşı içindir.  
Repo sahibi (Murat) deploy ve prod gizli bilgileri yönetir; sen kod ve UI üzerinde çalışırsın.

---

## 1. Ne alacaksın?

Murat senden şunları isteyecek / sana şunları verecek:

| Ne | Açıklama |
|----|----------|
| **GitHub daveti** | [muratmuzaffer/Bisicab](https://github.com/muratmuzaffer/Bisicab) reposuna **Write** erişimi |
| **Bu kılavuz** | Nasıl çalışacağın |
| *(İsteğe bağlı)* **Yerel `.env` örneği** | Sadece `NEXT_PUBLIC_…` gibi public anahtarlar — prod admin şifresi / service role **yok** |

### Almayacağın şeyler (bilerek)

- Vercel hesabı / deploy yetkisi  
- Supabase **service role** key  
- Admin şifreleri (`izulaş2026` vb.), Netgsm, session secret  
- Canlı production’a doğrudan push / deploy

Canlı siteyi güncellemek Murat’ın işi. Sen PR açarsın; o merge + deploy eder.

---

## 2. Bilgisayarına kurulum

### Gerekenler

- [Node.js](https://nodejs.org/) **20+** (LTS önerilir)
- [Git](https://git-scm.com/)
- GitHub hesabı (daveti kabul etmiş ol)

### Repoyu indir

```bash
git clone https://github.com/muratmuzaffer/Bisicab.git
cd Bisicab
npm install
```

### Shifts (panel / vardiya web) uygulamasını çalıştır

```bash
npm run dev --workspace @bisicab/shifts
```

Tarayıcı: **http://localhost:3001**

İlgili paneller:

- Biniş paneli: http://localhost:3001/panel  
- Panel admin: http://localhost:3001/panel/admin  

> Not: Admin şifresi ve canlı veri olmadan da arayüzü düzenleyebilirsin. Eksik env yüzünden bazı API’ler hata verebilir; UI/CSS çalışması için genelde sorun olmaz.

---

## 3. Ortak çalışma kuralı (çok önemli)

1. **`master` branch’ine doğrudan push etme.**
2. Her iş için yeni branch aç.
3. Bitince **Pull Request (PR)** aç.
4. Murat inceler, merge eder, **deploy’u o yapar.**

### Branch örneği

```bash
git checkout master
git pull origin master
git checkout -b design/panel-hizli-duraklar
```

İsim önerileri:

- `design/panel-ui`
- `design/mobile-home`
- `fix/panel-buton-spacing`

### Commit ve push

```bash
git add .
git status
git commit -m "Panel hızlı duraklar düzenini iyileştir"
git push -u origin design/panel-hizli-duraklar
```

Sonra GitHub’da **Compare & pull request** → base: `master` → Create PR.  
PR açıklamasına neyi değiştirdiğini ve ekran görüntüsü ekle (tasarım PR’larında çok işe yarar).

---

## 4. Projede nerede çalışacaksın?

Bu monorepo; tasarım için sık kullanılan yerler:

| Yol | Ne |
|-----|-----|
| `apps/shifts/src/components/` | Web arayüz bileşenleri (panel, market, takvim…) |
| `apps/shifts/src/app/` | Sayfalar (`/panel`, `/degisim`…) |
| `apps/shifts/src/app/globals.css` veya ilgili CSS modülleri | Genel stiller |
| `apps/mobile/` | Mobil uygulama (Expo) — mobil tasarım buradaysa |

**Panel (biniş UI) için özellikle:**

- `apps/shifts/src/components/panel-client.tsx`
- `apps/shifts/src/components/panel-picker.tsx`
- `apps/shifts/src/lib/panel-stops.ts` (durak listesi; sadece isim/sıra değişecekse dikkatli)

Backend / API / Supabase migration dosyalarına dokunma ihtiyacın yoksa dokunma; tasarım PR’ı küçük ve net kalsın.

---

## 5. Günlük alışkanlık

Her sabah / her yeni işten önce:

```bash
git checkout master
git pull origin master
git checkout -b design/yeni-is-adi
```

Böylece eski branch’te kalıp çakışma yaşamazsın.

---

## 6. Canlı site vs local

| | Local (`localhost:3001`) | Canlı (Vercel) |
|--|--------------------------|----------------|
| Kim günceller? | Sen (kendi makinen) | Sadece Murat |
| Ne için? | Tasarım denemek, PR hazırlamak | Kullanıcıların gördüğü sürüm |
| Deploy komutu | Gerekmez | Murat çalıştırır |

Canlıyı kontrol etmek için: https://bisicab-shifts.vercel.app  
(Panel: `/panel`)

---

## 7. PR checklist (göndermeden önce)

- [ ] Sadece tasarımla ilgili dosyalar değişti (gereksiz dosya / `.env` yok)
- [ ] Local’de sayfa açılıyor, bariz kırık yok
- [ ] Mobil + masaüstü (veya en azından panel için dar ekran) kontrol edildi
- [ ] PR’da kısa açıklama + mümkünse ekran görüntüsü / kısa video
- [ ] `master`’a değil, feature branch’ten PR açıldı

---

## 8. Takıldığın yerde

1. PR’a yorum yaz veya Murat’a mesaj at.  
2. Hata mesajını / ekran görüntüsünü paylaş.  
3. “Hangi dosyayı değiştirdim” + “ne bekliyordum / ne oldu” yaz.

---

## 9. Tek cümlelik özet

> Repo’yu clone’la → `design/...` branch aç → UI’yi local’de yap → push + PR → merge ve deploy Murat’ta.

İyi çalışmalar.
