import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Play,
  Pause,
  RotateCcw,
  StepForward,
} from 'lucide-react';
import { SCENARIOS, type Scenario } from '../data/scenarios';
import { runPythonCode } from '../lib/pythonEngine';
import { highlightPythonLine } from '../lib/highlightPython';
import { LoopFlowchart } from './LoopFlowchart';

interface GuideViewProps {
  completedIds: number[];
  onOpenScenario: (id: number, mode: 'scenario' | 'exercise') => void;
  onOpenPlayground: () => void;
  onGoToScenarios: () => void;
}

const HERO_DEMO_CODE = `sayac = 1
while sayac <= 3:
    print("Adım:", sayac)
    sayac += 1
print("Bitti!")`;

const HERO_LINES = HERO_DEMO_CODE.split('\n');
const HERO_TRACE = runPythonCode(HERO_DEMO_CODE);

export const GuideView: React.FC<GuideViewProps> = ({
  completedIds,
  onOpenScenario,
  onOpenPlayground,
  onGoToScenarios,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timerRef = useRef<number | null>(null);

  const step = HERO_TRACE.steps[stepIdx] ?? HERO_TRACE.steps[0];

  const stop = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setPlaying(false);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, []);

  const togglePlay = () => {
    if (playing) {
      stop();
      return;
    }
    if (stepIdx >= HERO_TRACE.steps.length - 1) setStepIdx(0);
    setPlaying(true);
    timerRef.current = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= HERO_TRACE.steps.length - 1) {
          stop();
          return prev;
        }
        return prev + 1;
      });
    }, 850);
  };

  return (
    <div className="space-y-16 pb-16">
      {/* Calm Hero Split */}
      <section className="grid grid-cols-1 items-center gap-10 pt-8 lg:grid-cols-12 lg:gap-12 lg:pt-12">
        <div className="lg:col-span-6">
          <h1
            className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl dark:text-slate-50"
            style={{ textWrap: 'balance', lineHeight: 1.08 }}
          >
            Python&apos;da while döngüsünü adım adım öğrenin.
          </h1>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
            10 basit örnek ve alıştırma ile koşul doğru olduğu sürece tekrar eden döngüleri deneyerek kavrayın.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onGoToScenarios}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              Örneklere Başla
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onOpenPlayground}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              Editörü Aç
            </button>
          </div>
        </div>

        {/* Compact Live Demo */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70 lg:col-span-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Canlı Örnek
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={togglePlay}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-sky-700 transition-colors hover:bg-sky-100 dark:bg-sky-950/60 dark:text-sky-300"
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {playing ? 'Duraklat' : 'Oynat'}
              </button>
              <button
                type="button"
                onClick={() => {
                  stop();
                  setStepIdx((p) => (p + 1) % HERO_TRACE.steps.length);
                }}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <StepForward className="h-3.5 w-3.5" />
                Adım
              </button>
              <button
                type="button"
                onClick={() => {
                  stop();
                  setStepIdx(0);
                }}
                aria-label="Sıfırla"
                className="inline-flex items-center rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
            <div className="space-y-3">
              <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50 py-2 font-mono text-[13px] leading-relaxed dark:border-slate-800 dark:bg-[#0B1120]">
                {HERO_LINES.map((ln, idx) => {
                  const lineNum = idx + 1;
                  const active = step && step.event !== 'done' && step.line === lineNum;
                  return (
                    <div
                      key={lineNum}
                      className={`flex gap-3 px-3 py-0.5 transition-colors ${
                        active ? 'bg-sky-500/15 dark:bg-sky-400/20' : ''
                      }`}
                    >
                      <span className="w-3 select-none text-right tabular-nums text-slate-400 dark:text-slate-600">
                        {lineNum}
                      </span>
                      <span className="whitespace-pre">{highlightPythonLine(ln, lineNum)}</span>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:bg-slate-950/70 dark:text-slate-300">
                <span className="font-mono text-sky-700 dark:text-sky-300">
                  sayac = {step?.vars.sayac ?? '—'}
                </span>
                <p className="mt-0.5">{step?.message}</p>
              </div>
            </div>

            <LoopFlowchart
              activeNode={step?.node ?? null}
              conditionResult={step?.conditionResult}
              compact
            />
          </div>
        </div>
      </section>

      {/* Simple 3-Step Rule */}
      <section className="border-t border-slate-200 pt-12 dark:border-slate-800">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          3 temel parça
        </h2>
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="space-y-1.5 border-t border-slate-200 pt-4 dark:border-slate-800">
            <p className="font-mono text-xs text-sky-700 dark:text-sky-400">01. Başlangıç</p>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Döngüden önce sayaç tanımlanır (<code className="font-mono text-slate-900 dark:text-slate-100">sayac = 1</code>).
            </p>
          </div>
          <div className="space-y-1.5 border-t border-slate-200 pt-4 dark:border-slate-800">
            <p className="font-mono text-xs text-sky-700 dark:text-sky-400">02. Koşul</p>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Şart doğru oldukça blok çalışır (<code className="font-mono text-slate-900 dark:text-slate-100">while sayac &lt;= 5:</code>).
            </p>
          </div>
          <div className="space-y-1.5 border-t border-slate-200 pt-4 dark:border-slate-800">
            <p className="font-mono text-xs text-sky-700 dark:text-sky-400">03. Güncelleme</p>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Her turda değer değişir (<code className="font-mono text-slate-900 dark:text-slate-100">sayac += 1</code>).
            </p>
          </div>
        </div>
      </section>

      {/* Clean 10-Exercise List */}
      <section className="border-t border-slate-200 pt-12 dark:border-slate-800">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            10 örnek ve alıştırma
          </h2>
          <span className="font-mono text-sm tabular-nums text-slate-500 dark:text-slate-400">
            {completedIds.length} / {SCENARIOS.length} tamamlandı
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2">
          {SCENARIOS.map((sc: Scenario) => {
            const done = completedIds.includes(sc.id);
            return (
              <div
                key={sc.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4 transition-colors hover:border-sky-300 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-sky-700"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs tabular-nums text-slate-400">
                      {String(sc.id).padStart(2, '0')}
                    </span>
                    <h3 className="truncate text-base font-semibold text-slate-900 dark:text-slate-100">
                      {sc.title}
                    </h3>
                    {done && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => onOpenScenario(sc.id, 'scenario')}
                    className="whitespace-nowrap text-sky-700 hover:underline dark:text-sky-400"
                  >
                    Örnek
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenScenario(sc.id, 'exercise')}
                    className="whitespace-nowrap text-slate-600 hover:text-slate-900 hover:underline dark:text-slate-300 dark:hover:text-slate-50"
                  >
                    Alıştırma →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
