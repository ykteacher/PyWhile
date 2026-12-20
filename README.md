# PyWhile — İnteraktif Python `while` Döngüsü Rehberi

Python'daki `while` döngüsünü adım adım görselleştirerek, canlı kod editörüyle ve 10 uygulamalı senaryo/alıştırmayla öğrenmek için hazırlanmış modern, kurulum gerektirmeyen statik web uygulaması.

## Özellikler

- **İnteraktif Öğrenme Rehberi**: Canlı döngü simülatörü, üç temel yapı taşı, `break` / `continue` / `while...else` anlatımı ve `while` vs `for` karşılaştırması.
- **10 Uygulamalı Senaryo ve Doğrulamalı Alıştırma**: Başlangıçtan ileri seviyeye gerçek hayat örnekleri, ipuçları ve otomatik test doğrulaması.
- **Canlı Kod Editörü ve Adım İzleyici**: Sözdizimi renklendirme, satır numaraları, otomatik girinti, `Tab`/`Shift+Tab`, `Ctrl+Enter` ile çalıştırma, sonsuz döngü koruması ve `input()` kuyruğu.
- **Görsel Akış Diyagramı ve Değişken İzleyici**: Her çalıştırma adımında aktif akış dalını ve değişken değerlerini anlık takip etme.
- **Koyu / Açık Tema ve İlerleme Kaydı**: Alıştırma ilerlemesi tarayıcıda (`localStorage`) saklanır.
- **Şifre Kasası ve Yönlendirme**: Öğrenciler en az 6 geçerli şifre topladığında veya deftere not aldıkları şifreleri **Şifreler** sekmesine girdiğinde hedef web sayfasının kilidi açılır. Yönlendirilecek bağlantıyı `src/data/scenarios.ts` dosyasındaki `VAULT_TARGET_URL` satırından kolayca değiştirebilirsiniz.

## Yerelde Çalıştırma

```bash
npm install
npm run dev
```

Üretim derlemesi almak için:

```bash
npm run build
```

## GitHub Üzerinden Vercel ile Yayınlama

Bu proje tamamen istemci taraflı (statik Vite/React) olarak çalıştığı için herhangi bir sunucu veya API anahtarı gerektirmez.

1. Projeyi GitHub deponuza gönderin (`git push`).
2. [Vercel](https://vercel.com) panelinde **Add New → Project** seçeneğine tıklayın ve GitHub deponuzu içe aktarın.
3. Vercel, `vercel.json` dosyasını otomatik tanıyacaktır (`Build Command: npm run build`, `Output Directory: dist`). **Deploy** düğmesine tıklayın ve uygulamanız birkaç saniye içinde yayına alınsın.
