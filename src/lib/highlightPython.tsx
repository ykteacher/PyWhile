import React from 'react';

const KEYWORDS = new Set([
  'while', 'for', 'in', 'if', 'elif', 'else', 'break', 'continue', 'pass',
  'and', 'or', 'not', 'is', 'import', 'from', 'try', 'except', 'return', 'def',
]);

const BOOLS = new Set(['True', 'False', 'None']);

const BUILTINS = new Set([
  'print', 'input', 'len', 'int', 'float', 'str', 'bool', 'range', 'list',
  'abs', 'round', 'min', 'max', 'sum', 'sorted', 'reversed', 'enumerate', 'type',
]);

export function highlightPythonLine(line: string, lineKey: number): React.ReactNode {
  if (!line) return '\u00A0';
  const nodes: React.ReactNode[] = [];
  let i = 0;
  let k = 0;

  while (i < line.length) {
    const ch = line[i];

    // Comment
    if (ch === '#') {
      nodes.push(
        <span key={`${lineKey}-${k++}`} className="py-comment">
          {line.slice(i)}
        </span>
      );
      break;
    }

    // f-string or regular string
    if (
      ((ch === 'f' || ch === 'F') && (line[i + 1] === '"' || line[i + 1] === "'")) ||
      ch === '"' ||
      ch === "'"
    ) {
      let start = i;
      if (ch === 'f' || ch === 'F') i++;
      const quote = line[i++];
      let escaped = false;
      while (i < line.length) {
        const c = line[i++];
        if (escaped) {
          escaped = false;
          continue;
        }
        if (c === '\\') {
          escaped = true;
          continue;
        }
        if (c === quote) break;
      }
      nodes.push(
        <span key={`${lineKey}-${k++}`} className="py-str">
          {line.slice(start, i)}
        </span>
      );
      continue;
    }

    // Number
    if (/[0-9]/.test(ch)) {
      let start = i;
      while (i < line.length && /[0-9._]/.test(line[i])) i++;
      nodes.push(
        <span key={`${lineKey}-${k++}`} className="py-num">
          {line.slice(start, i)}
        </span>
      );
      continue;
    }

    // Identifier / Keyword / Builtin
    if (/[\p{L}_]/u.test(ch)) {
      let start = i;
      while (i < line.length && /[\p{L}0-9_]/u.test(line[i])) i++;
      const word = line.slice(start, i);
      if (KEYWORDS.has(word)) {
        nodes.push(
          <span key={`${lineKey}-${k++}`} className="py-kw">
            {word}
          </span>
        );
      } else if (BOOLS.has(word)) {
        nodes.push(
          <span key={`${lineKey}-${k++}`} className="py-bool">
            {word}
          </span>
        );
      } else if (BUILTINS.has(word)) {
        nodes.push(
          <span key={`${lineKey}-${k++}`} className="py-builtin">
            {word}
          </span>
        );
      } else {
        nodes.push(<React.Fragment key={`${lineKey}-${k++}`}>{word}</React.Fragment>);
      }
      continue;
    }

    // Operators
    if ('=+-*/%<>!'.includes(ch)) {
      let start = i;
      while (i < line.length && '=+-*/%<>!'.includes(line[i])) i++;
      nodes.push(
        <span key={`${lineKey}-${k++}`} className="py-op">
          {line.slice(start, i)}
        </span>
      );
      continue;
    }

    nodes.push(<React.Fragment key={`${lineKey}-${k++}`}>{ch}</React.Fragment>);
    i++;
  }

  return nodes;
}
