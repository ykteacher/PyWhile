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
print("Tamamlandı!")`;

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
    <div className="space-y-20 pb-16">
      {/* Hero Split */}
      <section className="grid grid-cols-1 items-stretch gap-10 pt-8 lg:grid-cols-12 lg:gap-12 lg:pt-12">
        <div className="flex flex-col justify-center lg:col-span-6">
          <p className="mb-3 text-sm font-medium text-sky-700 dark:text-sky-400">
            Python İnteraktif Öğrenme Laboratuvarı
          </p>
          <h1
            className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl dark:text-slate-50"
            style={{ textWrap: 'balance', lineHeight: 1.08 }}
          >
            Python&apos;da while döngüsünü adım adım görerek öğrenin.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
            Bir koşul doğru olduğu sürece kodun nasıl tekrarlandığını canlı akış diyagramıyla izleyin,
            tarayıcıda düzenleyip çalıştırın ve 10 uygulamalı senaryoyla pekiştirin.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onGoToScenarios}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              Senaryolara Başla
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onOpenPlayground}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              Serbest Editörü Aç
            </button>
          </div>

          {/* Unboxed concise metadata */}
          <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500 dark:text-slate-400">
            <span className="tabular-nums">10 örnek senaryo</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">10 doğrulamalı alıştırma</span>
            <span aria-hidden="true">·</span>
            <span>Kurulum gerektirmez</span>
          </div>
        </div>

        {/* Live Mini Loop Simulator */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70 lg:col-span-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Canlı Döngü Simülatörü
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={togglePlay}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-sky-700 transition-colors hover:bg-sky-100 dark:bg-sky-950/60 dark:text-sky-300 dark:hover:bg-sky-900/60"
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
                aria-label="Simülatörü sıfırla"
                className="inline-flex items-center rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
            <div className="space-y-3">
              <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50 py-2 font-mono text-[12.5px] leading-relaxed dark:border-slate-800 dark:bg-[#0B1120]">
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

              <div className="rounded-lg bg-slate-50 px-3 py-2.5 text-xs dark:bg-slate-950/70">
                <div className="flex items-center justify-between font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  <span>
                    sayac = <strong className="text-sky-700 dark:text-sky-300">{step?.vars.sayac ?? '—'}</strong>
                  </span>
                  <span className="tabular-nums">
                    Adım {stepIdx + 1}/{HERO_TRACE.steps.length}
                  </span>
                </div>
                <p className="mt-1 text-slate-700 dark:text-slate-300">{step?.message}</p>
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

      {/* Syntax & 3 Pillars */}
      <section className="border-t border-slate-200 pt-14 dark:border-slate-800">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
            while döngüsü nasıl çalışır?
          </h2>
          <p className="mt-2.5 text-base text-slate-600 dark:text-slate-300">
            Tekrar sayısının önceden kesin olmadığı durumlarda <code className="rounded bg-slate-100 px-1.5 py-0.5 text-sm text-sky-700 dark:bg-slate-800 dark:text-sky-300">while</code> kullanılır.
            Her sağlıklı döngü üç temel parçadan oluşur:
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
          <div className="space-y-2 border-t border-slate-200 pt-5 dark:border-slate-800">
            <p className="font-mono text-xs text-sky-700 dark:text-sky-400">01. Başlangıç</p>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Döngü öncesi durum
            </h3>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Koşulda kullanılacak değişken (<code className="font-mono text-slate-900 dark:text-slate-100">sayac = 1</code>)
              döngü başlamadan hemen önce tanımlanır.
            </p>
          </div>
          <div className="space-y-2 border-t border-slate-200 pt-5 dark:border-slate-800">
            <p className="font-mono text-xs text-sky-700 dark:text-sky-400">02. Koşul</p>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Devam etme şartı
            </h3>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Her turdan önce <code className="font-mono text-slate-900 dark:text-slate-100">while kosul:</code> ifadesi
              denetlenir. Sonuç <code className="font-mono">True</code> ise girintili blok çalışır.
            </p>
          </div>
          <div className="space-y-2 border-t border-slate-200 pt-5 dark:border-slate-800">
            <p className="font-mono text-xs text-sky-700 dark:text-sky-400">03. Güncelleme</p>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Çıkışa doğru ilerleme
            </h3>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Gövde içinde değer mutlaka güncellenir (<code className="font-mono text-slate-900 dark:text-slate-100">sayac += 1</code>).
              Aksi halde sonsuz döngü oluşur.
            </p>
          </div>
        </div>
      </section>

      {/* Control Keywords + while vs for */}
      <section className="grid grid-cols-1 gap-10 border-t border-slate-200 pt-14 dark:border-slate-800 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-6">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Önemli kontrol anahtar kelimeleri
          </h2>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            <div className="py-4">
              <p className="font-mono text-sm font-semibold text-amber-700 dark:text-amber-400">break</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Koşul hâlâ doğru olsa bile döngüyü anında sonlandırır ve döngüden sonraki ilk satıra geçer.
                Şifre doğrulama ve tahmin oyunlarında vazgeçilmezdir.
              </p>
            </div>
            <div className="py-4">
              <p className="font-mono text-sm font-semibold text-violet-700 dark:text-violet-400">while + if</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Yalnızca istediğiniz şartı sağlayan değerleri işlemek için döngü gövdesinde{' '}
                <code className="font-mono">if / elif / else</code> kullanabilirsiniz. Sayaç
                güncellemesini her zaman <code className="font-mono">if</code> bloğunun dışında tutun.
              </p>
            </div>
            <div className="py-4">
              <p className="font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-400">while ... else</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Döngü <code className="font-mono">break</code> ile kesilmeden normal biçimde (koşul
                <code className="font-mono"> False</code> olarak) tamamlandığında <code className="font-mono">else</code> bloğu çalışır.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            while mı, for mu?
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Doğru döngü seçimi kodun okunabilirliğini ve güvenliğini artırır.
          </p>
          <div className="mt-5 overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/60">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
                  <th className="px-4 py-3 font-semibold">Ölçüt</th>
                  <th className="px-4 py-3 font-semibold text-sky-700 dark:text-sky-400">while</th>
                  <th className="px-4 py-3 font-semibold">for</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-600 dark:divide-slate-800/80 dark:text-slate-300">
                <tr>
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">Tekrar sayısı</td>
                  <td className="px-4 py-3">Önceden belirsiz</td>
                  <td className="px-4 py-3">Genellikle belirli</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">Kontrol tipi</td>
                  <td className="px-4 py-3">Mantıksal koşul</td>
                  <td className="px-4 py-3">Koleksiyon / range</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">En iyi kullanım</td>
                  <td className="px-4 py-3">Menü, şifre, oyun, sensör</td>
                  <td className="px-4 py-3">Liste ve metin tarama</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">Sonsuz döngü riski</td>
                  <td className="px-4 py-3">Güncelleme unutulursa var</td>
                  <td className="px-4 py-3">Çok düşük</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 10 Scenarios Curriculum Grid */}
      <section className="border-t border-slate-200 pt-14 dark:border-slate-800">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
              10 uygulamalı senaryo ve alıştırma
            </h2>
            <p className="mt-2 text-base text-slate-600 dark:text-slate-300">
              Başlangıçtan ileri seviyeye kadar her senaryo hem örnek kod hem doğrulamalı alıştırma içerir.
            </p>
          </div>
          <p className="font-mono text-sm tabular-nums text-slate-600 dark:text-slate-300">
            İlerleme: {completedIds.length} / {SCENARIOS.length} tamamlandı
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
          {SCENARIOS.map((sc: Scenario) => {
            const done = completedIds.includes(sc.id);
            return (
              <div
                key={sc.id}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-sky-300 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-sky-700"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      {sc.difficulty}
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      {sc.concept}
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      {sc.readTime}
                    </span>
                    {done && (
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Tamamlandı
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {String(sc.id).padStart(2, '0')}. {sc.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {sc.summary}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3.5 text-sm dark:border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => onOpenScenario(sc.id, 'scenario')}
                    className="font-semibold text-sky-700 transition-colors hover:text-sky-800 dark:text-sky-400 dark:hover:text-sky-300"
                  >
                    Örneği İncele
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenScenario(sc.id, 'exercise')}
                    className="font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100"
                  >
                    Alıştırmayı Çöz →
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
