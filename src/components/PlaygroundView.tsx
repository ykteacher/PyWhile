import React, { useState } from 'react';
import { PLAYGROUND_SNIPPETS } from '../data/scenarios';
import { Workbench } from './Workbench';

export const PlaygroundView: React.FC = () => {
  const initial = PLAYGROUND_SNIPPETS[0];
  const [activeId, setActiveId] = useState(initial.id);
  const [code, setCode] = useState(initial.code);
  const [defaultCode, setDefaultCode] = useState(initial.code);
  const [inputsText, setInputsText] = useState((initial.inputs ?? []).join('\n'));
  const [maxIterations, setMaxIterations] = useState(500);

  const loadSnippet = (snippetId: string) => {
    const sn = PLAYGROUND_SNIPPETS.find((s) => s.id === snippetId);
    if (!sn) return;
    setActiveId(sn.id);
    setCode(sn.code);
    setDefaultCode(sn.code);
    setInputsText((sn.inputs ?? []).join('\n'));
  };

  return (
    <div className="space-y-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
            Serbest Kod Editörü
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Kendi <code className="font-mono text-sky-700 dark:text-sky-400">while</code> döngülerinizi yazın,
            değişkenleri ve akış diyagramını anlık izleyin.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <label htmlFor="max-iter-select" className="font-medium whitespace-nowrap">
            Maksimum tur sınırı:
          </label>
          <select
            id="max-iter-select"
            value={maxIterations}
            onChange={(e) => setMaxIterations(Number(e.target.value))}
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-800 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value={100}>100 tur</option>
            <option value={500}>500 tur</option>
            <option value={1000}>1000 tur</option>
            <option value={2500}>2500 tur</option>
          </select>
        </div>
      </div>

      {/* Quick snippet loader buttons */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-medium text-slate-500 dark:text-slate-400">
          Hazır kalıplar:
        </span>
        {PLAYGROUND_SNIPPETS.map((sn) => (
          <button
            key={sn.id}
            type="button"
            onClick={() => loadSnippet(sn.id)}
            className={`whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
              activeId === sn.id
                ? 'border-sky-500 bg-sky-50 text-sky-800 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-200'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {sn.label}
          </button>
        ))}
      </div>

      <Workbench
        code={code}
        onCodeChange={setCode}
        defaultCode={defaultCode}
        inputsText={inputsText}
        onInputsChange={setInputsText}
        fileName="pywhile_serbest.py"
        maxIterations={maxIterations}
        editorMinHeight="380px"
        showInputsByDefault={activeId === 'interactive-menu'}
      />
    </div>
  );
};
