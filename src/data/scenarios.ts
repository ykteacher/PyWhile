export type Difficulty = 'Başlangıç' | 'Orta' | 'İleri';

/**
 * En az 6 doğru şifre toplandığında yönlendirilecek hedef web sayfası.
 * Öğretmenler kendi Google Form, sertifika veya görev sayfası bağlantısını buraya yazabilir.
 */
export const VAULT_TARGET_URL = 'https://py-09.vercel.app/';

export const VAULT_TARGET_LABEL = 'Gizli Sayfaya Git';
export const REQUIRED_CODES_COUNT = 6;

export interface ExerciseCheck {
  passed: boolean;
  label: string;
  detail: string;
}

export interface ExerciseData {
  title: string;
  prompt: string;
  requirements: string[];
  starterCode: string;
  solutionCode: string;
  hint: string;
  defaultInputs?: string[];
  expectedOutputPreview: string;
  validate: (code: string, output: string, error: string | null) => ExerciseCheck[];
}

export interface Scenario {
  id: number;
  slug: string;
  title: string;
  shortTitle: string;
  difficulty: Difficulty;
  concept: string;
  readTime: string;
  summary: string;
  takeaway: string;
  code: string;
  defaultInputs?: string[];
  inputHelp?: string;
  exercise: ExerciseData;
}

export interface PlaygroundSnippet {
  id: string;
  label: string;
  code: string;
  inputs?: string[];
}

function usesWhile(code: string): ExerciseCheck {
  const cleaned = code
    .split('\n')
    .map((l) => l.split('#')[0])
    .join('\n');
  const ok = /\bwhile\b/.test(cleaned);
  return {
    passed: ok,
    label: 'while döngüsü',
    detail: ok
      ? 'while döngüsü kullanıldı.'
      : 'Çözümde while döngüsü kullanmalısınız.',
  };
}

function noRuntimeError(error: string | null): ExerciseCheck {
  return {
    passed: !error,
    label: 'Hatasız çalışma',
    detail: !error ? 'Kod hata vermeden çalıştı.' : `Hata: ${error}`,
  };
}

function normalizeLines(output: string): string[] {
  return output
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
}

export const SCENARIOS: Scenario[] = [
  {
    id: 1,
    slug: 'temel-sayac',
    title: "1'den 5'e Sayma",
    shortTitle: 'Temel Sayaç',
    difficulty: 'Başlangıç',
    concept: 'Sayaç',
    readTime: '2 dk',
    summary: 'Koşul doğru olduğu sürece kod tekrar eder ve her turda sayaç 1 artar.',
    takeaway: 'sayac += 1 satırını unutursanız döngü durmaz.',
    code: `sayac = 1

while sayac <= 5:
    print("Adım:", sayac)
    sayac += 1

print("Bitti!")`,
    exercise: {
      title: 'Çift Sayıları Yazdır',
      prompt: "2'den başlayıp 10'a kadar (10 dahil) çift sayıları yazdırın.",
      requirements: ['while kullanın', '2, 4, 6, 8, 10 yazdırın'],
      starterCode: `sayi = 2

while sayi <= 10:
    print(sayi)
    # sayi değişkenini 2 artırın
`,
      solutionCode: `sayi = 2

while sayi <= 10:
    print(sayi)
    sayi += 2`,
      hint: 'Her turda ekrana yazdırdıktan sonra sayıyı ikişer büyütecek bir artırma işlemi ekleyin.',
      expectedOutputPreview: '2\n4\n6\n8\n10',
      validate: (code, output, error) => {
        const lines = normalizeLines(output);
        const expected = ['2', '4', '6', '8', '10'];
        const match = JSON.stringify(lines) === JSON.stringify(expected);
        return [
          noRuntimeError(error),
          usesWhile(code),
          {
            passed: match,
            label: 'Çıktı kontrolü',
            detail: match
              ? '2, 4, 6, 8, 10 doğru yazdırıldı.'
              : `Beklenen: 2, 4, 6, 8, 10 — Bulunan: ${lines.join(', ') || '(boş)'}`,
          },
        ];
      },
    },
  },
  {
    id: 2,
    slug: 'geri-sayim',
    title: 'Geri Sayım',
    shortTitle: 'Geri Sayım',
    difficulty: 'Başlangıç',
    concept: 'Azaltma',
    readTime: '2 dk',
    summary: 'Sayaç her turda 1 azaltılarak geriye doğru sayım yapılır.',
    takeaway: 'Döngü bitince girintisiz satırlar çalışır.',
    code: `kalan = 5

while kalan > 0:
    print("Kalan:", kalan)
    kalan -= 1

print("Başladı!")`,
    exercise: {
      title: "5'ten Geriye Say",
      prompt: "5'ten 1'e kadar geri sayıp yazdırın. Döngü bitince \"Başladı!\" yazdırın.",
      requirements: ['while kullanın', '5, 4, 3, 2, 1 ve sonra "Başladı!" yazdırın'],
      starterCode: `sure = 5

while sure >= 1:
    print(sure)
    sure -= 1

# Döngü bitince "Başladı!" yazdırın
`,
      solutionCode: `sure = 5

while sure >= 1:
    print(sure)
    sure -= 1

print("Başladı!")`,
      hint: 'Döngü bittikten sonra bir kez çalışması için yazdırma komutunu girinti olmadan döngünün dışına ekleyin.',
      expectedOutputPreview: '5\n4\n3\n2\n1\nBaşladı!',
      validate: (code, output, error) => {
        const lines = normalizeLines(output);
        const expected = ['5', '4', '3', '2', '1', 'Başladı!'];
        const match = JSON.stringify(lines) === JSON.stringify(expected);
        return [
          noRuntimeError(error),
          usesWhile(code),
          {
            passed: match,
            label: 'Çıktı kontrolü',
            detail: match
              ? 'Geri sayım ve "Başladı!" mesajı doğru.'
              : `Beklenen: 5, 4, 3, 2, 1, Başladı! — Bulunan: ${lines.join(', ') || '(boş)'}`,
          },
        ];
      },
    },
  },
  {
    id: 3,
    slug: 'toplam-hesabi',
    title: 'Sayıların Toplamı',
    shortTitle: 'Toplam Hesabı',
    difficulty: 'Başlangıç',
    concept: 'Toplam değişkeni',
    readTime: '2 dk',
    summary: 'Döngü dışında 0 olarak başlatılan toplam değişkenine her turda sayı eklenir.',
    takeaway: 'toplam = 0 her zaman while satırından önce yazılır.',
    code: `sayi = 1
toplam = 0

while sayi <= 5:
    toplam += sayi
    print("Sayı:", sayi, "| Toplam:", toplam)
    sayi += 1

print("Sonuç:", toplam)`,
    exercise: {
      title: "1'den 5'e Toplam",
      prompt: "1'den 5'e kadar olan sayıların toplamını (15) bulup yazdırın.",
      requirements: ['while kullanın', 'Çıktıda 15 yazdırın'],
      starterCode: `sayi = 1
toplam = 0

while sayi <= 5:
    # toplam değişkenine sayi ekleyin
    sayi += 1

print(toplam)`,
      solutionCode: `sayi = 1
toplam = 0

while sayi <= 5:
    toplam += sayi
    sayi += 1

print(toplam)`,
      hint: 'Sayı bir artırılmadan önce o anki değerini biriktirme değişkenine eklemeyi düşünün. (+= operatörünü kullanabilirsiniz.)',
      expectedOutputPreview: '15',
      validate: (code, output, error) => {
        const lines = normalizeLines(output);
        const ok = lines.some((l) => l.includes('15'));
        return [
          noRuntimeError(error),
          usesWhile(code),
          {
            passed: ok,
            label: 'Doğru toplam (15)',
            detail: ok
              ? 'Toplam 15 olarak doğru hesaplandı.'
              : `Çıktıda 15 bekleniyordu — Bulunan: ${lines.join(', ') || '(boş)'}`,
          },
        ];
      },
    },
  },
  {
    id: 4,
    slug: 'sifre-kontrol',
    title: 'Şifre Kontrolü',
    shortTitle: 'Şifre Kontrolü',
    difficulty: 'Orta',
    concept: 'break',
    readTime: '2 dk',
    summary: 'Doğru şifre girildiğinde break komutu döngüyü hemen durdurur.',
    takeaway: 'while...else yapısında else, break çalışmazsa devreye girer.',
    code: `dogru_sifre = "kodla"
hak = 3

while hak > 0:
    girilen = input("Şifre: ")
    if girilen == dogru_sifre:
        print("Giriş başarılı!")
        break
    hak -= 1
    print("Hatalı. Kalan hak:", hak)
else:
    print("Haklar bitti.")`,
    defaultInputs: ['1111', 'kodla'],
    inputHelp: 'Her satır sırayla input() olarak okunur.',
    exercise: {
      title: 'Doğru Şifreyi Yakala',
      prompt: 'Girilen şifre "1234" ise "Doğru" yazdırıp break ile döngüden çıkın.',
      requirements: ['while ve break kullanın', '"Doğru" yazdırın'],
      starterCode: `dogru = "1234"
hak = 3

while hak > 0:
    tahmin = input("Şifre: ")
    # tahmin dogru ise "Doğru" yazdırıp break ile çıkın
    hak -= 1
`,
      solutionCode: `dogru = "1234"
hak = 3

while hak > 0:
    tahmin = input("Şifre: ")
    if tahmin == dogru:
        print("Doğru")
        break
    hak -= 1`,
      hint: 'Girilen tahminin doğru şifreye eşit olup olmadığını kontrol eden bir koşul kurun. Eşitse mesaj yazdırıp döngüyü sonlandırın.',
      defaultInputs: ['0000', '1234'],
      expectedOutputPreview: 'Şifre: 0000\nŞifre: 1234\nDoğru',
      validate: (code, output, error) => {
        const hasBreak = /\bbreak\b/.test(code);
        const hasOk = output.includes('Doğru');
        return [
          noRuntimeError(error),
          usesWhile(code),
          {
            passed: hasBreak,
            label: 'break kullanımı',
            detail: hasBreak ? 'break kullanıldı.' : 'Döngüden çıkmak için break ekleyin.',
          },
          {
            passed: hasOk,
            label: 'Çıktı kontrolü',
            detail: hasOk
              ? '"Doğru" çıktısı üretildi.'
              : 'Çıktıda "Doğru" yazısı görülmedi.',
          },
        ];
      },
    },
  },
  {
    id: 5,
    slug: 'sayi-tahmin',
    title: 'Sayı Tahmin Oyunu',
    shortTitle: 'Sayı Tahmin',
    difficulty: 'Orta',
    concept: 'while True',
    readTime: '2 dk',
    summary: 'Kaç deneme yapılacağı belli değilken while True ve break birlikte kullanılır.',
    takeaway: 'while True içinde mutlaka bir break olmalıdır.',
    code: `gizli = 7

while True:
    tahmin = int(input("Tahmin: "))
    if tahmin < gizli:
        print("Daha büyük girin")
    elif tahmin > gizli:
        print("Daha küçük girin")
    else:
        print("Bildiniz!")
        break`,
    defaultInputs: ['3', '9', '7'],
    inputHelp: 'Tahmin sırası. 7 girilince oyun biter.',
    exercise: {
      title: 'Gizli Sayıyı Bul',
      prompt: 'Gizli sayı 7 girilene kadar tahmin alın. 7 girildiğinde "Bulundu" yazdırıp çıkın.',
      requirements: ['while True ve break kullanın', '7 girilince "Bulundu" yazdırın'],
      starterCode: `gizli = 7

while True:
    tahmin = int(input("Tahmin: "))
    # tahmin gizli sayıya eşitse "Bulundu" yazdırıp break ekleyin
`,
      solutionCode: `gizli = 7

while True:
    tahmin = int(input("Tahmin: "))
    if tahmin == gizli:
        print("Bulundu")
        break`,
      hint: 'Kullanıcının tahmini ile gizli sayıyı karşılaştırın. Eşitlik sağlandığında sonucu ekrana yazdırıp sonsuz döngüden çıkış yapın.',
      defaultInputs: ['2', '5', '7'],
      expectedOutputPreview: 'Tahmin: 2\nTahmin: 5\nTahmin: 7\nBulundu',
      validate: (code, output, error) => {
        const ok = output.includes('Bulundu');
        return [
          noRuntimeError(error),
          usesWhile(code),
          {
            passed: ok,
            label: 'Çıktı kontrolü',
            detail: ok
              ? 'Gizli sayı 7 bulunduğunda "Bulundu" yazdırıldı.'
              : 'Çıktıda "Bulundu" yazısı bekleniyor.',
          },
        ];
      },
    },
  },
  {
    id: 6,
    slug: 'if-ile-filtreleme',
    title: 'while İçinde if Kullanımı',
    shortTitle: 'Koşullu Seçim',
    difficulty: 'Orta',
    concept: 'while + if',
    readTime: '2 dk',
    summary: 'while döngüsünde if kullanarak sadece şartı sağlayan sayıları yazdırabiliriz.',
    takeaway: 'sayi += 1 her zaman if bloğunun dışında olmalıdır.',
    code: `sayi = 1

while sayi <= 10:
    if sayi % 2 == 0:
        print("Çift:", sayi)
    sayi += 1`,
    exercise: {
      title: 'Tek Sayıları Yazdır',
      prompt: "1'den 9'a kadar (9 dahil) tek sayıları yazdırın.",
      requirements: ['while ve if kullanın', '1, 3, 5, 7, 9 yazdırın'],
      starterCode: `sayi = 1

while sayi <= 9:
    # sayi tek ise yazdırın (sayi % 2 == 1)
    sayi += 1
`,
      solutionCode: `sayi = 1

while sayi <= 9:
    if sayi % 2 == 1:
        print(sayi)
    sayi += 1`,
      hint: 'Bir sayının tek olduğunu anlamak için 2 ile bölümünden kalana (%) bakabilirsiniz. Sadece bu koşul sağlandığında sayıyı yazdırın.',
      expectedOutputPreview: '1\n3\n5\n7\n9',
      validate: (code, output, error) => {
        const lines = normalizeLines(output);
        const expected = ['1', '3', '5', '7', '9'];
        const hasIf = /\bif\b/.test(code);
        const match = JSON.stringify(lines) === JSON.stringify(expected);
        return [
          noRuntimeError(error),
          usesWhile(code),
          {
            passed: hasIf,
            label: 'if kullanımı',
            detail: hasIf ? 'if koşulu kullanıldı.' : 'Tek sayıları seçmek için if kullanın.',
          },
          {
            passed: match,
            label: 'Çıktı kontrolü',
            detail: match
              ? '1, 3, 5, 7, 9 doğru yazdırıldı.'
              : `Beklenen: 1, 3, 5, 7, 9 — Bulunan: ${lines.join(', ') || '(boş)'}`,
          },
        ];
      },
    },
  },
  {
    id: 7,
    slug: 'basamak-sayma',
    title: 'Basamak Sayma',
    shortTitle: 'Basamak Sayma',
    difficulty: 'Orta',
    concept: 'Tam bölme (//)',
    readTime: '3 dk',
    summary: 'Sayı her turda 10 ile tam bölünerek (// 10) basamakları tek tek sayılır.',
    takeaway: 'Sayı 0 olduğunda tüm basamaklar bitmiş demektir.',
    code: `sayi = 4729
basamak = 0

while sayi > 0:
    basamak += 1
    print("Kalan sayı:", sayi // 10)
    sayi = sayi // 10

print("Basamak sayısı:", basamak)`,
    exercise: {
      title: '1234 Kaç Basamaklı?',
      prompt: '1234 sayısının basamak sayısını (4) while döngüsüyle bulup yazdırın.',
      requirements: ['while kullanın', '4 yazdırın'],
      starterCode: `sayi = 1234
basamak = 0

while sayi > 0:
    basamak += 1
    # sayi değişkenini 10 ile tam bölün (// 10)

print(basamak)`,
      solutionCode: `sayi = 1234
basamak = 0

while sayi > 0:
    basamak += 1
    sayi = sayi // 10

print(basamak)`,
      hint: 'Her turda sayının son basamağını atmak için onu 10 ile tam bölmelisiniz. Sonucu yine aynı değişkene atamayı unutmayın.',
      expectedOutputPreview: '4',
      validate: (code, output, error) => {
        const lines = normalizeLines(output);
        const ok = lines.some((l) => l === '4' || l.includes('4'));
        return [
          noRuntimeError(error),
          usesWhile(code),
          {
            passed: ok,
            label: 'Doğru basamak sayısı (4)',
            detail: ok
              ? 'Basamak sayısı 4 doğru bulundu.'
              : `Beklenen: 4 — Bulunan: ${lines.join(', ') || '(boş)'}`,
          },
        ];
      },
    },
  },
  {
    id: 8,
    slug: 'fibonacci-dizisi',
    title: 'Fibonacci Sayıları',
    shortTitle: 'Fibonacci',
    difficulty: 'İleri',
    concept: 'Değer güncelleme',
    readTime: '3 dk',
    summary: 'Her yeni sayı kendinden önceki iki sayının toplamıdır. Değişkenler tek tek güncellenir.',
    takeaway: 'Önce sonraki = a + b hesaplanır, sonra a ve b kaydırılır.',
    code: `a = 0
b = 1

while a < 20:
    print(a)
    sonraki = a + b
    a = b
    b = sonraki`,
    exercise: {
      title: "6'dan Küçük Fibonacci",
      prompt: "6'dan küçük Fibonacci sayılarını (0, 1, 1, 2, 3, 5) alt alta yazdırın.",
      requirements: ['while kullanın', '0, 1, 1, 2, 3, 5 yazdırın'],
      starterCode: `a = 0
b = 1

while a < 6:
    print(a)
    sonraki = a + b
    # a = b ve b = sonraki satırlarını ekleyin
`,
      solutionCode: `a = 0
b = 1

while a < 6:
    print(a)
    sonraki = a + b
    a = b
    b = sonraki`,
      hint: 'Yeni değeri hesapladıktan sonra iki değişkeni birer adım ileri kaydırın: ilk değişken ikinciyi, ikinci değişken ise yeni toplamı almalı.',
      expectedOutputPreview: '0\n1\n1\n2\n3\n5',
      validate: (code, output, error) => {
        const lines = normalizeLines(output);
        const expected = ['0', '1', '1', '2', '3', '5'];
        const match = JSON.stringify(lines) === JSON.stringify(expected);
        return [
          noRuntimeError(error),
          usesWhile(code),
          {
            passed: match,
            label: 'Çıktı kontrolü',
            detail: match
              ? 'Fibonacci sayıları doğru yazdırıldı.'
              : `Beklenen: 0, 1, 1, 2, 3, 5 — Bulunan: ${lines.join(', ') || '(boş)'}`,
          },
        ];
      },
    },
  },
  {
    id: 9,
    slug: 'sifira-kadar-topla',
    title: '0 Girilene Kadar Topla',
    shortTitle: 'Sıfıra Kadar Topla',
    difficulty: 'İleri',
    concept: 'Çıkış değeri',
    readTime: '3 dk',
    summary: 'Kullanıcı 0 girene kadar sayılar toplanır. 0 girildiğinde döngü biter.',
    takeaway: 'break satırını toplamadan önce kontrol edin.',
    code: `toplam = 0

while True:
    sayi = int(input("Sayı (bitirmek için 0): "))
    if sayi == 0:
        break
    toplam += sayi

print("Toplam:", toplam)`,
    defaultInputs: ['10', '20', '30', '0'],
    inputHelp: '0 girildiğinde toplama işlemi durur.',
    exercise: {
      title: 'Girilen Sayıları Topla',
      prompt: 'Kullanıcı 0 girene kadar sayıları toplayın. Sonunda toplamı (60) yazdırın.',
      requirements: ['while kullanın', '0 girilince break ile çıkın', 'Toplamı (60) yazdırın'],
      starterCode: `toplam = 0

while True:
    sayi = int(input("Sayı: "))
    if sayi == 0:
        break
    # toplam değişkenine sayi ekleyin

print(toplam)`,
      solutionCode: `toplam = 0

while True:
    sayi = int(input("Sayı: "))
    if sayi == 0:
        break
    toplam += sayi

print(toplam)`,
      hint: 'Çıkış kontrolü geçildikten sonra (if bloğunun dışında, aynı hizada) girilen sayıyı biriktirme değişkenine ekleyin.',
      defaultInputs: ['10', '20', '30', '0'],
      expectedOutputPreview: '...\n60',
      validate: (code, output, error) => {
        const lines = normalizeLines(output);
        const last = lines[lines.length - 1] || '';
        const ok = last.includes('60');
        return [
          noRuntimeError(error),
          usesWhile(code),
          {
            passed: ok,
            label: 'Doğru toplam (60)',
            detail: ok
              ? 'Toplam 60 olarak doğru hesaplandı.'
              : `Son satırda 60 bekleniyordu — Bulunan: ${last || '(boş)'}`,
          },
        ];
      },
    },
  },
  {
    id: 10,
    slug: 'para-yatirma',
    title: 'Basit Kumbara (Bakiye)',
    shortTitle: 'Kumbara',
    difficulty: 'İleri',
    concept: 'Durum takibi',
    readTime: '3 dk',
    summary: 'Başlangıç bakiyesi döngü dışında tutulur ve her yatırmada güncellenir.',
    takeaway: 'Durum değişkenleri (bakiye gibi) döngü boyunca değerini korur.',
    code: `bakiye = 100

while True:
    tutar = int(input("Eklenecek TL (çıkış 0): "))
    if tutar == 0:
        break
    bakiye += tutar
    print("Yeni bakiye:", bakiye, "TL")

print("Son bakiye:", bakiye, "TL")`,
    defaultInputs: ['50', '25', '0'],
    inputHelp: 'Yatırılan tutarlar. 0 ile çıkılır.',
    exercise: {
      title: 'Bakiye Güncelleme',
      prompt: '100 TL bakiye ile başlayın. 0 girilene kadar girilen tutarları bakiyeye ekleyip son bakiyeyi (175) yazdırın.',
      requirements: ['while kullanın', 'Son satırda 175 yazdırın'],
      starterCode: `bakiye = 100

while True:
    tutar = int(input("Tutar: "))
    if tutar == 0:
        break
    # bakiye değişkenine tutar ekleyin

print(bakiye)`,
      solutionCode: `bakiye = 100

while True:
    tutar = int(input("Tutar: "))
    if tutar == 0:
        break
    bakiye += tutar

print(bakiye)`,
      hint: '0 girilmediğinde, girilen tutarı mevcut bakiyenin üzerine eklemeyi unutmayın. Bu satır if bloğuyla aynı hizada olmalı.',
      defaultInputs: ['50', '25', '0'],
      expectedOutputPreview: '...\n175',
      validate: (code, output, error) => {
        const lines = normalizeLines(output);
        const last = lines[lines.length - 1] || '';
        const ok = last.includes('175');
        return [
          noRuntimeError(error),
          usesWhile(code),
          {
            passed: ok,
            label: 'Son bakiye (175)',
            detail: ok
              ? 'Son bakiye 175 olarak doğru hesaplandı.'
              : `Son satırda 175 bekleniyordu — Bulunan: ${last || '(boş)'}`,
          },
        ];
      },
    },
  },
];

export const PLAYGROUND_SNIPPETS: PlaygroundSnippet[] = [
  {
    id: 'basic',
    label: 'Temel Sayaç',
    code: `sayac = 1
while sayac <= 5:
    print("Tur:", sayac)
    sayac += 1
print("Bitti!")`,
  },
  {
    id: 'nested',
    label: 'İç İçe while',
    code: `i = 1
while i <= 3:
    j = 1
    while j <= 3:
        print(i, "x", j, "=", i * j)
        j += 1
    print("---")
    i += 1`,
  },
  {
    id: 'while-else',
    label: 'while...else',
    code: `aranan = 7
sayi = 1

while sayi <= 5:
    if sayi == aranan:
        print("Bulundu:", sayi)
        break
    sayi += 1
else:
    print(aranan, "bulunamadı.")`,
  },
  {
    id: 'infinite-guard',
    label: 'Sonsuz Döngü',
    code: `# sayac güncellenmediği için koruma devreye girer
sayac = 1
while sayac <= 5:
    print("Durmuyor:", sayac)
    # sayac += 1`,
  },
  {
    id: 'interactive-menu',
    label: 'input() Döngüsü',
    code: `toplam = 0
while True:
    metin = input("Sayı (çıkış için 'q'): ")
    if metin == "q":
        break
    toplam += int(metin)
print("Toplam:", toplam)`,
    inputs: ['15', '25', '10', 'q'],
  },
];
