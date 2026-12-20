import React, { useEffect, useRef, useState } from 'react';
import {
  KeyRound,
  Lock,
  Unlock,
  ExternalLink,
  Copy,
  Check,
  AlertCircle,
  Pause,
  Play,
  ArrowRight,
  RotateCcw,
  Trophy,
  Sparkles,
  Gift,
} from 'lucide-react';
import {
  SCENARIOS,
  REQUIRED_CODES_COUNT,
  VAULT_TARGET_URL,
  VAULT_TARGET_LABEL,
} from '../data/scenarios';
import { CertificateCard } from './CertificateCard';

interface VaultViewProps {
  completedIds: number[];
  unlockedIds: number[];
  userCodes: Record<number, string>;
  onUnlockByCode: (scenarioId: number) => void;
  onResetManual: () => void;
  onGoToExercises: (id?: number) => void;
}

const MILESTONE_MESSAGES: Array<{ min: number; title: string; text: string }> = [
  {
    min: 0,
    title: 'Kasa Kilitli',
    text: 'Alıştırmaları çözerek şifreleri toplayın. Gizli geçidi açmak için 6 şifre yeterli!',
  },
  {
    min: 1,
    title: 'İlk Kilit Açıldı!',
    text: 'Harika bir başlangıç. Kalan 5 anahtarı toplayıp kapıyı açmaya çok yakınsınız.',
  },
  {
    min: 2,
    title: 'Hızlanıyorsunuz',
    text: 'Döngü mantığı oturuyor. Gizli geçide ulaşmak için 4 şifre daha gerekli.',
  },
  {
    min: 3,
    title: 'Yarısına Ulaştınız!',
    text: 'Mükemmel tempo! 3 anahtar daha girdiğinizde yönlendirme kilidi açılacak.',
  },
  {
    min: 4,
    title: 'Son Düzlükte',
    text: 'Kasanın çarkları dönüyor. Yalnızca 2 şifre kaldı!',
  },
  {
    min: 5,
    title: 'Sadece 1 Şifre Kaldı!',
    text: 'Nefesler tutuldu — son bir doğru şifre ile gizli sayfa kapısı açılıyor.',
  },
  {
    min: 6,
    title: 'Kasa Açıldı!',
    text: 'Tebrikler! En az 6 şifreyi doğruladınız ve hedef web sayfasına erişim kazandınız. Kalan bonus şifreleri de toplarsanız özel bir sürpriz açılır!',
  },
  {
    min: 10,
    title: 'Efsanevi Başarı: 10 / 10!',
    text: 'Tüm soruları ve bonus şifreleri eksiksiz topladınız. Kişiye özel Python while döngüsü başarı sertifikanız aşağıda hazır!',
  },
];

export const VaultView: React.FC<VaultViewProps> = ({
  completedIds,
  unlockedIds,
  userCodes,
  onUnlockByCode,
  onResetManual,
  onGoToExercises,
}) => {
  const validCodeMap = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const sc of SCENARIOS) {
      const code = userCodes[sc.id];
      if (code) map.set(code.toUpperCase(), sc.id);
    }
    return map;
  }, [userCodes]);
  const allEarnedIds = Array.from(new Set([...completedIds, ...unlockedIds])).sort(
    (a, b) => a - b
  );
  const count = allEarnedIds.length;
  const isUnlocked = count >= REQUIRED_CODES_COUNT;
  const allCollected = count >= SCENARIOS.length;
  const progressPct = Math.min(100, Math.round((count / REQUIRED_CODES_COUNT) * 100));

  const [inputCode, setInputCode] = useState('');
  const [feedback, setFeedback] = useState<{
    kind: 'ok' | 'err' | 'dup';
    text: string;
  } | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [redirectBlockedHint, setRedirectBlockedHint] = useState(false);
  const wasUnlockedRef = useRef(isUnlocked);
  const wasAllCollectedRef = useRef(allCollected);

  const milestone =
    [...MILESTONE_MESSAGES].reverse().find((m) => count >= m.min) ?? MILESTONE_MESSAGES[0];

  // Trigger excitement celebration & countdown when crossing 6 passwords
  useEffect(() => {
    if (allCollected && !wasAllCollectedRef.current) {
      setCelebrating(true);
      setCountdown(null); // Keep student on page to enjoy their certificate!
      wasAllCollectedRef.current = true;
      const t = window.setTimeout(() => setCelebrating(false), 4200);
      return () => window.clearTimeout(t);
    }
    wasAllCollectedRef.current = allCollected;
  }, [allCollected]);

  useEffect(() => {
    if (isUnlocked && !wasUnlockedRef.current && !allCollected) {
      setCelebrating(true);
      setCountdown(6);
      setRedirectBlockedHint(false);
      const t = window.setTimeout(() => setCelebrating(false), 3800);
      return () => window.clearTimeout(t);
    }
    wasUnlockedRef.current = isUnlocked;
  }, [isUnlocked, allCollected]);

  // Countdown tick toward redirect
  useEffect(() => {
    if (countdown === null || countdown <= 0) return;
    const timer = window.setTimeout(() => {
      if (countdown === 1) {
        setCountdown(0);
        // Only auto-navigate when running as a top-level page (e.g. on Vercel),
        // keeping preview iframes cleanly usable with the direct link button.
        try {
          if (window.top === window.self) {
            window.location.href = VAULT_TARGET_URL;
          } else {
            setRedirectBlockedHint(true);
          }
        } catch {
          setRedirectBlockedHint(true);
        }
      } else {
        setCountdown(countdown - 1);
      }
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [countdown]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inputCode.trim().toUpperCase();
    if (!cleaned) {
      setFeedback({ kind: 'err', text: 'Lütfen bir şifre yazın (ör. ABC-234).' });
      return;
    }
    const matchedId = validCodeMap.get(cleaned);
    if (!matchedId) {
      setFeedback({
        kind: 'err',
        text: `"${cleaned}" geçerli bir soru şifresi değil. Alıştırmayı çözüp doğru şifreyi tekrar deneyin.`,
      });
      return;
    }
    if (allEarnedIds.includes(matchedId)) {
      setFeedback({
        kind: 'dup',
        text: `Soru ${String(matchedId).padStart(2, '0')} şifresi zaten eklendi.`,
      });
      setInputCode('');
      return;
    }
    onUnlockByCode(matchedId);
    setFeedback({
      kind: 'ok',
      text: `Kilit açıldı! Soru ${String(matchedId).padStart(2, '0')} şifresi doğrulandı.`,
    });
    setInputCode('');
  };

  const handleCopyAll = async () => {
    const lines = SCENARIOS.filter((s) => allEarnedIds.includes(s.id)).map(
      (s) => `${String(s.id).padStart(2, '0')}. ${s.shortTitle}: ${userCodes[s.id] ?? ''}`
    );
    if (lines.length === 0) return;
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-8 py-8">
      {/* Dramatic Vault Hero Banner */}
      <section
        className={`print-hidden relative overflow-hidden rounded-2xl border p-6 sm:p-8 transition-colors duration-300 ${
          isUnlocked
            ? 'border-emerald-300 bg-gradient-to-br from-emerald-50 via-white to-sky-50 dark:border-emerald-700/80 dark:from-emerald-950/50 dark:via-slate-900 dark:to-sky-950/40'
            : 'border-slate-200 bg-gradient-to-br from-slate-900 via-[#0F172A] to-sky-950 text-white dark:border-slate-800'
        }`}
      >
        {/* Subtle celebratory sparkle glyphs only when newly unlocked */}
        {celebrating && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <Sparkles className="absolute left-8 top-6 h-6 w-6 animate-bounce text-amber-400" />
            <Sparkles className="absolute right-12 top-10 h-7 w-7 animate-ping text-emerald-400" />
            <Sparkles className="absolute bottom-8 right-1/4 h-5 w-5 animate-bounce text-sky-400" />
            <Sparkles className="absolute bottom-10 left-1/3 h-6 w-6 animate-ping text-amber-300" />
          </div>
        )}

        <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div
              className={`inline-flex items-center gap-2 text-xs font-semibold ${
                isUnlocked ? 'text-emerald-700 dark:text-emerald-400' : 'text-sky-300'
              }`}
            >
              {isUnlocked ? (
                <>
                  <Unlock className="h-4 w-4" />
                  Erişim İzni Verildi
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  Gizli Geçit · {REQUIRED_CODES_COUNT} Şifre Gerekli
                </>
              )}
            </div>

            <h1
              className={`mt-2.5 text-3xl font-bold tracking-tight sm:text-4xl ${
                isUnlocked ? 'text-slate-900 dark:text-slate-50' : 'text-white'
              }`}
              style={{ textWrap: 'balance' }}
            >
              {milestone.title}
            </h1>
            <p
              className={`mt-2.5 max-w-xl text-sm leading-relaxed sm:text-base ${
                isUnlocked ? 'text-slate-600 dark:text-slate-300' : 'text-slate-300'
              }`}
            >
              {milestone.text}
            </p>

            {/* 6 Key Lock Slots */}
            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className={isUnlocked ? 'text-slate-600 dark:text-slate-300' : 'text-slate-300'}>
                  Kasa ilerlemesi
                </span>
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    isUnlocked ? 'text-emerald-700 dark:text-emerald-400' : 'text-sky-300'
                  }`}
                >
                  {Math.min(count, REQUIRED_CODES_COUNT)} / {REQUIRED_CODES_COUNT} anahtar
                  {count > REQUIRED_CODES_COUNT ? ` (+${count - REQUIRED_CODES_COUNT} bonus)` : ''}
                </span>
              </div>

              <div className="grid grid-cols-6 gap-2">
                {Array.from({ length: REQUIRED_CODES_COUNT }).map((_, i) => {
                  const filled = i < count;
                  return (
                    <div
                      key={i}
                      className={`flex h-12 items-center justify-center rounded-lg border transition-all duration-300 ${
                        filled
                          ? 'scale-[1.02] border-emerald-400 bg-emerald-500/20 text-emerald-600 dark:border-emerald-400 dark:bg-emerald-500/20 dark:text-emerald-300'
                          : isUnlocked
                          ? 'border-slate-200 bg-white text-slate-400'
                          : 'border-slate-700/90 bg-slate-800/70 text-slate-500'
                      }`}
                      aria-label={filled ? `${i + 1}. kilit açık` : `${i + 1}. kilit kapalı`}
                    >
                      {filled ? (
                        <KeyRound className="h-5 w-5" />
                      ) : (
                        <Lock className="h-4 w-4 opacity-70" />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Smooth Progress Bar */}
              <div
                className={`mt-3 h-2 w-full overflow-hidden rounded-full ${
                  isUnlocked ? 'bg-emerald-100 dark:bg-emerald-950' : 'bg-slate-800'
                }`}
              >
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isUnlocked
                      ? 'bg-emerald-500'
                      : 'bg-gradient-to-r from-sky-500 via-cyan-400 to-amber-400'
                  }`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right Zone: Unlock Portal CTA or Countdown */}
          <div className="lg:col-span-5">
            {isUnlocked ? (
              <div className="rounded-xl border border-emerald-200 bg-white p-6 text-center dark:border-emerald-800/80 dark:bg-slate-950/90">
                <Trophy className="mx-auto h-10 w-10 text-amber-500" />
                <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-slate-50">
                  Gizli Sayfa Kilidi Açıldı!
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {countdown !== null && countdown > 0
                    ? `${countdown} saniye içinde otomatik yönlendirileceksiniz...`
                    : redirectBlockedHint
                    ? 'Önizleme penceresinde otomatik yönlendirme durduruldu; aşağıdaki düğmeden yeni sekmede açabilirsiniz.'
                    : 'Tebrikler! Aşağıdaki düğmeyle hedef sayfaya hemen geçiş yapabilirsiniz.'}
                </p>

                <div className="mt-5 flex flex-col gap-2.5">
                  <a
                    href={VAULT_TARGET_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
                  >
                    {VAULT_TARGET_LABEL}
                    <ExternalLink className="h-4 w-4" />
                  </a>

                  {countdown !== null && countdown > 0 ? (
                    <button
                      type="button"
                      onClick={() => setCountdown(null)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Pause className="h-3.5 w-3.5" />
                      Geri Sayımı Durdur
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setRedirectBlockedHint(false);
                        setCountdown(5);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Otomatik Yönlendirmeyi Başlat (5 sn)
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-700/80 bg-slate-900/80 p-6">
                <h2 className="flex items-center gap-2 text-base font-semibold text-white">
                  <KeyRound className="h-4 w-4 text-amber-400" />
                  Not Ettiğin Şifreyi Gir
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  Her ziyaretçi için bu sayfada benzersiz şifreler üretilir. Defterine not ettiğin şifreyi buraya girerek kilidi açabilirsin (ör. <span className="font-mono text-slate-300">ABC-234</span>).
                </p>
                <form onSubmit={handleSubmit} className="mt-4 space-y-2.5">
                  <input
                    type="text"
                    value={inputCode}
                    onChange={(e) => {
                      setInputCode(e.target.value.toUpperCase());
                      if (feedback) setFeedback(null);
                    }}
                    placeholder="XXX-000"
                    aria-label="Soru tamamlama şifresi"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono text-base font-semibold tracking-widest text-white uppercase placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-sky-400"
                  >
                    Kilidi Dene
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>

                {feedback && (
                  <p
                    className={`mt-3 flex items-start gap-1.5 text-xs leading-relaxed ${
                      feedback.kind === 'ok'
                        ? 'text-emerald-300'
                        : feedback.kind === 'dup'
                        ? 'text-amber-300'
                        : 'text-red-300'
                    }`}
                  >
                    {feedback.kind === 'ok' ? (
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>{feedback.text}</span>
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Surprise Reward: Certificate (10/10) or Mystery Teaser (<10) */}
      {allCollected ? (
        <CertificateCard userCodes={userCodes} />
      ) : (
        <section className="print-hidden rounded-xl border border-amber-200 bg-gradient-to-r from-amber-50/80 via-white to-sky-50/60 p-5 sm:p-6 dark:border-amber-800/60 dark:from-amber-950/25 dark:via-slate-900 dark:to-sky-950/20">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300">
                <Gift className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 sm:text-base dark:text-slate-50">
                  Gizli Sürpriz Ödül ({count} / {SCENARIOS.length})
                </h2>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
                  {isUnlocked
                    ? `Gizli geçidi açtın! Kalan ${SCENARIOS.length - count} bonus şifreyi de toplarsan ismine özel sürpriz ödülün kilidi açılır.`
                    : `6 şifre ile gizli geçit açılır; 10 bonus şifrenin tamamını topladığında ise ismine özel bir sürpriz seni bekliyor!`}
                </p>
              </div>
            </div>

            {isUnlocked && (
              <form onSubmit={handleSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  value={inputCode}
                  onChange={(e) => {
                    setInputCode(e.target.value.toUpperCase());
                    if (feedback) setFeedback(null);
                  }}
                  placeholder="XXX-000"
                  aria-label="Bonus şifre gir"
                  className="w-36 rounded-lg border border-amber-300 bg-white px-3 py-2 font-mono text-sm font-semibold tracking-wider text-slate-900 uppercase focus:border-sky-500 focus:outline-none dark:border-amber-700 dark:bg-slate-950 dark:text-slate-100"
                />
                <button
                  type="submit"
                  className="whitespace-nowrap rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-400"
                >
                  Ekle
                </button>
              </form>
            )}
          </div>

          {/* 10/10 bonus progress bar */}
          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-slate-600 dark:text-slate-400">
              <span>Bonus ilerlemesi</span>
              <span className="font-mono tabular-nums">{count} / {SCENARIOS.length}</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-amber-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-400 to-emerald-500 transition-all duration-500"
                style={{ width: `${Math.round((count / SCENARIOS.length) * 100)}%` }}
              />
            </div>
          </div>

          {isUnlocked && feedback && (
            <p
              className={`mt-2.5 text-xs ${
                feedback.kind === 'ok'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : feedback.kind === 'dup'
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-red-700 dark:text-red-400'
              }`}
            >
              {feedback.text}
            </p>
          )}
        </section>
      )}

      {/* 10 Key Grid */}
      <section className="print-hidden space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">
              10 Soru Şifre Tablosu
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Kilitli bir soruya tıklayarak doğrudan alıştırmasına geçebilirsin.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {count > 0 && (
              <button
                type="button"
                onClick={handleCopyAll}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {copiedAll ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedAll ? 'Kopyalandı' : 'Açılanları Kopyala'}
              </button>
            )}
            {unlockedIds.length > 0 && (
              <button
                type="button"
                onClick={onResetManual}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Girilenleri Temizle
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {SCENARIOS.map((sc) => {
            const unlocked = allEarnedIds.includes(sc.id);
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => onGoToExercises(sc.id)}
                className={`group flex flex-col justify-between rounded-xl border p-4 text-left transition-all ${
                  unlocked
                    ? 'border-emerald-200 bg-emerald-50/60 hover:border-emerald-400 dark:border-emerald-800/70 dark:bg-emerald-950/25 dark:hover:border-emerald-600'
                    : 'border-slate-200 bg-white hover:border-sky-300 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-sky-700'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                    Soru {String(sc.id).padStart(2, '0')}
                  </span>
                  {unlocked ? (
                    <Unlock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Lock className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                  )}
                </div>
                <p className="mt-2 truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {sc.shortTitle}
                </p>
                <p
                  className={`mt-3 font-mono text-sm font-bold tracking-wider ${
                    unlocked
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {unlocked ? userCodes[sc.id] : '•••-•••'}
                </p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
