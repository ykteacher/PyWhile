import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  RotateCcw,
  StepForward,
  StepBack,
  Copy,
  Check,
  AlertTriangle,
  Pause,
  Terminal,
  GitBranch,
  Keyboard,
  ShieldAlert,
} from 'lucide-react';
import { runPythonCode, type RunResult, type TraceStep } from '../lib/pythonEngine';
import { CodeEditor } from './CodeEditor';
import { LoopFlowchart } from './LoopFlowchart';

interface WorkbenchProps {
  code: string;
  onCodeChange: (code: string) => void;
  defaultCode: string;
  inputsText: string;
  onInputsChange: (val: string) => void;
  inputHelp?: string;
  fileName?: string;
  maxIterations?: number;
  onRunResult?: (result: RunResult) => void;
  extraToolbarActions?: React.ReactNode;
  editorMinHeight?: string;
  showInputsByDefault?: boolean;
}

export const Workbench: React.FC<WorkbenchProps> = ({
  code,
  onCodeChange,
  defaultCode,
  inputsText,
  onInputsChange,
  inputHelp,
  maxIterations = 500,
  onRunResult,
  extraToolbarActions,
  editorMinHeight = '280px',
  showInputsByDefault = false,
}) => {
  const [result, setResult] = useState<RunResult | null>(null);
  const [stepIdx, setStepIdx] = useState<number>(-1);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showInputs, setShowInputs] = useState(showInputsByDefault || code.includes('input('));
  const [showVisualizer, setShowVisualizer] = useState(true);
  const timerRef = useRef<number | null>(null);

  const hasInputCall = /\binput\s*\(/.test(code);

  useEffect(() => {
    setShowInputs(showInputsByDefault || /\binput\s*\(/.test(code));
  }, [defaultCode, showInputsByDefault]);

  useEffect(() => {
    stopAutoPlay();
    setResult(null);
    setStepIdx(-1);
  }, [defaultCode]);

  const stopAutoPlay = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsAutoPlaying(false);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, []);

  const parseInputs = (): string[] => {
    if (!inputsText.trim()) return [];
    return inputsText.replace(/\r\n/g, '\n').split('\n');
  };

  const execute = (startStepping = false): RunResult => {
    stopAutoPlay();
    const res = runPythonCode(code, {
      inputs: parseInputs(),
      maxIterations,
      maxSteps: Math.max(1200, maxIterations * 8),
    });
    setResult(res);
    if (startStepping && res.steps.length > 0) {
      setStepIdx(0);
    } else {
      setStepIdx(res.steps.length > 0 ? res.steps.length - 1 : -1);
    }
    onRunResult?.(res);
    return res;
  };

  const handleStepForward = () => {
    if (!result) {
      execute(true);
      return;
    }
    setStepIdx((prev) => Math.min(result.steps.length - 1, prev + 1));
  };

  const handleStepBack = () => {
    if (!result) return;
    stopAutoPlay();
    setStepIdx((prev) => Math.max(0, prev - 1));
  };

  const toggleAutoPlay = () => {
    if (isAutoPlaying) {
      stopAutoPlay();
      return;
    }
    let currentResult = result;
    if (!currentResult || stepIdx >= currentResult.steps.length - 1) {
      currentResult = execute(true);
    }
    if (!currentResult || currentResult.steps.length === 0) return;
    setShowVisualizer(true);
    setIsAutoPlaying(true);
    timerRef.current = window.setInterval(() => {
      setStepIdx((prev) => {
        if (!currentResult || prev >= currentResult.steps.length - 1) {
          stopAutoPlay();
          return prev;
        }
        return prev + 1;
      });
    }, 520);
  };

  const handleReset = () => {
    stopAutoPlay();
    onCodeChange(defaultCode);
    setResult(null);
    setStepIdx(-1);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored safely
    }
  };

  const activeStep: TraceStep | null =
    result && stepIdx >= 0 && stepIdx < result.steps.length ? result.steps[stepIdx] : null;
  const displayedOutput = activeStep ? activeStep.outputSoFar : result?.output ?? '';
  const displayedVars = activeStep ? activeStep.vars : result?.finalVars ?? {};
  const varEntries = Object.entries(displayedVars);

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      {/* Left Zone: Editor + Input Queue + Console */}
      <div className={`flex flex-col gap-4 ${showVisualizer ? 'xl:col-span-7' : 'xl:col-span-12'}`}>
        {/* Simple Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => execute(false)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              <Play className="h-4 w-4 fill-current" />
              Çalıştır
            </button>

            {extraToolbarActions}

            <button
              type="button"
              onClick={toggleAutoPlay}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {isAutoPlaying ? (
                <>
                  <Pause className="h-4 w-4" />
                  Duraklat
                </>
              ) : (
                <>
                  <StepForward className="h-4 w-4" />
                  Adım İzle
                </>
              )}
            </button>
          </div>

          <div className="flex items-center gap-1">
            {(hasInputCall || showInputs) && (
              <button
                type="button"
                onClick={() => setShowInputs((v) => !v)}
                className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  showInputs
                    ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                }`}
              >
                <Keyboard className="h-3.5 w-3.5" />
                Girdiler
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowVisualizer((v) => !v)}
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                showVisualizer
                  ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              <GitBranch className="h-3.5 w-3.5" />
              Akış
            </button>
            <button
              type="button"
              onClick={handleCopy}
              title="Kodu kopyala"
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleReset}
              title="Sıfırla"
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Code Editor */}
        <CodeEditor
          value={code}
          onChange={(v) => {
            onCodeChange(v);
            if (isAutoPlaying) stopAutoPlay();
          }}
          onRun={() => execute(false)}
          activeLine={activeStep && activeStep.event !== 'done' ? activeStep.line : null}
          errorLine={result?.errorLine ?? null}
          minHeight={editorMinHeight}
        />

        {/* Input Queue */}
        {(showInputs || hasInputCall) && (
          <div className="rounded-lg border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
            <label
              htmlFor="py-inputs-queue"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              <Keyboard className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
              Girdiler (her satıra bir değer)
            </label>
            <textarea
              id="py-inputs-queue"
              value={inputsText}
              onChange={(e) => onInputsChange(e.target.value)}
              rows={Math.min(4, Math.max(2, inputsText.split('\n').length))}
              placeholder="Her satıra bir değer yazın..."
              className="w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-[13px] text-slate-800 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-[#0B1120] dark:text-slate-100"
            />
            {inputHelp && (
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{inputHelp}</p>
            )}
          </div>
        )}

        {/* Output Console */}
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-950 text-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-1.5 border-b border-slate-800 px-4 py-2 text-xs font-medium text-slate-300">
            <Terminal className="h-3.5 w-3.5 text-sky-400" />
            Çıktı
          </div>
          <div className="editor-scroll max-h-52 min-h-[100px] overflow-auto px-4 py-3 font-mono text-[13px] leading-relaxed">
            {!result && <p className="text-slate-500">Çıktı burada görünecek.</p>}
            {result && displayedOutput && (
              <pre className="whitespace-pre-wrap text-emerald-300">{displayedOutput}</pre>
            )}
            {result && !displayedOutput && !result.error && (
              <p className="text-slate-500">(Çıktı yok)</p>
            )}
            {result?.error && (
              <div
                className={`mt-1 flex items-start gap-2 rounded-md border p-3 text-xs ${
                  result.stoppedByLimit
                    ? 'border-amber-500/40 bg-amber-950/50 text-amber-200'
                    : 'border-red-500/40 bg-red-950/50 text-red-200'
                }`}
              >
                {result.stoppedByLimit ? (
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                )}
                <div>
                  <p className="font-semibold">
                    {result.stoppedByLimit
                      ? 'Sonsuz Döngü Koruması'
                      : `Hata${result.errorLine ? ` (Satır ${result.errorLine})` : ''}`}
                  </p>
                  <p className="mt-0.5 leading-relaxed opacity-90">{result.error}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right Zone: Optional Clean Visualizer */}
      {showVisualizer && (
        <div className="flex flex-col gap-4 xl:col-span-5">
          <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Akış Diyagramı
              </h3>
              {result && result.steps.length > 0 && (
                <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                  {stepIdx + 1} / {result.steps.length}
                </span>
              )}
            </div>

            <LoopFlowchart
              activeNode={activeStep?.node ?? null}
              conditionResult={activeStep?.conditionResult}
            />

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={handleStepBack}
                disabled={!result || stepIdx <= 0}
                className="inline-flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <StepBack className="h-3.5 w-3.5" />
                Önceki
              </button>
              <button
                type="button"
                onClick={handleStepForward}
                disabled={Boolean(result && stepIdx >= result.steps.length - 1)}
                className="inline-flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-md border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 transition-colors hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300 dark:hover:bg-sky-900/60"
              >
                <StepForward className="h-3.5 w-3.5" />
                {result ? 'Sonraki' : 'Adım Başlat'}
              </button>
            </div>

            {activeStep && (
              <p className="mt-3 rounded-md bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-700 dark:bg-slate-950/70 dark:text-slate-300">
                {activeStep.message}
              </p>
            )}
          </div>

          {varEntries.length > 0 && (
            <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
              <h3 className="mb-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                Değişkenler
              </h3>
              <table className="w-full text-left text-xs">
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums dark:divide-slate-800/80">
                  {varEntries.map(([name, val]) => (
                    <tr key={name}>
                      <td className="py-1.5 pr-3 font-medium text-sky-700 dark:text-sky-300">
                        {name}
                      </td>
                      <td className="break-all py-1.5 text-slate-800 dark:text-slate-200">
                        {val}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
