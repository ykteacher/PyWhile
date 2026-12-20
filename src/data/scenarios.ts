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
  /** Checks output lines and source code (e.g., verifies while keyword is used) */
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
    label: 'while döngüsü kullanımı',
    detail: ok
      ? 'Kodda while döngüsü kullanıldı.'
      : 'Çözümde en az bir adet while döngüsü bulunmalıdır.',
  };
}

function noRuntimeError(error: string | null): ExerciseCheck {
  return {
    passed: !error,
    label: 'Hatasız çalışma',
    detail: !error ? 'Kod hata vermeden tamamlandı.' : `Hata oluştu: ${error}`,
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
    title: "1'den 5'e Temel Sayaç",
    shortTitle: 'Temel Sayaç',
    difficulty: 'Başlangıç',
    concept: 'Sayaç ve koşul',
    readTime: '2 dk',
    summary:
      'En temel while yapısıdır: bir başlangıç değişkeni tanımlanır, koşul doğru olduğu sürece gövde çalışır ve her turda sayaç artırılır.',
    takeaway:
      'sayac += 1 satırını silerseniz koşul hep True kalır ve sonsuz döngü oluşur.',
    code: `sayac = 1

while sayac <= 5:
    print("Adım:", sayac)
    sayac += 1

print("Döngü bitti! Son sayaç:", sayac)`,
    exercise: {
      title: 'Çift Sayıları Yazdır',
      prompt:
        "while döngüsü kullanarak 2'den başlayıp 10'a kadar (10 dahil) çift sayıları alt alta yazdırın.",
      requirements: [
        'while döngüsü kullanın',
        'Sırasıyla 2, 4, 6, 8, 10 sayılarını yazdırın',
      ],
      starterCode: `sayi = 2

# Koşulu ve güncelleme adımını tamamlayın
while sayi <= 10:
    print(sayi)
    # sayi değişkenini 2 artırın
`,
      solutionCode: `sayi = 2

while sayi <= 10:
    print(sayi)
    sayi += 2`,
      hint: 'Her turda print(sayi) sonrasında sayi += 2 yazarak ikişer ikişer artırabilirsiniz.',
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
            label: 'Beklenen çıktı',
            detail: match
              ? 'Tüm çift sayılar (2, 4, 6, 8, 10) doğru sırada yazdırıldı.'
              : `Beklenen: 2, 4, 6, 8, 10 — Bulunan: ${lines.join(', ') || '(boş)'}`,
          },
        ];
      },
    },
  },
  {
    id: 2,
    slug: 'geri-sayim',
    title: 'Geri Sayım ve Fırlatma',
    shortTitle: 'Geri Sayım',
    difficulty: 'Başlangıç',
    concept: 'Azaltma adımı',
    readTime: '2 dk',
    summary:
      'Sayaç yalnızca artırılmak zorunda değildir. Başlangıçtan geriye doğru sayarak kalan süreyi takip etmek için azaltma (-=) kullanılır.',
    takeaway:
      'Döngü bittikten sonraki kodlar (girintisiz satırlar) yalnızca koşul False olduğunda çalışır.',
    code: `kalan = 5

while kalan > 0:
    print("Fırlatmaya kalan saniye:", kalan)
    kalan -= 1

print("Ateşleme gerçekleşti!")`,
    exercise: {
      title: '10’dan Geriye Sayım',
      prompt:
        'while döngüsü ile 10’dan 1’e kadar (1 dahil) geriye sayıp ekrana yazdırın, döngü bitince "Başladı!" yazdırın.',
      requirements: [
        'while döngüsü kullanın',
        '10, 9, 8, ..., 1 sayılarını yazdırın',
        'Son satırda "Başladı!" yazdırın',
      ],
      starterCode: `sure = 10

# 10'dan 1'e geri sayın
while sure >= 1:
    print(sure)
    sure -= 1

# Döngü sonrası mesajı ekleyin
`,
      solutionCode: `sure = 10

while sure >= 1:
    print(sure)
    sure -= 1

print("Başladı!")`,
      hint: 'Döngü bloğunun dışına (sola yaslı şekilde) print("Başladı!") satırını ekleyin.',
      expectedOutputPreview: '10\n9\n8\n...\n1\nBaşladı!',
      validate: (code, output, error) => {
        const lines = normalizeLines(output);
        const expected = ['10', '9', '8', '7', '6', '5', '4', '3', '2', '1', 'Başladı!'];
        const match = JSON.stringify(lines) === JSON.stringify(expected);
        return [
          noRuntimeError(error),
          usesWhile(code),
          {
            passed: match,
            label: 'Geri sayım ve bitiş mesajı',
            detail: match
              ? '10’dan 1’e geri sayım ve "Başladı!" mesajı doğru.'
              : `11 satır bekleniyordu (10..1 ve Başladı!), bulunan: ${lines.length} satır.`,
          },
        ];
      },
    },
  },
  {
    id: 3,
    slug: 'toplam-ortalama',
    title: 'Toplam ve Ortalama Hesaplayıcı',
    shortTitle: 'Toplam & Ortalama',
    difficulty: 'Başlangıç',
    concept: 'Biriktirici değişken',
    readTime: '3 dk',
    summary:
      'Döngü dışında 0 olarak başlatılan bir biriktirici (toplam) değişkeniyle her adımda değerleri toplayabilir, döngü sonunda ortalamayı hesaplayabilirsiniz.',
    takeaway:
      'toplam = 0 başlangıcını while bloğunun içine yazarsanız her turda toplam sıfırlanır.',
    code: `adet = 5
sayi = 1
toplam = 0

while sayi <= adet:
    toplam += sayi
    print("Sayı:", sayi, "| Ara toplam:", toplam)
    sayi += 1

ortalama = toplam / adet
print("Toplam:", toplam)
print("Ortalama:", ortalama)`,
    exercise: {
      title: "1'den 100'e Toplam",
      prompt:
        "while döngüsü kullanarak 1'den 100'e kadar (100 dahil) tüm tam sayıların toplamını hesaplayın ve yalnızca sonucu (5050) yazdırın.",
      requirements: [
        'while döngüsü kullanın',
        'toplam değişkeni ile biriktirme yapın',
        'Çıktıda 5050 değerini yazdırın',
      ],
      starterCode: `sayi = 1
toplam = 0

# while döngüsü ile 1..100 arası sayıları toplayın


print(toplam)`,
      solutionCode: `sayi = 1
toplam = 0

while sayi <= 100:
    toplam += sayi
    sayi += 1

print(toplam)`,
      hint: 'while sayi <= 100: bloğu içinde toplam += sayi ve sayi += 1 satırlarını yazın.',
      expectedOutputPreview: '5050',
      validate: (code, output, error) => {
        const lines = normalizeLines(output);
        const has5050 = lines.some((l) => l.includes('5050'));
        return [
          noRuntimeError(error),
          usesWhile(code),
          {
            passed: has5050,
            label: 'Doğru toplam (5050)',
            detail: has5050
              ? '1’den 100’e kadar olan sayıların toplamı 5050 doğru bulundu.'
              : `Çıktıda 5050 bekleniyordu — Bulunan: ${lines.join(' | ') || '(boş)'}`,
          },
        ];
      },
    },
  },
  {
    id: 4,
    slug: 'sifre-kontrol',
    title: 'Şifre Kontrolü ve Hak Sınırı',
    shortTitle: 'Şifre Kontrolü',
    difficulty: 'Orta',
    concept: 'break & while-else',
    readTime: '3 dk',
    summary:
      'Kullanıcıya belirli sayıda deneme hakkı tanıyıp doğru girişte break ile çıkmak ve tüm haklar biterse else bloğunu çalıştırmak gerçek dünyada çok yaygındır.',
    takeaway:
      'while...else yapısında else bloğu yalnızca döngü break olmadan sona ererse çalışır.',
    code: `dogru_sifre = "kodla2026"
hak = 3

while hak > 0:
    girilen = input("Şifre: ")
    if girilen == dogru_sifre:
        print("Giriş başarılı! Hoş geldiniz.")
        break
    hak -= 1
    print("Hatalı şifre. Kalan hak:", hak)
else:
    print("Hesabınız geçici olarak kilitlendi.")`,
    defaultInputs: ['1234', 'python', 'kodla2026'],
    inputHelp: 'Her satır bir input() çağrısına sırayla gönderilir. Yanlış şifreleri deneyip kilitlenmeyi gözlemleyebilirsiniz.',
    exercise: {
      title: '3 Haklı Şifre Doğrulama',
      prompt:
        'Doğru şifre "python123" olacak şekilde 3 deneme hakkı veren bir while döngüsü yazın. Doğruysa "Başarılı" yazdırıp break ile çıkın, tüm haklar biterse "Kilitlendi" yazdırın.',
      requirements: [
        'while döngüsü ve input() kullanın',
        'Doğru girişte "Başarılı" yazdırıp break ile çıkın',
        'Test girdileriyle çıktıyı doğrulayın',
      ],
      starterCode: `dogru = "python123"
hak = 3

while hak > 0:
    tahmin = input("Şifre: ")
    # Kontrolü ve break ifadesini ekleyin
    hak -= 1
`,
      solutionCode: `dogru = "python123"
hak = 3

while hak > 0:
    tahmin = input("Şifre: ")
    if tahmin == dogru:
        print("Başarılı")
        break
    hak -= 1
else:
    print("Kilitlendi")`,
      hint: 'if tahmin == dogru: altında print("Başarılı") ve break kullanın; while hizasında else: print("Kilitlendi") ekleyin.',
      defaultInputs: ['deneme1', 'python123'],
      expectedOutputPreview: 'Şifre: deneme1\nŞifre: python123\nBaşarılı',
      validate: (code, output, error) => {
        const hasSuccess = output.includes('Başarılı');
        const usesBreak = /\bbreak\b/.test(code);
        return [
          noRuntimeError(error),
          usesWhile(code),
          {
            passed: usesBreak,
            label: 'break kullanımı',
            detail: usesBreak
              ? 'Doğru şifrede döngüden çıkmak için break kullanıldı.'
              : 'Doğru şifre girildiğinde döngüyü sonlandırmak için break ekleyin.',
          },
          {
            passed: hasSuccess,
            label: 'Doğrulama çıktısı',
            detail: hasSuccess
              ? 'Doğru girdi ("python123") ile "Başarılı" çıktısı üretildi.'
              : 'Verilen test girdilerinde "Başarılı" mesajı görülmedi.',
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
    concept: 'while True & break',
    readTime: '3 dk',
    summary:
      'Kaç tahmin yapılacağı önceden belli olmadığında while True ile sonsuz görünen bir döngü başlatılır ve hedef bulunduğunda break ile güvenli şekilde sonlandırılır.',
    takeaway:
      'while True kullanırken gövdede mutlaka ulaşılabilir bir break koşulu bulunmalıdır.',
    code: `gizli = 42
deneme = 0

while True:
    tahmin = int(input("Tahmininiz: "))
    deneme += 1

    if tahmin < gizli:
        print("Daha büyük bir sayı girin.")
    elif tahmin > gizli:
        print("Daha küçük bir sayı girin.")
    else:
        print("Tebrikler! Deneme sayısı:", deneme)
        break`,
    defaultInputs: ['25', '60', '40', '42'],
    inputHelp: 'Oyuncunun sırayla yaptığı tahminler. Son satırdaki 42 gizli sayıya eşittir.',
    exercise: {
      title: 'Tahmin Sayacı',
      prompt:
        'Gizli sayı 42 olacak şekilde while True döngüsü kurun. Kullanıcı 42 girene kadar input() ile tahmin okuyun, kaçıncı denemede bulunduğunu "Bulundu: X" biçiminde yazdırın.',
      requirements: [
        'while True (veya while) döngüsü kullanın',
        'Gizli sayı 42 bulunduğunda deneme sayısını "Bulundu: 3" formatında yazdırın',
      ],
      starterCode: `gizli = 42
deneme = 0

while True:
    tahmin = int(input("Tahmin: "))
    deneme += 1
    # tahmin gizli sayıya eşitse yazdırıp break ile çıkın
`,
      solutionCode: `gizli = 42
deneme = 0

while True:
    tahmin = int(input("Tahmin: "))
    deneme += 1
    if tahmin == gizli:
        print("Bulundu:", deneme)
        break`,
      hint: 'if tahmin == gizli: bloğunda print("Bulundu:", deneme) ve break yazmanız yeterlidir.',
      defaultInputs: ['10', '55', '42'],
      expectedOutputPreview: 'Tahmin: 10\nTahmin: 55\nTahmin: 42\nBulundu: 3',
      validate: (code, output, error) => {
        const ok = output.includes('Bulundu: 3');
        return [
          noRuntimeError(error),
          usesWhile(code),
          {
            passed: ok,
            label: 'Doğru deneme sayısı',
            detail: ok
              ? 'Gizli sayı 3. denemede bulundu ve "Bulundu: 3" yazdırıldı.'
              : 'Test girdileri (10, 55, 42) için çıktıda "Bulundu: 3" bekleniyor.',
          },
        ];
      },
    },
  },
  {
    id: 6,
    slug: 'if-ile-filtreleme',
    title: 'Koşul (if) ile Çift Sayıları Seçme',
    shortTitle: 'Koşullu Filtreleme',
    difficulty: 'Orta',
    concept: 'while içinde if',
    readTime: '3 dk',
    summary:
      'while döngüsünün içine if koşulu yerleştirerek yalnızca istediğiniz şartı sağlayan sayıları işleyebilir veya yazdırabilirsiniz.',
    takeaway:
      'sayi += 1 satırını if bloğunun dışına (while hizasına) yazmalısınız; yoksa koşul sağlanmayan ilk sayıda döngü takılır.',
    code: `sayi = 1

while sayi <= 10:
    if sayi % 2 == 0:
        print("Çift sayı:", sayi)
    sayi += 1`,
    exercise: {
      title: "3'ün Katı Olmayan Sayılar",
      prompt:
        "1'den 12'ye kadar (12 dahil) sayıları while döngüsüyle dolaşın; 3'ün katı olmayan sayıları if koşuluyla seçip alt alta yazdırın.",
      requirements: [
        'while ve if ifadelerini kullanın',
        '3, 6, 9, 12 dışındaki sayıları yazdırın',
      ],
      starterCode: `sayi = 1

while sayi <= 12:
    # 3'ün katı değilse yazdırın
    sayi += 1
`,
      solutionCode: `sayi = 1

while sayi <= 12:
    if sayi % 3 != 0:
        print(sayi)
    sayi += 1`,
      hint: 'if sayi % 3 != 0: bloğunun içinde print(sayi) yazın; sayi += 1 satırını dışarıda tutun.',
      expectedOutputPreview: '1\n2\n4\n5\n7\n8\n10\n11',
      validate: (code, output, error) => {
        const lines = normalizeLines(output);
        const expected = ['1', '2', '4', '5', '7', '8', '10', '11'];
        const hasIf = /\bif\b/.test(code);
        const match = JSON.stringify(lines) === JSON.stringify(expected);
        return [
          noRuntimeError(error),
          usesWhile(code),
          {
            passed: hasIf,
            label: 'if koşulu kullanımı',
            detail: hasIf
              ? 'Filtreleme için if koşulu kullanıldı.'
              : '3’ün katlarını ayırmak için if koşulu kullanın.',
          },
          {
            passed: match,
            label: 'Filtrelenmiş çıktı',
            detail: match
              ? '1, 2, 4, 5, 7, 8, 10, 11 sayıları doğru yazdırıldı.'
              : `Beklenen: ${expected.join(', ')} — Bulunan: ${lines.join(', ') || '(boş)'}`,
          },
        ];
      },
    },
  },
  {
    id: 7,
    slug: 'rakamlar-toplami',
    title: 'Rakamların Toplamı (Basamak Parçalama)',
    shortTitle: 'Rakamlar Toplamı',
    difficulty: 'Orta',
    concept: 'Algoritmik while',
    readTime: '3 dk',
    summary:
      'Bir sayının kaç basamaklı olduğunu bilmeden her basamağını ayırmak için while sayi > 0 kalıbı kullanılır. % 10 son rakamı alır, // 10 son rakamı atar.',
    takeaway:
      'Tam sayı bölmesi (//) ve mod (%) birlikte while döngüleriyle çok temiz algoritmalar üretir.',
    code: `sayi = 4729
orijinal = sayi
toplam = 0
basamak = 0

while sayi > 0:
    son_rakam = sayi % 10
    toplam += son_rakam
    basamak += 1
    print("Rakam:", son_rakam, "| Kalan sayı:", sayi // 10)
    sayi = sayi // 10

print("Sayı:", orijinal)
print("Basamak sayısı:", basamak)
print("Rakamlar toplamı:", toplam)`,
    exercise: {
      title: '94827 Sayısını Çözümle',
      prompt:
        '94827 sayısının rakamları toplamını (30) ve basamak sayısını (5) while döngüsüyle hesaplayıp ayrı satırlarda yazdırın.',
      requirements: [
        'while döngüsü kullanın',
        'İlk satırda rakam toplamını (30), ikinci satırda basamak sayısını (5) yazdırın',
      ],
      starterCode: `sayi = 94827
toplam = 0
basamak = 0

# while sayi > 0 döngüsü ile her rakamı işleyin


print(toplam)
print(basamak)`,
      solutionCode: `sayi = 94827
toplam = 0
basamak = 0

while sayi > 0:
    toplam += sayi % 10
    basamak += 1
    sayi = sayi // 10

print(toplam)
print(basamak)`,
      hint: 'Her turda toplam += sayi % 10, basamak += 1 ve sayi = sayi // 10 işlemlerini uygulayın.',
      expectedOutputPreview: '30\n5',
      validate: (code, output, error) => {
        const lines = normalizeLines(output);
        const ok = lines.length >= 2 && lines[0].includes('30') && lines[1].includes('5');
        return [
          noRuntimeError(error),
          usesWhile(code),
          {
            passed: ok,
            label: 'Rakam toplamı ve basamak sayısı',
            detail: ok
              ? 'Toplam (30) ve basamak sayısı (5) doğru hesaplandı.'
              : `Beklenen ilk iki satır: 30 ve 5 — Bulunan: ${lines.join(' / ') || '(boş)'}`,
          },
        ];
      },
    },
  },
  {
    id: 8,
    slug: 'fibonacci-dizisi',
    title: 'Fibonacci Dizisi Üretimi',
    shortTitle: 'Fibonacci Dizisi',
    difficulty: 'İleri',
    concept: 'Geçici değişkenle atama',
    readTime: '4 dk',
    summary:
      'Her sayının kendinden önceki iki sayının toplamı olduğu Fibonacci dizisi, bir sonraki değeri geçici bir değişkende saklayıp değerleri tek tek güncelleyerek üretilir.',
    takeaway:
      'Önce sonraki = a + b hesaplanmazsa a = b satırından sonra eski a değeri kaybolur.',
    code: `limit = 100
a = 0
b = 1

print("100'den küçük Fibonacci sayıları:")
while a < limit:
    print(a)
    sonraki = a + b
    a = b
    b = sonraki`,
    exercise: {
      title: "50'den Küçük Fibonacci Sayıları",
      prompt:
        "while döngüsü kullanarak 50'den küçük tüm Fibonacci sayılarını (0'dan başlayarak) alt alta yazdırın.",
      requirements: [
        'while döngüsü kullanın',
        '0, 1, 1, 2, 3, 5, 8, 13, 21, 34 değerlerini yazdırın',
      ],
      starterCode: `a = 0
b = 1

# a < 50 olduğu sürece a'yı yazdırın ve değişkenleri tek tek güncelleyin
`,
      solutionCode: `a = 0
b = 1

while a < 50:
    print(a)
    sonraki = a + b
    a = b
    b = sonraki`,
      hint: 'while a < 50: bloğunda sırasıyla print(a), sonraki = a + b, a = b ve b = sonraki yazın.',
      expectedOutputPreview: '0\n1\n1\n2\n3\n5\n8\n13\n21\n34',
      validate: (code, output, error) => {
        const lines = normalizeLines(output);
        const expected = ['0', '1', '1', '2', '3', '5', '8', '13', '21', '34'];
        const match = JSON.stringify(lines) === JSON.stringify(expected);
        return [
          noRuntimeError(error),
          usesWhile(code),
          {
            passed: match,
            label: 'Fibonacci dizisi doğruluğu',
            detail: match
              ? "50'den küçük 10 Fibonacci sayısı doğru üretildi."
              : `Beklenen: ${expected.join(', ')} — Bulunan: ${lines.join(', ') || '(boş)'}`,
          },
        ];
      },
    },
  },
  {
    id: 9,
    slug: 'alisveris-sepeti',
    title: 'Alışveriş Sepeti ve Bütçe Takibi',
    shortTitle: 'Alışveriş Sepeti',
    difficulty: 'İleri',
    concept: 'Nöbetçi değer (sentinel)',
    readTime: '4 dk',
    summary:
      'Kullanıcının "0" gibi özel bir çıkış değeri girene kadar veri eklemesini sağlayan sepet döngüsü, günlük yazılımlarda sıkça karşımıza çıkar.',
    takeaway:
      'if / elif / else dallarıyla negatif veya bütçeyi aşan fiyatları güvenli biçimde ayırabilirsiniz.',
    code: `butce = 500
toplam = 0
adet = 0

while True:
    fiyat = int(input("Ürün fiyatı (Bitirmek için 0): "))
    if fiyat == 0:
        break
    elif fiyat < 0:
        print("Geçersiz fiyat atlandı.")
    elif toplam + fiyat > butce:
        print("Bütçe aşılıyor:", fiyat, "TL eklenmedi.")
    else:
        toplam += fiyat
        adet += 1
        print("Eklendi:", adet, ". ürün | Toplam:", toplam, "TL")

print("Alışveriş tamamlandı:", adet, "ürün,", toplam, "TL")`,
    defaultInputs: ['120', '-50', '230', '200', '95', '0'],
    inputHelp: 'Ürün fiyatları (0 girildiğinde sepet kapanır). Negatif -50 ve bütçeyi aşan 200 otomatik filtrelenir.',
    exercise: {
      title: 'Pozitif Fiyat Toplayıcı',
      prompt:
        'Kullanıcı 0 girene kadar input() ile tam sayı fiyatlar okuyun. Sadece pozitif sayıları toplayın (if/elif) ve döngü bitince toplamı yazdırın.',
      requirements: [
        'while döngüsü ile 0 görene kadar okuyun',
        'Negatif değerleri toplamaya dahil etmeyin',
        'Test girdileri için doğru toplam (450) yazdırılsın',
      ],
      starterCode: `toplam = 0

while True:
    fiyat = int(input("Fiyat: "))
    # 0 ise break ile çıkın, pozitifse toplayın


print(toplam)`,
      solutionCode: `toplam = 0

while True:
    fiyat = int(input("Fiyat: "))
    if fiyat == 0:
        break
    elif fiyat > 0:
        toplam += fiyat

print(toplam)`,
      hint: 'if fiyat == 0: break yazıp elif fiyat > 0: toplam += fiyat ekleyin.',
      defaultInputs: ['100', '-20', '250', '100', '0'],
      expectedOutputPreview: '...\n450',
      validate: (code, output, error) => {
        const lines = normalizeLines(output);
        const lastLine = lines[lines.length - 1] || '';
        const ok = lastLine === '450' || lastLine.includes('450');
        return [
          noRuntimeError(error),
          usesWhile(code),
          {
            passed: ok,
            label: 'Doğru sepet toplamı',
            detail: ok
              ? 'Negatif -20 atlandı ve toplam 450 olarak doğru bulundu.'
              : `Test girdileri (100, -20, 250, 100, 0) için son satırda 450 bekleniyordu — Bulunan: ${lastLine || '(boş)'}`,
          },
        ];
      },
    },
  },
  {
    id: 10,
    slug: 'bankamatik-atm',
    title: 'Bankamatik (ATM) Menü Döngüsü',
    shortTitle: 'ATM Menüsü',
    difficulty: 'İleri',
    concept: 'Durum makinesi (state)',
    readTime: '4 dk',
    summary:
      'Komut tabanlı bir programda bakiye gibi bir durum (state) değişkeni döngü dışında yaşar; kullanıcı çıkış komutunu seçene kadar menü tekrarlanır.',
    takeaway:
      'calisiyor = True bayrak (flag) değişkeni, döngüyü kontrol altında tutmanın okunabilir bir yoludur.',
    code: `bakiye = 1000
calisiyor = True

while calisiyor:
    islem = input("İşlem (bakiye/yatir/cek/cikis): ")

    if islem == "bakiye":
        print("Güncel bakiye:", bakiye, "TL")
    elif islem == "yatir":
        tutar = int(input("Yatırılacak tutar: "))
        if tutar > 0:
            bakiye += tutar
            print(tutar, "TL yatırıldı. Yeni bakiye:", bakiye, "TL")
    elif islem == "cek":
        tutar = int(input("Çekilecek tutar: "))
        if tutar > bakiye:
            print("Yetersiz bakiye!")
        elif tutar > 0:
            bakiye -= tutar
            print(tutar, "TL çekildi. Yeni bakiye:", bakiye, "TL")
    elif islem == "cikis":
        print("İyi günler dileriz!")
        calisiyor = False
    else:
        print("Tanımsız işlem.")`,
    defaultInputs: ['bakiye', 'yatir', '500', 'cek', '2000', 'cek', '350', 'cikis'],
    inputHelp: 'ATM komut sırası: bakiye kontrolü, 500 TL yatırma, yetersiz bakiye testi, 350 TL çekme ve çıkış.',
    exercise: {
      title: 'Basit Bakiye Yöneticisi',
      prompt:
        'Başlangıç bakiyesi 1000 TL olsun. "cikis" gelene kadar komut okuyun: "yatir" ise sonraki input kadar ekleyin, "cek" ise bakiye yetiyorsa düşüp yetmiyorsa "Yetersiz" yazdırın. Döngü sonunda güncel bakiyeyi yazdırın.',
      requirements: [
        'while döngüsü ile "cikis" gelene kadar çalışın',
        'Yetersiz bakiyeyi reddedip "Yetersiz" yazdırın',
        'Son satırda kalan bakiyeyi (1200) yazdırın',
      ],
      starterCode: `bakiye = 1000

while True:
    komut = input("Komut: ")
    if komut == "cikis":
        break
    # "yatir" ve "cek" durumlarını ekleyin


print(bakiye)`,
      solutionCode: `bakiye = 1000

while True:
    komut = input("Komut: ")
    if komut == "cikis":
        break
    elif komut == "yatir":
        tutar = int(input("Tutar: "))
        bakiye += tutar
    elif komut == "cek":
        tutar = int(input("Tutar: "))
        if tutar <= bakiye:
            bakiye -= tutar
        else:
            print("Yetersiz")

print(bakiye)`,
      hint: 'elif komut == "cek": içinde if tutar <= bakiye: bakiye -= tutar else: print("Yetersiz") yazın.',
      defaultInputs: ['yatir', '500', 'cek', '2000', 'cek', '300', 'cikis'],
      expectedOutputPreview: '...\nYetersiz\n...\n1200',
      validate: (code, output, error) => {
        const lines = normalizeLines(output);
        const lastLine = lines[lines.length - 1] || '';
        const hasInsuff = output.includes('Yetersiz');
        const has1200 = lastLine.includes('1200');
        return [
          noRuntimeError(error),
          usesWhile(code),
          {
            passed: hasInsuff,
            label: 'Yetersiz bakiye kontrolü',
            detail: hasInsuff
              ? '2000 TL çekme isteği engellendi ve "Yetersiz" yazdırıldı.'
              : 'Yetersiz bakiye durumunda "Yetersiz" mesajı bekleniyor.',
          },
          {
            passed: has1200,
            label: 'Son bakiye (1200)',
            detail: has1200
              ? 'İşlemler sonrası bakiye 1200 olarak doğru hesaplandı.'
              : `Beklenen son bakiye 1200 — Bulunan: ${lastLine || '(boş)'}`,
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
    label: 'İç İçe while (Çarpım)',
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
    print(aranan, "aralıkta bulunamadı.")`,
  },
  {
    id: 'infinite-guard',
    label: 'Sonsuz Döngü Testi',
    code: `# DİKKAT: sayac güncellenmediği için koruma devreye girer!
sayac = 1
while sayac <= 5:
    print("Durmuyor:", sayac)
    # Aşağıdaki yorum satırını açıp tekrar çalıştırın:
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
