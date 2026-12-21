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
} from 'lucide-react';
import { SCENARIOS, REQUIRED_CODES_COUNT, type ExerciseCheck } from '../data/scenarios';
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
  const scenario = SCENARIOS.find((s) => s.id === selectedId) ?? SCENARIOS[0];

  const [code, setCode] = useState('');
  const [inputsText, setInputsText] = useState('');
  const [showHint, setShowHint] = useState(false);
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

  const allPassed = checks !== null && checks.every((c) => c.passed);
  const isCompleted = completedIds.includes(scenario.id);
  const prevScenario = SCENARIOS.find((s) => s.id === scenario.id - 1);
  const nextScenario = SCENARIOS.find((s) => s.id === scenario.id + 1);
  const earnedCount = completedIds.length;

  return (
    <div className="space-y-6 py-8">
      {/* Clean Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            {mode === 'scenario' ? 'Örnekler' : 'Alıştırmalar'}
          </h1>
          <button
            type="button"
            onClick={onOpenVault}
            className="text-sm font-medium text-sky-700 underline-offset-2 hover:underline dark:text-sky-400"
          >
            Şifre Kasası: {earnedCount} / {REQUIRED_CODES_COUNT}
          </button>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => onModeChange('scenario')}
            className={`whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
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
            className={`whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              mode === 'exercise'
                ? 'bg-white text-sky-700 shadow-xs dark:bg-slate-800 dark:text-sky-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Alıştırma
          </button>
        </div>
      </div>

      {/* Simple Numbered Strip (01 - 10) */}
      <div className="editor-scroll flex gap-2 overflow-x-auto pb-1">
        {SCENARIOS.map((item) => {
          const active = item.id === scenario.id;
          const done = completedIds.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-2 text-xs transition-colors ${
                active
                  ? 'border-sky-600 bg-sky-50 font-semibold text-sky-900 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-100'
                  : 'border-slate-200 bg-white font-medium text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <span className="font-mono tabular-nums">
                {String(item.id).padStart(2, '0')}
              </span>
              {done && (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              )}
            </button>
          );
        })}
      </div>

      {/* Minimal Task / Example Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <h2 className="text-xl font-bold text-slate-900 sm:text-2xl dark:text-slate-50">
              {String(scenario.id).padStart(2, '0')}.{' '}
              {mode === 'scenario' ? scenario.title : scenario.exercise.title}
            </h2>
            <p className="mt-2 text-base leading-relaxed text-slate-600 dark:text-slate-300">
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
            <p className="text-slate-600 dark:text-slate-300">{scenario.takeaway}</p>
            <button
              type="button"
              onClick={() => onModeChange('exercise')}
              className="whitespace-nowrap font-semibold text-sky-700 hover:text-sky-800 dark:text-sky-400 dark:hover:text-sky-300"
            >
              Alıştırmaya geç →
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-4 border-t border-slate-100 pt-5 dark:border-slate-800/80">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowHint((v) => !v)}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-900/50"
              >
                <Lightbulb className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                {showHint ? 'İpucunu Gizle' : 'İpucu Göster'}
              </button>

              {isCompleted && !allPassed && (
                <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-sm text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200">
                  <KeyRound className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <strong className="font-mono font-bold tracking-wider">
                    {userCodes[scenario.id]}
                  </strong>
                  <button
                    type="button"
                    onClick={() => copyText(userCodes[scenario.id] ?? '', `brief-${scenario.id}`)}
                    aria-label="Şifreyi kopyala"
                    className="rounded p-0.5 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
                  >
                    {copiedCode === `brief-${scenario.id}` ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                </div>
              )}
            </div>

            {showHint && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-100">
                <p className="flex items-center gap-2 text-sm font-bold text-amber-800 dark:text-amber-300">
                  <Lightbulb className="h-4 w-4" />
                  İpucu
                </p>
                <p className="mt-2 font-mono text-[13px] font-medium leading-relaxed">
                  {scenario.exercise.hint}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span>Beklenen çıktı:</span>
              <code className="rounded bg-slate-100 px-2 py-1 font-mono text-xs text-slate-800 dark:bg-slate-950 dark:text-slate-200">
                {scenario.exercise.expectedOutputPreview.replace(/\n/g, '  /  ')}
              </code>
            </div>
          </div>
        )}
      </div>

      {/* Validation Result + Password */}
      {mode === 'exercise' && checks && (
        <div
          className={`rounded-xl border p-5 ${
            allPassed
              ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-800/70 dark:bg-emerald-950/30'
              : 'border-amber-200 bg-amber-50/70 dark:border-amber-800/70 dark:bg-amber-950/30'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p
              className={`flex items-center gap-2 text-base font-semibold ${
                allPassed
                  ? 'text-emerald-800 dark:text-emerald-300'
                  : 'text-amber-900 dark:text-amber-200'
              }`}
            >
              {allPassed ? (
                <>
                  <CheckCircle2 className="h-5 w-5" />
                  Doğru! Tüm kontroller geçti.
                </>
              ) : (
                <>
                  <XCircle className="h-5 w-5" />
                  Henüz eksik var, tekrar deneyin.
                </>
              )}
            </p>
            {allPassed && nextScenario && (
              <button
                type="button"
                onClick={() => onSelect(nextScenario.id)}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
              >
                Sonraki Soru
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>

          {allPassed && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-emerald-300 bg-white px-4 py-3.5 dark:border-emerald-700 dark:bg-slate-950">
              <div className="flex items-center gap-3">
                <KeyRound className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Soru {String(scenario.id).padStart(2, '0')} şifresi — Not alın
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
                      Kopyala
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onOpenVault}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  Şifre Kasası
                </button>
              </div>
            </div>
          )}

          {!allPassed && (
            <ul className="mt-3 space-y-1.5">
              {checks
                .filter((c) => !c.passed)
                .map((chk, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-sm text-slate-800 dark:text-slate-200"
                  >
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                    <span>{chk.detail}</span>
                  </li>
                ))}
            </ul>
          )}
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
        fileName={`${String(scenario.id).padStart(2, '0')}_${scenario.slug}.py`}
        showInputsByDefault={Boolean(defaultInputs)}
        extraToolbarActions={
          mode === 'exercise' ? (
            <button
              type="button"
              onClick={handleTestExercise}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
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
