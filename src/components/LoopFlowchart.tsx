import React from 'react';
import type { FlowchartNodeId } from '../lib/pythonEngine';

interface LoopFlowchartProps {
  activeNode: FlowchartNodeId | null;
  conditionResult?: boolean;
  compact?: boolean;
}

export const LoopFlowchart: React.FC<LoopFlowchartProps> = ({
  activeNode,
  conditionResult,
  compact = false,
}) => {
  const isNodeActive = (id: FlowchartNodeId) => activeNode === id;

  const nodeFill = (id: FlowchartNodeId) => {
    if (!isNodeActive(id)) {
      return 'fill-white stroke-slate-300 dark:fill-slate-900 dark:stroke-slate-700';
    }
    if (id === 'break_exit') {
      return 'fill-amber-50 stroke-amber-500 dark:fill-amber-950/60 dark:stroke-amber-400';
    }
    if (id === 'continue_jump') {
      return 'fill-violet-50 stroke-violet-500 dark:fill-violet-950/60 dark:stroke-violet-400';
    }
    if (id === 'end') {
      return 'fill-emerald-50 stroke-emerald-500 dark:fill-emerald-950/60 dark:stroke-emerald-400';
    }
    return 'fill-sky-50 stroke-sky-600 dark:fill-sky-950/70 dark:stroke-sky-400';
  };

  const textFill = (id: FlowchartNodeId) => {
    if (!isNodeActive(id)) return 'fill-slate-700 dark:fill-slate-300';
    if (id === 'break_exit') return 'fill-amber-800 dark:fill-amber-200 font-semibold';
    if (id === 'continue_jump') return 'fill-violet-800 dark:fill-violet-200 font-semibold';
    if (id === 'end') return 'fill-emerald-800 dark:fill-emerald-200 font-semibold';
    return 'fill-sky-800 dark:fill-sky-200 font-semibold';
  };

  return (
    <div className="w-full">
      <svg
        viewBox="0 0 340 270"
        className={`mx-auto w-full ${compact ? 'max-w-[300px]' : 'max-w-[330px]'} select-none`}
        role="img"
        aria-label="while döngüsü akış diyagramı"
      >
        <defs>
          <marker
            id="arrow-slate"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" className="fill-slate-400 dark:fill-slate-500" />
          </marker>
          <marker
            id="arrow-sky"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" className="fill-sky-600 dark:fill-sky-400" />
          </marker>
          <marker
            id="arrow-emerald"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" className="fill-emerald-600 dark:fill-emerald-400" />
          </marker>
        </defs>

        {/* Connector: Start -> Condition */}
        <line
          x1="140"
          y1="40"
          x2="140"
          y2="62"
          strokeWidth="1.5"
          className="stroke-slate-400 dark:stroke-slate-600"
          markerEnd="url(#arrow-slate)"
        />

        {/* Connector: Condition (True) -> Body */}
        <line
          x1="140"
          y1="118"
          x2="140"
          y2="142"
          strokeWidth={activeNode === 'condition' && conditionResult === true ? 2.2 : 1.5}
          className={
            activeNode === 'condition' && conditionResult === true
              ? 'stroke-sky-600 dark:stroke-sky-400'
              : 'stroke-slate-400 dark:stroke-slate-600'
          }
          markerEnd={
            activeNode === 'condition' && conditionResult === true
              ? 'url(#arrow-sky)'
              : 'url(#arrow-slate)'
          }
        />
        <text
          x="148"
          y="134"
          className="fill-sky-700 font-mono text-[10px] font-medium dark:fill-sky-300"
        >
          True
        </text>

        {/* Connector: Body -> Update */}
        <line
          x1="140"
          y1="180"
          x2="140"
          y2="202"
          strokeWidth="1.5"
          className="stroke-slate-400 dark:stroke-slate-600"
          markerEnd="url(#arrow-slate)"
        />

        {/* Loop-back path: Update -> Condition */}
        <path
          d="M 72 221 L 28 221 L 28 90 L 72 90"
          fill="none"
          strokeWidth={activeNode === 'update' || activeNode === 'continue_jump' ? 2.2 : 1.5}
          className={
            activeNode === 'update'
              ? 'stroke-sky-600 dark:stroke-sky-400'
              : activeNode === 'continue_jump'
              ? 'stroke-violet-500 dark:stroke-violet-400'
              : 'stroke-slate-400 dark:stroke-slate-600'
          }
          markerEnd={activeNode === 'update' ? 'url(#arrow-sky)' : 'url(#arrow-slate)'}
        />
        <text
          x="14"
          y="160"
          transform="rotate(-90 14 160)"
          textAnchor="middle"
          className="fill-slate-500 font-mono text-[9.5px] dark:fill-slate-400"
        >
          tekrar kontrol
        </text>

        {/* Continue dashed path from Body left to loop back */}
        <path
          d="M 72 161 L 28 161"
          fill="none"
          strokeDasharray="3 3"
          strokeWidth={activeNode === 'continue_jump' ? 2.2 : 1.2}
          className={
            activeNode === 'continue_jump'
              ? 'stroke-violet-500 dark:stroke-violet-400'
              : 'stroke-slate-300 dark:stroke-slate-700'
          }
        />
        <text
          x="50"
          y="156"
          textAnchor="middle"
          className={`font-mono text-[8.5px] ${
            activeNode === 'continue_jump'
              ? 'fill-violet-600 font-semibold dark:fill-violet-300'
              : 'fill-slate-400 dark:fill-slate-500'
          }`}
        >
          continue
        </text>

        {/* Connector: Condition (False) -> End */}
        <path
          d="M 206 90 L 280 90 L 280 202"
          fill="none"
          strokeWidth={activeNode === 'condition' && conditionResult === false ? 2.2 : 1.5}
          className={
            activeNode === 'condition' && conditionResult === false
              ? 'stroke-emerald-600 dark:stroke-emerald-400'
              : 'stroke-slate-400 dark:stroke-slate-600'
          }
          markerEnd={
            activeNode === 'condition' && conditionResult === false
              ? 'url(#arrow-emerald)'
              : 'url(#arrow-slate)'
          }
        />
        <text
          x="244"
          y="83"
          textAnchor="middle"
          className="fill-emerald-700 font-mono text-[10px] font-medium dark:fill-emerald-300"
        >
          False
        </text>

        {/* Break path: Body right -> End */}
        <path
          d="M 208 161 L 260 161 L 260 202"
          fill="none"
          strokeDasharray="3 3"
          strokeWidth={activeNode === 'break_exit' ? 2.2 : 1.2}
          className={
            activeNode === 'break_exit'
              ? 'stroke-amber-500 dark:stroke-amber-400'
              : 'stroke-slate-300 dark:stroke-slate-700'
          }
          markerEnd="url(#arrow-slate)"
        />
        <text
          x="234"
          y="155"
          textAnchor="middle"
          className={`font-mono text-[8.5px] ${
            activeNode === 'break_exit'
              ? 'fill-amber-600 font-semibold dark:fill-amber-300'
              : 'fill-slate-400 dark:fill-slate-500'
          }`}
        >
          break
        </text>

        {/* Node: Start */}
        <rect
          x="84"
          y="10"
          width="112"
          height="30"
          rx="15"
          strokeWidth={isNodeActive('start') ? 2 : 1.2}
          className={`transition-colors duration-150 ${nodeFill('start')}`}
        />
        <text x="140" y="29" textAnchor="middle" className={`text-[11px] ${textFill('start')}`}>
          1. Başlangıç
        </text>

        {/* Node: Condition Diamond */}
        <polygon
          points="140,64 206,90 140,116 74,90"
          strokeWidth={isNodeActive('condition') ? 2 : 1.2}
          className={`transition-colors duration-150 ${nodeFill('condition')}`}
        />
        <text x="140" y="94" textAnchor="middle" className={`text-[11px] ${textFill('condition')}`}>
          2. Koşul?
        </text>

        {/* Node: Body */}
        <rect
          x="72"
          y="142"
          width="136"
          height="38"
          rx="7"
          strokeWidth={isNodeActive('body') ? 2 : 1.2}
          className={`transition-colors duration-150 ${nodeFill('body')}`}
        />
        <text x="140" y="165" textAnchor="middle" className={`text-[11px] ${textFill('body')}`}>
          3. Döngü Gövdesi
        </text>

        {/* Node: Update */}
        <rect
          x="72"
          y="202"
          width="136"
          height="38"
          rx="7"
          strokeWidth={isNodeActive('update') ? 2 : 1.2}
          className={`transition-colors duration-150 ${nodeFill('update')}`}
        />
        <text x="140" y="225" textAnchor="middle" className={`text-[11px] ${textFill('update')}`}>
          4. Durum Güncelle
        </text>

        {/* Node: End */}
        <rect
          x="228"
          y="202"
          width="102"
          height="38"
          rx="19"
          strokeWidth={isNodeActive('end') || isNodeActive('break_exit') ? 2 : 1.2}
          className={`transition-colors duration-150 ${nodeFill(
            isNodeActive('break_exit') ? 'break_exit' : 'end'
          )}`}
        />
        <text
          x="279"
          y="225"
          textAnchor="middle"
          className={`text-[11px] ${textFill(isNodeActive('break_exit') ? 'break_exit' : 'end')}`}
        >
          Çıkış / Son
        </text>
      </svg>
    </div>
  );
};
