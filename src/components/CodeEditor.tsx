import React, { useRef } from 'react';
import { highlightPythonLine } from '../lib/highlightPython';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  onRun?: () => void;
  activeLine?: number | null;
  errorLine?: number | null;
  minHeight?: string;
  readOnly?: boolean;
  ariaLabel?: string;
}

export const CodeEditor: React.FC<CodeEditorProps> = ({
  value,
  onChange,
  onRun,
  activeLine = null,
  errorLine = null,
  minHeight = '320px',
  readOnly = false,
  ariaLabel = 'Python kod editörü',
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLDivElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  const lines = value.replace(/\r\n/g, '\n').split('\n');

  const syncScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (preRef.current) {
      preRef.current.scrollTop = ta.scrollTop;
      preRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const ta = textareaRef.current;
    if (!ta) return;

    // Ctrl/Cmd + Enter to run
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      onRun?.();
      return;
    }

    if (readOnly) return;

    const start = ta.selectionStart;
    const end = ta.selectionEnd;

    // Tab / Shift+Tab indentation
    if (e.key === 'Tab') {
      e.preventDefault();
      if (e.shiftKey) {
        const lineStart = value.lastIndexOf('\n', start - 1) + 1;
        const selected = value.slice(lineStart, end);
        const unindented = selected.replace(/^ {1,4}/gm, '');
        const diff = selected.length - unindented.length;
        const nextVal = value.slice(0, lineStart) + unindented + value.slice(end);
        onChange(nextVal);
        requestAnimationFrame(() => {
          ta.selectionStart = Math.max(lineStart, start - (start > lineStart ? Math.min(4, start - lineStart) : 0));
          ta.selectionEnd = Math.max(ta.selectionStart, end - diff);
        });
      } else {
        const nextVal = value.slice(0, start) + '    ' + value.slice(end);
        onChange(nextVal);
        requestAnimationFrame(() => {
          ta.selectionStart = start + 4;
          ta.selectionEnd = start + 4;
        });
      }
      return;
    }

    // Auto-indent on Enter
    if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      const lineStart = value.lastIndexOf('\n', start - 1) + 1;
      const currentLine = value.slice(lineStart, start);
      const leadingSpaces = currentLine.match(/^ */)?.[0] ?? '';
      const trimmedRight = currentLine.trimEnd();
      const extraIndent = trimmedRight.endsWith(':') ? '    ' : '';
      const insert = '\n' + leadingSpaces + extraIndent;
      const nextVal = value.slice(0, start) + insert + value.slice(end);
      onChange(nextVal);
      requestAnimationFrame(() => {
        const pos = start + insert.length;
        ta.selectionStart = pos;
        ta.selectionEnd = pos;
      });
    }
  };

  return (
    <div
      className="relative flex w-full overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0D1526]"
      style={{ minHeight }}
    >
      {/* Line numbers gutter */}
      <div
        ref={gutterRef}
        aria-hidden="true"
        className="select-none overflow-hidden border-r border-slate-100 bg-slate-50/80 py-3.5 text-right font-mono text-[13px] leading-[1.65] tabular-nums text-slate-400 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-600"
        style={{ width: '3rem' }}
      >
        {lines.map((_, idx) => {
          const lineNum = idx + 1;
          const isErr = errorLine === lineNum;
          const isAct = activeLine === lineNum;
          return (
            <div
              key={lineNum}
              className={`pr-2.5 ${
                isErr
                  ? 'bg-red-500/15 font-semibold text-red-600 dark:text-red-400'
                  : isAct
                  ? 'bg-sky-500/15 font-semibold text-sky-700 dark:text-sky-300'
                  : ''
              }`}
            >
              {lineNum}
            </div>
          );
        })}
      </div>

      {/* Overlay code area */}
      <div className="relative flex-1 overflow-hidden">
        {/* Highlighted mirror */}
        <div
          ref={preRef}
          aria-hidden="true"
          className="pointer-events-none h-full w-full overflow-hidden whitespace-pre py-3.5 font-mono text-[13px] leading-[1.65]"
        >
          {lines.map((line, idx) => {
            const lineNum = idx + 1;
            const isErr = errorLine === lineNum;
            const isAct = activeLine === lineNum;
            return (
              <div
                key={lineNum}
                className={`px-4 ${
                  isErr
                    ? 'bg-red-500/12 dark:bg-red-500/20'
                    : isAct
                    ? 'bg-sky-500/12 dark:bg-sky-400/18'
                    : ''
                }`}
              >
                {highlightPythonLine(line, lineNum)}
              </div>
            );
          })}
        </div>

        {/* Editable transparent textarea */}
        <textarea
          ref={textareaRef}
          aria-label={ariaLabel}
          value={value}
          readOnly={readOnly}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onScroll={syncScroll}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          className="code-input editor-scroll absolute inset-0 h-full w-full resize-none overflow-auto whitespace-pre bg-transparent px-4 py-3.5 font-mono text-[13px] leading-[1.65] text-transparent caret-sky-600 selection:bg-sky-200/60 focus:outline-none dark:caret-sky-400 dark:selection:bg-sky-500/30"
        />
      </div>
    </div>
  );
};
