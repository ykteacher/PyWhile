import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Lightbulb,
  ChevronRight,
  ChevronLeft,
  ClipboardCheck,
  KeyRound,
  Copy,
  Check,
  Lock,
} from 'lucide-react';
import { SCENARIOS, REQUIRED_CODES_COUNT, type Difficulty, type ExerciseCheck } from '../data/scenarios';
import { runPythonCode } from '../lib/pythonEngine';
import { Workbench } from './Workbench';

interface ScenariosViewProps {
  mode: 'scenario' | 'exercise';
  selectedId: number;
  completedIds: number[];
  userCodes: Record<number, string>;
  onSelect: (id: number) => void;
  onModeChange: (mode: 'scenario' | 'exercise') => void;
  onMarkComplete: (id: number) => void;
  onOpenVault: () => void;
}

const FILTERS: Array<'Tümü' | Difficulty> = ['Tümü', 'Başlangıç', 'Orta', 'İleri'];

export const ScenariosView: React.FC<ScenariosViewProps> = ({
  mode,
  selectedId,
  completedIds,
  userCodes,
  onSelect,
  onModeChange,
  onMarkComplete,
  onOpenVault,
}) => {
  const [filter, setFilter] = useState<'Tümü' | Difficulty>('Tümü');
  const scenario = SCENARIOS.find((s) => s.id === selectedId) ?? SCENARIOS[0];

  const [code, setCode] = useState('');
  const [inputsText, setInputsText] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [showCodesDrawer, setShowCodesDrawer] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [checks, setChecks] = useState<ExerciseCheck[] | null>(null);

  const defaultCode = mode === 'scenario' ? scenario.code : scenario.exercise.starterCode;
  const defaultInputs =
    mode === 'scenario'
      ? (scenario.defaultInputs ?? []).join('\n')
      : (scenario.exercise.defaultInputs ?? []).join('\n');

  useEffect(() => {
    setCode(defaultCode);
    setInputsText(defaultInputs);
    setShowHint(false);
    setChecks(null);
  }, [scenario.id, mode, defaultCode, defaultInputs]);

  const filtered =
    filter === 'Tümü' ? SCENARIOS : SCENARIOS.filter((s) => s.difficulty === filter);

  const handleTestExercise = () => {
    const inputList = inputsText.trim() ? inputsText.replace(/\r\n/g, '\n').split('\n') : [];
    const res = runPythonCode(code, { inputs: inputList, maxIterations: 500 });
    const results = scenario.exercise.validate(code, res.output, res.error);
    setChecks(results);
    if (results.every((c) => c.passed)) {
      onMarkComplete(scenario.id);
    }
  };

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCode(key);
      setTimeout(() => setCopiedCode(null), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleCopyAllEarned = () => {
    const lines = SCENARIOS.filter((s) => completedIds.includes(s.id)).map(
      (s) => `${String(s.id).padStart(2, '0')}. ${s.shortTitle}: ${userCodes[s.id] ?? ''}`
    );
    if (lines.length === 0) return;
    copyText(lines.join('\n'), 'all');
  };

  const allPassed = checks !== null && checks.every((c) => c.passed);
  const isCompleted = completedIds.includes(scenario.id);
  const prevScenario = SCENARIOS.find((s) => s.id === scenario.id - 1);
  const nextScenario = SCENARIOS.find((s) => s.id === scenario.id + 1);
  const earnedCount = completedIds.length;

  return (
    <div className="space-y-6 py-8">
      {/* Header row with mode switch & progress */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
            {mode === 'scenario' ? 'Örnek Senaryolar' : 'Uygulamalı Alıştırmalar'}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
            <span>
              <span className="font-medium tabular-nums text-slate-900 dark:text-slate-200">
                {earnedCount} / {SCENARIOS.length}
              </span>{' '}
              alıştırma tamamlandı
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setShowCodesDrawer((v) => !v)}
              className="inline-flex items-center gap-1.5 font-medium text-sky-700 underline-offset-2 hover:underline dark:text-sky-400"
            >
              <KeyRound className="h-3.5 w-3.5" />
              {showCodesDrawer
                ? 'Şifre Listesini Gizle'
                : `Toplanan Şifrelerim (${earnedCount}/${SCENARIOS.length})`}
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onOpenVault}
              className={`font-semibold underline-offset-2 hover:underline ${
                earnedCount >= REQUIRED_CODES_COUNT
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-700 dark:text-amber-400'
              }`}
            >
              {earnedCount >= REQUIRED_CODES_COUNT
                ? 'Gizli Geçit Açık →'
                : `Gizli Geçit (${earnedCount}/${REQUIRED_CODES_COUNT}) →`}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Interactive segmented filter */}
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  filter === f
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-50'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => onModeChange('scenario')}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                mode === 'scenario'
                  ? 'bg-white text-sky-700 shadow-xs dark:bg-slate-800 dark:text-sky-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              Örnek Kod
            </button>
            <button
              type="button"
              onClick={() => onModeChange('exercise')}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                mode === 'exercise'
                  ? 'bg-white text-sky-700 shadow-xs dark:bg-slate-800 dark:text-sky-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              Alıştırma
            </button>
          </div>
        </div>
      </div>

      {/* Collected Completion Passwords Panel */}
      {showCodesDrawer && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <KeyRound className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                Tamamlama Şifreleri ({earnedCount} / {SCENARIOS.length})
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Her alıştırmayı doğru tamamladığınızda o soruya ait şifre açılır. Tüm şifreleri defterinize not edebilir veya tek tıkla kopyalayabilirsiniz.
              </p>
            </div>
            {earnedCount > 0 && (
              <button
                type="button"
                onClick={handleCopyAllEarned}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {copiedCode === 'all' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedCode === 'all' ? 'Tümü Kopyalandı' : 'Açılan Şifreleri Kopyala'}
              </button>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {SCENARIOS.map((sc) => {
              const unlocked = completedIds.includes(sc.id);
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    onSelect(sc.id);
                    onModeChange('exercise');
                  }}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-left text-xs transition-colors ${
                    unlocked
                      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/30 dark:text-emerald-200'
                      : 'border-slate-200 bg-slate-50 text-slate-500 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400'
                  }`}
                >
                  <span className="font-mono tabular-nums font-semibold">
                    {String(sc.id).padStart(2, '0')}
                  </span>
                  {unlocked ? (
                    <span className="font-mono font-bold tracking-wider">
                      {userCodes[sc.id]}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px]">
                      <Lock className="h-3 w-3" />
                      Kilitli
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Horizontal Scenario Selector Strip */}
      <div className="editor-scroll flex gap-2 overflow-x-auto pb-2">
        {filtered.map((item) => {
          const active = item.id === scenario.id;
          const done = completedIds.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border px-3.5 py-2 text-left text-xs transition-colors ${
                active
                  ? 'border-sky-600 bg-sky-50 font-semibold text-sky-900 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-100'
                  : 'border-slate-200 bg-white font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <span className="font-mono tabular-nums opacity-70">
                {String(item.id).padStart(2, '0')}.
              </span>
              <span>{item.shortTitle}</span>
              {done && (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              )}
            </button>
          );
        })}
      </div>

      {/* Active Scenario / Exercise Brief */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono tabular-nums">Senaryo {String(scenario.id).padStart(2, '0')}</span>
              <span aria-hidden="true">·</span>
              <span>{scenario.difficulty}</span>
              <span aria-hidden="true">·</span>
              <span>{scenario.concept}</span>
              {isCompleted && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Alıştırma Tamamlandı
                  </span>
                </>
              )}
            </div>

            <h2 className="mt-1.5 text-xl font-bold text-slate-900 sm:text-2xl dark:text-slate-50">
              {mode === 'scenario' ? scenario.title : `Görev: ${scenario.exercise.title}`}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
              {mode === 'scenario' ? scenario.summary : scenario.exercise.prompt}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!prevScenario}
              onClick={() => prevScenario && onSelect(prevScenario.id)}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Önceki
            </button>
            <button
              type="button"
              disabled={!nextScenario}
              onClick={() => nextScenario && onSelect(nextScenario.id)}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Sonraki
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {mode === 'scenario' ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 text-sm dark:border-slate-800/80">
            <p className="max-w-3xl text-slate-600 dark:text-slate-300">
              <strong className="font-semibold text-slate-900 dark:text-slate-100">Kritik Not: </strong>
              {scenario.takeaway}
            </p>
            <button
              type="button"
              onClick={() => onModeChange('exercise')}
              className="inline-flex items-center gap-1 whitespace-nowrap font-semibold text-sky-700 hover:text-sky-800 dark:text-sky-400 dark:hover:text-sky-300"
            >
              Bu konunun alıştırmasına geç →
            </button>
          </div>
        ) : (
          <div className="mt-4 space-y-4 border-t border-slate-100 pt-4 dark:border-slate-800/80">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Kriterler
                </h3>
                <ul className="mt-1.5 space-y-1 text-sm text-slate-600 dark:text-slate-300">
                  {scenario.exercise.requirements.map((req, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Örnek Beklenen Çıktı
                </h3>
                <pre className="mt-1.5 overflow-auto rounded-md bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700 dark:bg-slate-950 dark:text-slate-300">
                  {scenario.exercise.expectedOutputPreview}
                </pre>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowHint((v) => !v)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Lightbulb className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                {showHint ? 'İpucunu Gizle' : 'İpucu Göster'}
              </button>

              {isCompleted && !allPassed && (
                <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200">
                  <KeyRound className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Şifre:</span>
                  <strong className="font-mono font-bold tracking-wider">
                    {userCodes[scenario.id]}
                  </strong>
                  <button
                    type="button"
                    onClick={() => copyText(userCodes[scenario.id] ?? '', `brief-${scenario.id}`)}
                    aria-label="Şifreyi kopyala"
                    className="ml-1 rounded p-0.5 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
                  >
                    {copiedCode === `brief-${scenario.id}` ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              )}
            </div>

            {showHint && (
              <p className="rounded-md bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                <strong className="font-semibold">İpucu:</strong> {scenario.exercise.hint}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Exercise Validation Feedback + Unlocked Password */}
      {mode === 'exercise' && checks && (
        <div
          className={`rounded-xl border p-4 sm:p-5 ${
            allPassed
              ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-800/70 dark:bg-emerald-950/30'
              : 'border-amber-200 bg-amber-50/70 dark:border-amber-800/70 dark:bg-amber-950/30'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p
              className={`flex items-center gap-2 text-sm font-semibold ${
                allPassed
                  ? 'text-emerald-800 dark:text-emerald-300'
                  : 'text-amber-900 dark:text-amber-200'
              }`}
            >
              {allPassed ? (
                <>
                  <CheckCircle2 className="h-5 w-5" />
                  Tebrikler! Tüm kontroller başarıyla geçti.
                </>
              ) : (
                <>
                  <XCircle className="h-5 w-5" />
                  Bazı kontroller henüz geçmedi, aşağıdaki ayrıntıları inceleyin.
                </>
              )}
            </p>
            {allPassed && nextScenario && (
              <button
                type="button"
                onClick={() => onSelect(nextScenario.id)}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
              >
                Sonraki Alıştırma
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Unlocked Password Box */}
          {allPassed && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-emerald-300 bg-white px-4 py-3.5 dark:border-emerald-700 dark:bg-slate-950">
              <div className="flex items-center gap-3">
                <KeyRound className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Soru {String(scenario.id).padStart(2, '0')} Tamamlama Şifresi — Kenara not alın
                  </p>
                  <p className="mt-0.5 font-mono text-2xl font-bold tracking-widest text-slate-900 tabular-nums dark:text-emerald-300">
                    {userCodes[scenario.id]}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => copyText(userCodes[scenario.id] ?? '', `pass-${scenario.id}`)}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  {copiedCode === `pass-${scenario.id}` ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-600" />
                      Kopyalandı
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Şifreyi Kopyala
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onOpenVault}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  Şifre Kasasına Git
                </button>
              </div>
            </div>
          )}

          <ul className="mt-3.5 space-y-2">
            {checks.map((chk, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 text-xs leading-relaxed text-slate-800 dark:text-slate-200"
              >
                {chk.passed ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                )}
                <span>
                  <strong className="font-semibold">{chk.label}:</strong> {chk.detail}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Interactive Workbench */}
      <Workbench
        code={code}
        onCodeChange={setCode}
        defaultCode={defaultCode}
        inputsText={inputsText}
        onInputsChange={setInputsText}
        inputHelp={scenario.inputHelp}
        fileName={`${String(scenario.id).padStart(2, '0')}_${scenario.slug}${mode === 'exercise' ? '_alistirma' : ''}.py`}
        showInputsByDefault={Boolean(defaultInputs)}
        extraToolbarActions={
          mode === 'exercise' ? (
            <button
              type="button"
              onClick={handleTestExercise}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
            >
              <ClipboardCheck className="h-4 w-4" />
              Kodu Test Et
            </button>
          ) : undefined
        }
      />
    </div>
  );
};
