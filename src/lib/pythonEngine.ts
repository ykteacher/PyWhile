/**
 * Safe, zero-eval Python subset interpreter focused on loops, control flow,
 * interactive input queues, and step-by-step execution tracing.
 */

export type TraceEventKind =
  | 'assign'
  | 'check'
  | 'output'
  | 'input'
  | 'break'
  | 'continue'
  | 'else'
  | 'pass'
  | 'done'
  | 'error'
  | 'loop_limit'
  | 'expr';

export type FlowchartNodeId =
  | 'start'
  | 'condition'
  | 'body'
  | 'update'
  | 'break_exit'
  | 'continue_jump'
  | 'end';

export interface TraceStep {
  index: number;
  line: number; // 1-indexed
  code: string;
  event: TraceEventKind;
  node: FlowchartNodeId;
  conditionResult?: boolean;
  message: string;
  iteration: number;
  vars: Record<string, string>;
  outputSoFar: string;
}

export interface RunResult {
  output: string;
  error: string | null;
  errorLine: number | null;
  stoppedByLimit: boolean;
  totalIterations: number;
  steps: TraceStep[];
  finalVars: Record<string, string>;
}

interface ParsedLine {
  lineNum: number; // 1-indexed
  indent: number;
  raw: string;
  text: string; // trimmed, comments stripped
}

type PyValue = unknown;

class BreakSignal {
  readonly __pySignal = 'break';
}
class ContinueSignal {
  readonly __pySignal = 'continue';
}
class PyError extends Error {
  line: number;
  kind: string;
  constructor(kind: string, message: string, line: number) {
    super(`${kind}: ${message}`);
    this.kind = kind;
    this.line = line;
  }
}

class LimitError extends Error {
  line: number;
  constructor(message: string, line: number) {
    super(message);
    this.line = line;
  }
}

// ---------------------------------------------------------------------------
// Utility helpers
// ---------------------------------------------------------------------------

function stripInlineComment(line: string): string {
  let inSingle = false;
  let inDouble = false;
  let escape = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (ch === '\\' && (inSingle || inDouble)) {
      escape = true;
      continue;
    }
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (ch === '#' && !inSingle && !inDouble) {
      return line.slice(0, i);
    }
  }
  return line;
}

function isTruthy(val: PyValue): boolean {
  if (val === null || val === undefined || val === false) return false;
  if (val === true) return true;
  if (typeof val === 'number') return val !== 0 && !Number.isNaN(val);
  if (typeof val === 'string') return val.length > 0;
  if (Array.isArray(val)) return val.length > 0;
  if (typeof val === 'object') return Object.keys(val as object).length > 0;
  return Boolean(val);
}

function pyEquals(a: PyValue, b: PyValue): boolean {
  if (typeof a === 'boolean' && typeof b === 'number') return (a ? 1 : 0) === b;
  if (typeof a === 'number' && typeof b === 'boolean') return a === (b ? 1 : 0);
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((v, i) => pyEquals(v, b[i]));
  }
  return a === b;
}

export function formatPyValue(val: PyValue, repr = false): string {
  if (val === null || val === undefined) return 'None';
  if (typeof val === 'boolean') return val ? 'True' : 'False';
  if (typeof val === 'number') {
    if (Number.isInteger(val)) return String(val);
    return Number(val.toFixed(10)).toString();
  }
  if (typeof val === 'string') {
    return repr ? `'${val}'` : val;
  }
  if (Array.isArray(val)) {
    return `[${val.map((v) => formatPyValue(v, true)).join(', ')}]`;
  }
  if (typeof val === 'object') {
    const entries = Object.entries(val as Record<string, PyValue>).map(
      ([k, v]) => `${formatPyValue(k, true)}: ${formatPyValue(v, true)}`
    );
    return `{${entries.join(', ')}}`;
  }
  return String(val);
}

function snapshotVars(env: Map<string, PyValue>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of env.entries()) {
    if (k.startsWith('__') || typeof v === 'function') continue;
    if (v && typeof v === 'object' && (v as Record<string, unknown>).__isModule) continue;
    out[k] = formatPyValue(v, true);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Tokenizer for expressions
// ---------------------------------------------------------------------------

type TokType =
  | 'num'
  | 'str'
  | 'fstr'
  | 'ident'
  | 'op'
  | 'punc'
  | 'eof';

interface Tok {
  type: TokType;
  value: string;
}

const MULTI_OPS = new Set(['==', '!=', '<=', '>=', '//', '**', '+=', '-=', '*=', '/=', '%=']);
const SINGLE_OPS = new Set(['+', '-', '*', '/', '%', '<', '>', '=']);
const PUNCS = new Set(['(', ')', '[', ']', '{', '}', ',', ':', '.']);

function unescapeStr(s: string): string {
  return s.replace(/\\(n|t|r|\\|'|"|0)/g, (_, ch: string) => {
    switch (ch) {
      case 'n': return '\n';
      case 't': return '\t';
      case 'r': return '\r';
      case '0': return '\0';
      default: return ch;
    }
  });
}

function tokenizeExpr(input: string, line: number): Tok[] {
  const tokens: Tok[] = [];
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    // f-string
    if ((ch === 'f' || ch === 'F') && (input[i + 1] === '"' || input[i + 1] === "'")) {
      const quote = input[i + 1];
      i += 2;
      let val = '';
      let escaped = false;
      while (i < input.length) {
        const c = input[i];
        if (escaped) {
          val += '\\' + c;
          escaped = false;
          i++;
          continue;
        }
        if (c === '\\') {
          escaped = true;
          i++;
          continue;
        }
        if (c === quote) {
          i++;
          break;
        }
        val += c;
        i++;
      }
      tokens.push({ type: 'fstr', value: val });
      continue;
    }
    // string literal
    if (ch === '"' || ch === "'") {
      const quote = ch;
      i++;
      let val = '';
      let escaped = false;
      let closed = false;
      while (i < input.length) {
        const c = input[i];
        if (escaped) {
          val += '\\' + c;
          escaped = false;
          i++;
          continue;
        }
        if (c === '\\') {
          escaped = true;
          i++;
          continue;
        }
        if (c === quote) {
          i++;
          closed = true;
          break;
        }
        val += c;
        i++;
      }
      if (!closed) {
        throw new PyError('SyntaxError', 'Kapatılmamış metin (string) tırnağı.', line);
      }
      tokens.push({ type: 'str', value: unescapeStr(val) });
      continue;
    }
    // number literal
    if (/[0-9]/.test(ch)) {
      let num = '';
      let hasDot = false;
      while (i < input.length && (/[0-9_]/.test(input[i]) || (!hasDot && input[i] === '.' && /[0-9]/.test(input[i + 1] || '')))) {
        if (input[i] === '.') hasDot = true;
        if (input[i] !== '_') num += input[i];
        i++;
      }
      tokens.push({ type: 'num', value: num });
      continue;
    }
    // identifier (supports Unicode letters like Turkish ş, ğ, ı, ö, ü, ç)
    if (/[\p{L}_]/u.test(ch)) {
      let id = '';
      while (i < input.length && /[\p{L}0-9_]/u.test(input[i])) {
        id += input[i];
        i++;
      }
      tokens.push({ type: 'ident', value: id });
      continue;
    }
    // two-char operator
    const two = input.slice(i, i + 2);
    if (MULTI_OPS.has(two)) {
      tokens.push({ type: 'op', value: two });
      i += 2;
      continue;
    }
    if (SINGLE_OPS.has(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (PUNCS.has(ch)) {
      tokens.push({ type: 'punc', value: ch });
      i++;
      continue;
    }
    throw new PyError('SyntaxError', `Beklenmeyen karakter: '${ch}'`, line);
  }
  tokens.push({ type: 'eof', value: '' });
  return tokens;
}

// Split top-level by separator character (respecting quotes, parens, brackets, braces)
function splitTopLevel(src: string, sep: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let escape = false;
  let start = 0;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (ch === '\\' && (inSingle || inDouble)) {
      escape = true;
      continue;
    }
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (!inSingle && !inDouble) {
      if (ch === '(' || ch === '[' || ch === '{') depth++;
      else if (ch === ')' || ch === ']' || ch === '}') depth--;
      else if (depth === 0 && src.slice(i, i + sep.length) === sep) {
        parts.push(src.slice(start, i).trim());
        start = i + sep.length;
        i += sep.length - 1;
      }
    }
  }
  parts.push(src.slice(start).trim());
  return parts;
}

function findTopLevelAssign(src: string): { idx: number; op: string } | null {
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let escape = false;
  const augOps = ['//=', '**=', '+=', '-=', '*=', '/=', '%='];
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (ch === '\\' && (inSingle || inDouble)) {
      escape = true;
      continue;
    }
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (!inSingle && !inDouble) {
      if (ch === '(' || ch === '[' || ch === '{') depth++;
      else if (ch === ')' || ch === ']' || ch === '}') depth--;
      else if (depth === 0) {
        for (const aop of augOps) {
          if (src.slice(i, i + aop.length) === aop) return { idx: i, op: aop };
        }
        if (ch === '=' && src[i + 1] !== '=' && src[i - 1] !== '!' && src[i - 1] !== '<' && src[i - 1] !== '>' && src[i - 1] !== '=') {
          return { idx: i, op: '=' };
        }
      }
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Main Runner
// ---------------------------------------------------------------------------

export interface RunOptions {
  inputs?: string[];
  maxSteps?: number;
  maxIterations?: number;
}

export function runPythonCode(source: string, options: RunOptions = {}): RunResult {
  const maxSteps = options.maxSteps ?? 1200;
  const maxIterations = options.maxIterations ?? 500;
  const inputQueue = [...(options.inputs ?? [])];
  let inputCursor = 0;
  let output = '';
  let stepCount = 0;
  let totalIterations = 0;
  const steps: TraceStep[] = [];
  const env = new Map<string, PyValue>();

  // Seed deterministic-feeling pseudo random for predictable demo if needed
  const randomModule = {
    __isModule: true,
    randint: (a: number, b: number) => {
      const lo = Math.ceil(Number(a));
      const hi = Math.floor(Number(b));
      return Math.floor(Math.random() * (hi - lo + 1)) + lo;
    },
    choice: (seq: unknown[]) => {
      if (!Array.isArray(seq) || seq.length === 0) {
        throw new PyError('IndexError', 'Boş listeden rastgele seçim yapılamaz.', 0);
      }
      return seq[Math.floor(Math.random() * seq.length)];
    },
  };

  function record(
    line: number,
    code: string,
    event: TraceEventKind,
    node: FlowchartNodeId,
    message: string,
    iteration: number,
    conditionResult?: boolean
  ) {
    stepCount++;
    if (stepCount > maxSteps) {
      throw new LimitError(
        `Kod ${maxSteps} adımı aştığı için güvenlik amacıyla durduruldu. Sonsuz döngü (güncelleme adımı eksikliği veya hep True kalan koşul) olabilir.`,
        line
      );
    }
    if (steps.length < 600) {
      steps.push({
        index: steps.length,
        line,
        code: code.trim(),
        event,
        node,
        conditionResult,
        message,
        iteration,
        vars: snapshotVars(env),
        outputSoFar: output,
      });
    }
  }

  function appendOutput(text: string) {
    output += text;
  }

  // Evaluate f-string
  function evalFString(template: string, line: number): string {
    let result = '';
    let i = 0;
    while (i < template.length) {
      const ch = template[i];
      if (ch === '{') {
        if (template[i + 1] === '{') {
          result += '{';
          i += 2;
          continue;
        }
        let depth = 1;
        let j = i + 1;
        while (j < template.length && depth > 0) {
          if (template[j] === '{') depth++;
          else if (template[j] === '}') depth--;
          j++;
        }
        if (depth !== 0) {
          throw new PyError('SyntaxError', "f-string içinde eşleşmeyen '{' karakteri.", line);
        }
        const inner = template.slice(i + 1, j - 1);
        // Optional format spec like :.2f or :02d
        let exprPart = inner;
        let spec = '';
        let colonDepth = 0;
        let inS = false;
        let inD = false;
        for (let k = 0; k < inner.length; k++) {
          const c = inner[k];
          if (c === "'" && !inD) inS = !inS;
          else if (c === '"' && !inS) inD = !inD;
          else if (!inS && !inD) {
            if (c === '(' || c === '[' || c === '{') colonDepth++;
            else if (c === ')' || c === ']' || c === '}') colonDepth--;
            else if (c === ':' && colonDepth === 0) {
              exprPart = inner.slice(0, k);
              spec = inner.slice(k + 1).trim();
              break;
            }
          }
        }
        const val = evalExpr(exprPart, line);
        if (spec) {
          const floatMatch = spec.match(/^\.(\d+)f$/);
          const padMatch = spec.match(/^0(\d+)d$/);
          if (floatMatch && typeof val === 'number') {
            result += val.toFixed(Number(floatMatch[1]));
          } else if (padMatch && typeof val === 'number') {
            result += Math.trunc(val).toString().padStart(Number(padMatch[1]), '0');
          } else {
            result += formatPyValue(val);
          }
        } else {
          result += formatPyValue(val);
        }
        i = j;
        continue;
      }
      if (ch === '}' && template[i + 1] === '}') {
        result += '}';
        i += 2;
        continue;
      }
      if (ch === '\\' && i + 1 < template.length) {
        result += unescapeStr('\\' + template[i + 1]);
        i += 2;
        continue;
      }
      result += ch;
      i++;
    }
    return result;
  }

  // Call built-in functions
  function callBuiltin(name: string, args: PyValue[], kwargs: Record<string, PyValue>, line: number): PyValue {
    switch (name) {
      case 'print': {
        const sep = kwargs.sep !== undefined ? formatPyValue(kwargs.sep) : ' ';
        const end = kwargs.end !== undefined ? formatPyValue(kwargs.end) : '\n';
        const lineStr = args.map((a) => formatPyValue(a)).join(sep) + end;
        appendOutput(lineStr);
        return null;
      }
      case 'input': {
        const prompt = args.length > 0 ? formatPyValue(args[0]) : '';
        if (inputCursor >= inputQueue.length) {
          throw new PyError(
            'EOFError',
            `input() çağrısı için girdi kalmadı. Sağdaki "Girdi Kuyruğu" alanına değer ekleyin.`,
            line
          );
        }
        const val = inputQueue[inputCursor++];
        appendOutput(`${prompt}${val}\n`);
        return val;
      }
      case 'len': {
        const v = args[0];
        if (typeof v === 'string' || Array.isArray(v)) return v.length;
        if (v && typeof v === 'object') return Object.keys(v as object).length;
        throw new PyError('TypeError', `len() bu veri tipinde kullanılamaz.`, line);
      }
      case 'int': {
        const v = args[0];
        if (typeof v === 'boolean') return v ? 1 : 0;
        if (typeof v === 'number') return Math.trunc(v);
        if (typeof v === 'string') {
          const trimmed = v.trim();
          if (!/^[+-]?\d+$/.test(trimmed)) {
            throw new PyError('ValueError', `'${v}' sayısı tam sayıya (int) dönüştürülemedi.`, line);
          }
          return parseInt(trimmed, 10);
        }
        throw new PyError('ValueError', `int() dönüştürme hatası.`, line);
      }
      case 'float': {
        const v = args[0];
        if (typeof v === 'boolean') return v ? 1.0 : 0.0;
        if (typeof v === 'number') return v;
        if (typeof v === 'string') {
          const n = Number(v.trim());
          if (Number.isNaN(n) || v.trim() === '') {
            throw new PyError('ValueError', `'${v}' ondalıklı sayıya (float) dönüştürülemedi.`, line);
          }
          return n;
        }
        throw new PyError('ValueError', `float() dönüştürme hatası.`, line);
      }
      case 'str':
        return args.length === 0 ? '' : formatPyValue(args[0]);
      case 'bool':
        return isTruthy(args[0]);
      case 'abs':
        return Math.abs(Number(args[0]));
      case 'round': {
        const n = Number(args[0]);
        const d = args[1] !== undefined ? Number(args[1]) : 0;
        const f = Math.pow(10, d);
        return Math.round(n * f) / f;
      }
      case 'min': {
        const arr = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
        return Math.min(...(arr as number[]));
      }
      case 'max': {
        const arr = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
        return Math.max(...(arr as number[]));
      }
      case 'sum': {
        const arr = Array.isArray(args[0]) ? args[0] : [];
        const start = args[1] !== undefined ? Number(args[1]) : 0;
        return arr.reduce((acc: number, x: unknown) => acc + Number(x), start);
      }
      case 'range': {
        let start = 0;
        let stop = 0;
        let step = 1;
        if (args.length === 1) stop = Number(args[0]);
        else if (args.length === 2) {
          start = Number(args[0]);
          stop = Number(args[1]);
        } else if (args.length >= 3) {
          start = Number(args[0]);
          stop = Number(args[1]);
          step = Number(args[2]);
        }
        if (step === 0) throw new PyError('ValueError', 'range() adım değeri 0 olamaz.', line);
        const res: number[] = [];
        if (step > 0) {
          for (let i = start; i < stop; i += step) res.push(i);
        } else {
          for (let i = start; i > stop; i += step) res.push(i);
        }
        return res;
      }
      case 'list': {
        if (args.length === 0) return [];
        const v = args[0];
        if (Array.isArray(v)) return [...v];
        if (typeof v === 'string') return Array.from(v);
        return [];
      }
      case 'sorted': {
        const arr = Array.isArray(args[0]) ? [...args[0]] : Array.from(String(args[0]));
        const rev = isTruthy(kwargs.reverse);
        arr.sort((a, b) => {
          if (typeof a === 'number' && typeof b === 'number') return a - b;
          return String(a).localeCompare(String(b));
        });
        return rev ? arr.reverse() : arr;
      }
      case 'reversed': {
        const arr = Array.isArray(args[0]) ? [...args[0]] : Array.from(String(args[0]));
        return arr.reverse();
      }
      case 'enumerate': {
        const arr = Array.isArray(args[0]) ? args[0] : Array.from(String(args[0]));
        const start = args[1] !== undefined ? Number(args[1]) : 0;
        return arr.map((item, idx) => [start + idx, item]);
      }
      case 'type': {
        const v = args[0];
        if (v === null) return "<class 'NoneType'>";
        if (typeof v === 'boolean') return "<class 'bool'>";
        if (typeof v === 'number') return Number.isInteger(v) ? "<class 'int'>" : "<class 'float'>";
        if (typeof v === 'string') return "<class 'str'>";
        if (Array.isArray(v)) return "<class 'list'>";
        return "<class 'dict'>";
      }
      default:
        throw new PyError('NameError', `'${name}' fonksiyonu tanımlı değil.`, line);
    }
  }

  function callMethod(obj: PyValue, method: string, args: PyValue[], line: number): PyValue {
    if (obj && typeof obj === 'object' && (obj as Record<string, unknown>).__isModule) {
      const fn = (obj as Record<string, (...a: unknown[]) => unknown>)[method];
      if (typeof fn === 'function') return fn(...args);
      throw new PyError('AttributeError', `Modülde '${method}' bulunamadı.`, line);
    }
    if (typeof obj === 'string') {
      switch (method) {
        case 'lower': return obj.toLowerCase();
        case 'upper': return obj.toUpperCase();
        case 'strip': return obj.trim();
        case 'lstrip': return obj.trimStart();
        case 'rstrip': return obj.trimEnd();
        case 'title': return obj.replace(/\S+/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());
        case 'split': {
          if (args.length === 0) return obj.trim() ? obj.trim().split(/\s+/) : [];
          return obj.split(String(args[0]));
        }
        case 'join': {
          const arr = Array.isArray(args[0]) ? args[0] : [];
          return arr.map((x) => formatPyValue(x)).join(obj);
        }
        case 'replace': return obj.split(String(args[0])).join(String(args[1] ?? ''));
        case 'startswith': return obj.startsWith(String(args[0]));
        case 'endswith': return obj.endsWith(String(args[0]));
        case 'isdigit': return /^\d+$/.test(obj) && obj.length > 0;
        case 'isalpha': return /^[\p{L}]+$/u.test(obj) && obj.length > 0;
        case 'find': return obj.indexOf(String(args[0]));
        case 'count': {
          const sub = String(args[0]);
          if (!sub) return obj.length + 1;
          return obj.split(sub).length - 1;
        }
        default:
          throw new PyError('AttributeError', `str nesnesinde '${method}' metodu yok.`, line);
      }
    }
    if (Array.isArray(obj)) {
      switch (method) {
        case 'append': obj.push(args[0]); return null;
        case 'pop': {
          if (obj.length === 0) throw new PyError('IndexError', 'Boş listeden pop() yapılamaz.', line);
          if (args.length === 0) return obj.pop();
          const idx = Number(args[0]);
          const norm = idx < 0 ? obj.length + idx : idx;
          return obj.splice(norm, 1)[0];
        }
        case 'insert': {
          obj.splice(Number(args[0]), 0, args[1]);
          return null;
        }
        case 'remove': {
          const idx = obj.findIndex((x) => pyEquals(x, args[0]));
          if (idx === -1) throw new PyError('ValueError', 'Listede eleman bulunamadı.', line);
          obj.splice(idx, 1);
          return null;
        }
        case 'clear': obj.length = 0; return null;
        case 'reverse': obj.reverse(); return null;
        case 'sort': {
          obj.sort((a, b) => (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b))));
          return null;
        }
        case 'count': return obj.filter((x) => pyEquals(x, args[0])).length;
        case 'index': {
          const idx = obj.findIndex((x) => pyEquals(x, args[0]));
          if (idx === -1) throw new PyError('ValueError', 'Listede eleman bulunamadı.', line);
          return idx;
        }
        default:
          throw new PyError('AttributeError', `list nesnesinde '${method}' metodu yok.`, line);
      }
    }
    if (obj && typeof obj === 'object') {
      const rec = obj as Record<string, PyValue>;
      switch (method) {
        case 'get': {
          const k = String(args[0]);
          return Object.prototype.hasOwnProperty.call(rec, k) ? rec[k] : (args[1] ?? null);
        }
        case 'keys': return Object.keys(rec);
        case 'values': return Object.values(rec);
        case 'items': return Object.entries(rec).map(([k, v]) => [k, v]);
        default:
          throw new PyError('AttributeError', `dict nesnesinde '${method}' metodu yok.`, line);
      }
    }
    throw new PyError('AttributeError', `'${method}' metodu çağrılamadı.`, line);
  }

  // Recursive descent expression evaluator
  function evalExpr(exprStr: string, line: number): PyValue {
    const tokens = tokenizeExpr(exprStr, line);
    let pos = 0;
    const peek = () => tokens[pos];
    const next = () => tokens[pos++];

    function parseTernary(): PyValue {
      const val = parseOr();
      if (peek().type === 'ident' && peek().value === 'if') {
        next();
        const cond = parseOr();
        if (!(peek().type === 'ident' && peek().value === 'else')) {
          throw new PyError('SyntaxError', "Koşul ifadesinde 'else' bekleniyor.", line);
        }
        next();
        const elseVal = parseTernary();
        return isTruthy(cond) ? val : elseVal;
      }
      return val;
    }

    function parseOr(): PyValue {
      let left = parseAnd();
      while (peek().type === 'ident' && peek().value === 'or') {
        next();
        const right = parseAnd();
        left = isTruthy(left) ? left : right;
      }
      return left;
    }

    function parseAnd(): PyValue {
      let left = parseNot();
      while (peek().type === 'ident' && peek().value === 'and') {
        next();
        const right = parseNot();
        left = isTruthy(left) ? right : left;
      }
      return left;
    }

    function parseNot(): PyValue {
      if (peek().type === 'ident' && peek().value === 'not') {
        next();
        return !isTruthy(parseNot());
      }
      return parseComparison();
    }

    function isCompOp(): string | null {
      const t = peek();
      if (t.type === 'op' && ['==', '!=', '<', '>', '<=', '>='].includes(t.value)) return t.value;
      if (t.type === 'ident' && t.value === 'in') return 'in';
      if (t.type === 'ident' && t.value === 'not' && tokens[pos + 1]?.type === 'ident' && tokens[pos + 1]?.value === 'in') {
        return 'not in';
      }
      if (t.type === 'ident' && t.value === 'is') {
        if (tokens[pos + 1]?.type === 'ident' && tokens[pos + 1]?.value === 'not') return 'is not';
        return 'is';
      }
      return null;
    }

    function applyComp(op: string, a: PyValue, b: PyValue): boolean {
      switch (op) {
        case '==': return pyEquals(a, b);
        case '!=': return !pyEquals(a, b);
        case '<': return (a as number | string) < (b as number | string);
        case '>': return (a as number | string) > (b as number | string);
        case '<=': return (a as number | string) <= (b as number | string);
        case '>=': return (a as number | string) >= (b as number | string);
        case 'is': return a === b;
        case 'is not': return a !== b;
        case 'in': {
          if (typeof b === 'string') return b.includes(String(a));
          if (Array.isArray(b)) return b.some((x) => pyEquals(x, a));
          if (b && typeof b === 'object') return Object.prototype.hasOwnProperty.call(b, String(a));
          return false;
        }
        case 'not in':
          return !applyComp('in', a, b);
        default:
          return false;
      }
    }

    function parseComparison(): PyValue {
      let left = parseAddSub();
      let op = isCompOp();
      if (!op) return left;
      let result = true;
      while (op) {
        if (op === 'not in' || op === 'is not') {
          next();
          next();
        } else {
          next();
        }
        const right = parseAddSub();
        if (!applyComp(op, left, right)) {
          result = false;
        }
        left = right;
        op = isCompOp();
      }
      return result;
    }

    function parseAddSub(): PyValue {
      let left = parseMulDiv();
      while (peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = next().value;
        const right = parseMulDiv();
        if (op === '+') {
          if (typeof left === 'string' && typeof right === 'string') left = left + right;
          else if (Array.isArray(left) && Array.isArray(right)) left = [...left, ...right];
          else if (typeof left === 'number' && typeof right === 'number') left = left + right;
          else if (typeof left === 'boolean' && typeof right === 'number') left = (left ? 1 : 0) + right;
          else if (typeof left === 'number' && typeof right === 'boolean') left = left + (right ? 1 : 0);
          else throw new PyError('TypeError', `Farklı tipler '+' ile toplanamaz (${formatPyValue(left, true)} + ${formatPyValue(right, true)}).`, line);
        } else {
          left = Number(left) - Number(right);
        }
      }
      return left;
    }

    function parseMulDiv(): PyValue {
      let left = parseUnary();
      while (peek().type === 'op' && ['*', '/', '//', '%'].includes(peek().value)) {
        const op = next().value;
        const right = parseUnary();
        if (op === '*') {
          if (typeof left === 'string' && typeof right === 'number') {
            left = left.repeat(Math.max(0, Math.trunc(right)));
          } else if (typeof left === 'number' && typeof right === 'string') {
            left = right.repeat(Math.max(0, Math.trunc(left)));
          } else if (Array.isArray(left) && typeof right === 'number') {
            const repeated: PyValue[] = [];
            for (let k = 0; k < Math.max(0, Math.trunc(right)); k++) repeated.push(...left);
            left = repeated;
          } else {
            left = Number(left) * Number(right);
          }
        } else if (op === '/') {
          if (Number(right) === 0) throw new PyError('ZeroDivisionError', 'Bir sayı sıfıra (0) bölünemez.', line);
          left = Number(left) / Number(right);
        } else if (op === '//') {
          if (Number(right) === 0) throw new PyError('ZeroDivisionError', 'Bir sayı sıfıra (0) bölünemez.', line);
          left = Math.floor(Number(left) / Number(right));
        } else {
          const r = Number(right);
          if (r === 0) throw new PyError('ZeroDivisionError', 'Sıfıra göre mod (%) alınamaz.', line);
          left = ((Number(left) % r) + r) % r;
        }
      }
      return left;
    }

    function parseUnary(): PyValue {
      if (peek().type === 'op' && peek().value === '-') {
        next();
        return -Number(parseUnary());
      }
      if (peek().type === 'op' && peek().value === '+') {
        next();
        return +Number(parseUnary());
      }
      return parsePower();
    }

    function parsePower(): PyValue {
      const base = parsePostfix();
      if (peek().type === 'op' && peek().value === '**') {
        next();
        const exp = parseUnary();
        return Math.pow(Number(base), Number(exp));
      }
      return base;
    }

    function parseArgList(): { args: PyValue[]; kwargs: Record<string, PyValue> } {
      const args: PyValue[] = [];
      const kwargs: Record<string, PyValue> = {};
      if (peek().type === 'punc' && peek().value === ')') {
        next();
        return { args, kwargs };
      }
      while (true) {
        if (peek().type === 'ident' && tokens[pos + 1]?.type === 'op' && tokens[pos + 1]?.value === '=') {
          const kwName = next().value;
          next(); // =
          kwargs[kwName] = parseTernary();
        } else {
          args.push(parseTernary());
        }
        if (peek().type === 'punc' && peek().value === ',') {
          next();
          if (peek().type === 'punc' && peek().value === ')') {
            next();
            break;
          }
        } else if (peek().type === 'punc' && peek().value === ')') {
          next();
          break;
        } else {
          throw new PyError('SyntaxError', "Fonksiyon çağrısında ',' veya ')' bekleniyor.", line);
        }
      }
      return { args, kwargs };
    }

    function parsePostfix(): PyValue {
      let obj = parsePrimary();
      while (true) {
        if (peek().type === 'punc' && peek().value === '.') {
          next();
          const attr = next();
          if (attr.type !== 'ident') {
            throw new PyError('SyntaxError', "'.' sonrası özellik/metot adı bekleniyor.", line);
          }
          if (peek().type === 'punc' && peek().value === '(') {
            next();
            const { args } = parseArgList();
            obj = callMethod(obj, attr.value, args, line);
          } else {
            throw new PyError('AttributeError', `'${attr.value}' özelliği desteklenmiyor.`, line);
          }
        } else if (peek().type === 'punc' && peek().value === '[') {
          next();
          // Support slicing [a:b:c]
          let start: PyValue = null;
          let end: PyValue = null;
          let step: PyValue = null;
          let isSlice = false;
          if (!(peek().type === 'punc' && peek().value === ':')) {
            start = parseTernary();
          }
          if (peek().type === 'punc' && peek().value === ':') {
            isSlice = true;
            next();
            if (!(peek().type === 'punc' && (peek().value === ':' || peek().value === ']'))) {
              end = parseTernary();
            }
            if (peek().type === 'punc' && peek().value === ':') {
              next();
              if (!(peek().type === 'punc' && peek().value === ']')) {
                step = parseTernary();
              }
            }
          }
          if (!(peek().type === 'punc' && peek().value === ']')) {
            throw new PyError('SyntaxError', "']' bekleniyor.", line);
          }
          next();
          if (isSlice) {
            const seq = typeof obj === 'string' ? Array.from(obj) : Array.isArray(obj) ? obj : [];
            const len = seq.length;
            const st = step === null ? 1 : Number(step);
            if (st === 0) throw new PyError('ValueError', 'Dilim adımı 0 olamaz.', line);
            let sIdx = start === null ? (st > 0 ? 0 : len - 1) : Number(start);
            let eIdx = end === null ? (st > 0 ? len : -len - 1) : Number(end);
            if (sIdx < 0) sIdx += len;
            if (eIdx < 0 && end !== null) eIdx += len;
            const sliced: PyValue[] = [];
            if (st > 0) {
              for (let i = Math.max(0, sIdx); i < Math.min(len, eIdx); i += st) sliced.push(seq[i]);
            } else {
              for (let i = Math.min(len - 1, sIdx); i > Math.max(-1, eIdx); i += st) sliced.push(seq[i]);
            }
            obj = typeof obj === 'string' ? sliced.join('') : sliced;
          } else {
            if (typeof obj === 'string') {
              let idx = Number(start);
              if (idx < 0) idx += obj.length;
              if (idx < 0 || idx >= obj.length) throw new PyError('IndexError', 'Metin indeksi sınır dışında.', line);
              obj = obj[idx];
            } else if (Array.isArray(obj)) {
              let idx = Number(start);
              if (idx < 0) idx += obj.length;
              if (idx < 0 || idx >= obj.length) throw new PyError('IndexError', 'Liste indeksi sınır dışında.', line);
              obj = obj[idx];
            } else if (obj && typeof obj === 'object') {
              const key = String(start);
              if (!Object.prototype.hasOwnProperty.call(obj, key)) {
                throw new PyError('KeyError', `'${key}' anahtarı sözlükte yok.`, line);
              }
              obj = (obj as Record<string, PyValue>)[key];
            } else {
              throw new PyError('TypeError', 'Bu tip indekslenemez.', line);
            }
          }
        } else {
          break;
        }
      }
      return obj;
    }

    function parsePrimary(): PyValue {
      const t = peek();
      if (t.type === 'num') {
        next();
        return t.value.includes('.') ? parseFloat(t.value) : parseInt(t.value, 10);
      }
      if (t.type === 'str') {
        next();
        return t.value;
      }
      if (t.type === 'fstr') {
        next();
        return evalFString(t.value, line);
      }
      if (t.type === 'ident') {
        next();
        if (t.value === 'True') return true;
        if (t.value === 'False') return false;
        if (t.value === 'None') return null;
        if (peek().type === 'punc' && peek().value === '(') {
          next();
          const { args, kwargs } = parseArgList();
          return callBuiltin(t.value, args, kwargs, line);
        }
        if (env.has(t.value)) return env.get(t.value);
        throw new PyError('NameError', `'${t.value}' değişkeni henüz tanımlanmadı.`, line);
      }
      if (t.type === 'punc' && t.value === '(') {
        next();
        if (peek().type === 'punc' && peek().value === ')') {
          next();
          return [];
        }
        const first = parseTernary();
        if (peek().type === 'punc' && peek().value === ',') {
          const items = [first];
          while (peek().type === 'punc' && peek().value === ',') {
            next();
            if (peek().type === 'punc' && peek().value === ')') break;
            items.push(parseTernary());
          }
          if (peek().value !== ')') throw new PyError('SyntaxError', "')' bekleniyor.", line);
          next();
          return items;
        }
        if (peek().value !== ')') throw new PyError('SyntaxError', "')' bekleniyor.", line);
        next();
        return first;
      }
      if (t.type === 'punc' && t.value === '[') {
        next();
        const items: PyValue[] = [];
        if (!(peek().type === 'punc' && peek().value === ']')) {
          while (true) {
            items.push(parseTernary());
            if (peek().type === 'punc' && peek().value === ',') {
              next();
              if (peek().type === 'punc' && peek().value === ']') break;
            } else break;
          }
        }
        if (peek().value !== ']') throw new PyError('SyntaxError', "']' bekleniyor.", line);
        next();
        return items;
      }
      if (t.type === 'punc' && t.value === '{') {
        next();
        const rec: Record<string, PyValue> = {};
        if (!(peek().type === 'punc' && peek().value === '}')) {
          while (true) {
            const k = parseTernary();
            if (peek().value !== ':') throw new PyError('SyntaxError', "Sözlükte ':' bekleniyor.", line);
            next();
            const v = parseTernary();
            rec[String(k)] = v;
            if (peek().type === 'punc' && peek().value === ',') {
              next();
              if (peek().type === 'punc' && peek().value === '}') break;
            } else break;
          }
        }
        if (peek().value !== '}') throw new PyError('SyntaxError', "'}' bekleniyor.", line);
        next();
        return rec;
      }
      throw new PyError('SyntaxError', `Beklenmeyen ifade: '${t.value || 'satır sonu'}'`, line);
    }

    const val = parseTernary();
    if (peek().type !== 'eof') {
      throw new PyError('SyntaxError', `İfade sonunda beklenmeyen parça: '${peek().value}'`, line);
    }
    return val;
  }

  // Parse raw lines into indented list
  const rawLines = source.replace(/\r\n/g, '\n').split('\n');
  const parsedLines: ParsedLine[] = [];
  for (let i = 0; i < rawLines.length; i++) {
    const raw = rawLines[i];
    const expanded = raw.replace(/\t/g, '    ');
    const noComment = stripInlineComment(expanded);
    const trimmed = noComment.trim();
    if (!trimmed) continue;
    const indent = expanded.length - expanded.trimStart().length;
    parsedLines.push({
      lineNum: i + 1,
      indent,
      raw,
      text: trimmed,
    });
  }

  function collectBlock(
    sourceLines: ParsedLine[],
    startIdx: number,
    parentIndent: number
  ): { block: ParsedLine[]; nextIdx: number } {
    if (startIdx >= sourceLines.length || sourceLines[startIdx].indent <= parentIndent) {
      return { block: [], nextIdx: startIdx };
    }
    const blockIndent = sourceLines[startIdx].indent;
    const block: ParsedLine[] = [];
    let idx = startIdx;
    while (idx < sourceLines.length && sourceLines[idx].indent >= blockIndent) {
      block.push(sourceLines[idx]);
      idx++;
    }
    return { block, nextIdx: idx };
  }

  function assignTarget(target: string, value: PyValue, line: number) {
    const idxMatch = target.match(/^([\p{L}_][\p{L}0-9_]*)\[(.+)\]$/u);
    if (idxMatch) {
      const varName = idxMatch[1];
      const key = evalExpr(idxMatch[2], line);
      const container = env.get(varName);
      if (Array.isArray(container)) {
        let i = Number(key);
        if (i < 0) i += container.length;
        container[i] = value;
        return;
      }
      if (container && typeof container === 'object') {
        (container as Record<string, PyValue>)[String(key)] = value;
        return;
      }
      throw new PyError('TypeError', `'${varName}' indeks ataması desteklemiyor.`, line);
    }
    env.set(target, value);
  }

  function execBlock(
    lines: ParsedLine[],
    inLoop: boolean,
    loopIteration: number
  ): BreakSignal | ContinueSignal | null {
    let i = 0;
    while (i < lines.length) {
      const pl = lines[i];
      const { text, lineNum, indent } = pl;

      // import random
      if (text === 'import random') {
        env.set('random', randomModule);
        record(lineNum, text, 'assign', inLoop ? 'body' : 'start', 'random modülü yüklendi.', loopIteration);
        i++;
        continue;
      }

      // pass
      if (text === 'pass') {
        record(lineNum, text, 'pass', inLoop ? 'body' : 'start', 'pass: hiçbir işlem yapılmadan geçildi.', loopIteration);
        i++;
        continue;
      }

      // break
      if (text === 'break') {
        record(lineNum, text, 'break', 'break_exit', 'break: döngü anında sonlandırılıyor.', loopIteration);
        return new BreakSignal();
      }

      // continue
      if (text === 'continue') {
        record(lineNum, text, 'continue', 'continue_jump', 'continue: bu turun kalan satırları atlanıp koşula dönülüyor.', loopIteration);
        return new ContinueSignal();
      }

      // while <cond>:
      const whileMatch = text.match(/^while\s+(.+):$/);
      if (whileMatch) {
        const condExpr = whileMatch[1].trim();
        const { block: bodyBlock, nextIdx } = collectBlock(lines, i + 1, indent);
        if (bodyBlock.length === 0) {
          throw new PyError('IndentationError', 'while satırından sonra girintili bir kod bloğu bekleniyor.', lineNum);
        }
        // Check for optional else:
        let elseBlock: ParsedLine[] = [];
        let afterIdx = nextIdx;
        if (afterIdx < lines.length && lines[afterIdx].indent === indent && lines[afterIdx].text === 'else:') {
          const collectedElse = collectBlock(lines, afterIdx + 1, indent);
          elseBlock = collectedElse.block;
          afterIdx = collectedElse.nextIdx;
        }
        let localIter = 0;
        let broke = false;
        while (true) {
          const condVal = isTruthy(evalExpr(condExpr, lineNum));
          record(
            lineNum,
            text,
            'check',
            'condition',
            condVal
              ? `Koşul (${condExpr}) DOĞRU (True) → Döngü gövdesine giriliyor.`
              : `Koşul (${condExpr}) YANLIŞ (False) → Döngüden çıkılıyor.`,
            localIter,
            condVal
          );
          if (!condVal) break;

          localIter++;
          totalIterations++;
          if (localIter > maxIterations) {
            throw new LimitError(
              `Döngü ${maxIterations} tekrarı aştığı için durduruldu. Sonsuz döngü oluşmuş olabilir — sayaç/durum güncellemesini kontrol edin.`,
              lineNum
            );
          }

          const signal = execBlock(bodyBlock, true, localIter);
          if (signal instanceof BreakSignal) {
            broke = true;
            break;
          }
          // ContinueSignal simply starts next iteration
        }

        if (!broke && elseBlock.length > 0) {
          record(
            lines[nextIdx].lineNum,
            'else:',
            'else',
            'end',
            'Döngü break olmadan tamamlandığı için else bloğu çalışıyor.',
            localIter
          );
          const elseSig = execBlock(elseBlock, inLoop, loopIteration);
          if (elseSig) return elseSig;
        }

        i = afterIdx;
        continue;
      }

      // for <var> in <iterable>:
      const forMatch = text.match(/^for\s+([\p{L}_][\p{L}0-9_,\s]*)\s+in\s+(.+):$/u);
      if (forMatch) {
        const targets = forMatch[1].split(',').map((t) => t.trim()).filter(Boolean);
        const iterVal = evalExpr(forMatch[2].trim(), lineNum);
        const items = typeof iterVal === 'string' ? Array.from(iterVal) : Array.isArray(iterVal) ? iterVal : [];
        const { block: bodyBlock, nextIdx } = collectBlock(lines, i + 1, indent);
        let localIter = 0;
        for (const item of items) {
          localIter++;
          if (targets.length === 1) {
            env.set(targets[0], item);
          } else if (Array.isArray(item)) {
            targets.forEach((t, idx) => env.set(t, item[idx]));
          }
          record(lineNum, text, 'check', 'condition', `for döngüsü adımı: ${targets.join(', ')} = ${formatPyValue(item, true)}`, localIter, true);
          const sig = execBlock(bodyBlock, true, localIter);
          if (sig instanceof BreakSignal) break;
        }
        i = nextIdx;
        continue;
      }

      // if / elif / else chain
      const ifMatch = text.match(/^if\s+(.+):$/);
      if (ifMatch) {
        let idx = i;
        let executed = false;
        let first = true;
        while (idx < lines.length && lines[idx].indent === indent) {
          const cur = lines[idx];
          if (first) {
            first = false;
            const condExpr = cur.text.replace(/^if\s+/, '').replace(/:$/, '').trim();
            const { block, nextIdx } = collectBlock(lines, idx + 1, indent);
            const condVal = isTruthy(evalExpr(condExpr, cur.lineNum));
            record(
              cur.lineNum,
              cur.text,
              'check',
              inLoop ? 'body' : 'condition',
              condVal ? `if koşulu (${condExpr}) DOĞRU.` : `if koşulu (${condExpr}) YANLIŞ.`,
              loopIteration,
              condVal
            );
            if (condVal) {
              executed = true;
              const sig = execBlock(block, inLoop, loopIteration);
              if (sig) return sig;
            }
            idx = nextIdx;
            continue;
          }
          const elifMatch = cur.text.match(/^elif\s+(.+):$/);
          if (elifMatch) {
            const { block, nextIdx } = collectBlock(lines, idx + 1, indent);
            if (!executed) {
              const condVal = isTruthy(evalExpr(elifMatch[1].trim(), cur.lineNum));
              record(
                cur.lineNum,
                cur.text,
                'check',
                inLoop ? 'body' : 'condition',
                condVal ? `elif koşulu (${elifMatch[1].trim()}) DOĞRU.` : `elif koşulu (${elifMatch[1].trim()}) YANLIŞ.`,
                loopIteration,
                condVal
              );
              if (condVal) {
                executed = true;
                const sig = execBlock(block, inLoop, loopIteration);
                if (sig) return sig;
              }
            }
            idx = nextIdx;
            continue;
          }
          if (cur.text === 'else:') {
            const { block, nextIdx } = collectBlock(lines, idx + 1, indent);
            if (!executed) {
              record(cur.lineNum, 'else:', 'else', inLoop ? 'body' : 'start', 'Önceki koşullar sağlanmadı, else bloğu çalışıyor.', loopIteration);
              const sig = execBlock(block, inLoop, loopIteration);
              if (sig) return sig;
            }
            idx = nextIdx;
            break;
          }
          break;
        }
        i = idx;
        continue;
      }

      // try / except (simple)
      if (text === 'try:') {
        const { block: tryBlock, nextIdx } = collectBlock(lines, i + 1, indent);
        let afterIdx = nextIdx;
        let exceptBlock: ParsedLine[] = [];
        if (afterIdx < lines.length && lines[afterIdx].indent === indent && /^except(\s+[\w.]+)?:$/.test(lines[afterIdx].text)) {
          const collectedEx = collectBlock(lines, afterIdx + 1, indent);
          exceptBlock = collectedEx.block;
          afterIdx = collectedEx.nextIdx;
        }
        try {
          const sig = execBlock(tryBlock, inLoop, loopIteration);
          if (sig) return sig;
        } catch (err) {
          if (err instanceof LimitError) throw err;
          if (exceptBlock.length > 0) {
            record(lines[nextIdx].lineNum, lines[nextIdx].text, 'else', inLoop ? 'body' : 'start', 'Hata yakalandı, except bloğu çalışıyor.', loopIteration);
            const sig = execBlock(exceptBlock, inLoop, loopIteration);
            if (sig) return sig;
          } else {
            throw err;
          }
        }
        i = afterIdx;
        continue;
      }

      // Check for assignment or augmented assignment
      const assign = findTopLevelAssign(text);
      if (assign) {
        const lhs = text.slice(0, assign.idx).trim();
        const rhs = text.slice(assign.idx + assign.op.length).trim();

        if (assign.op === '=') {
          const targets = splitTopLevel(lhs, ',').filter(Boolean);
          const values = splitTopLevel(rhs, ',').filter(Boolean);
          const isUpdate = inLoop && targets.some((t) => env.has(t));
          if (targets.length > 1) {
            const evaled = values.length === 1
              ? (evalExpr(values[0], lineNum) as PyValue[])
              : values.map((v) => evalExpr(v, lineNum));
            if (!Array.isArray(evaled) || evaled.length !== targets.length) {
              throw new PyError('ValueError', 'Çoklu atamada sol ve sağ taraf eleman sayısı eşleşmiyor.', lineNum);
            }
            targets.forEach((t, idx) => assignTarget(t, evaled[idx], lineNum));
            const summary = targets.map((t, idx) => `${t} = ${formatPyValue(evaled[idx], true)}`).join(', ');
            const hasInput = /\binput\s*\(/.test(rhs);
            record(
              lineNum,
              text,
              hasInput ? 'input' : 'assign',
              isUpdate ? 'update' : inLoop ? 'body' : 'start',
              `Çoklu atama: ${summary}`,
              loopIteration
            );
          } else {
            const val = evalExpr(rhs, lineNum);
            assignTarget(targets[0], val, lineNum);
            const hasInput = /\binput\s*\(/.test(rhs);
            record(
              lineNum,
              text,
              hasInput ? 'input' : 'assign',
              hasInput ? 'body' : isUpdate ? 'update' : inLoop ? 'body' : 'start',
              hasInput
                ? `Girdi alındı: ${targets[0]} = ${formatPyValue(val, true)}`
                : `${targets[0]} değişkenine ${formatPyValue(val, true)} atandı.`,
              loopIteration
            );
          }
        } else {
          const curVal = evalExpr(lhs, lineNum);
          const rhsVal = evalExpr(rhs, lineNum);
          let nextVal: PyValue;
          switch (assign.op) {
            case '+=':
              if (typeof curVal === 'string' || typeof rhsVal === 'string') nextVal = String(curVal) + String(rhsVal);
              else nextVal = Number(curVal) + Number(rhsVal);
              break;
            case '-=': nextVal = Number(curVal) - Number(rhsVal); break;
            case '*=': nextVal = Number(curVal) * Number(rhsVal); break;
            case '/=':
              if (Number(rhsVal) === 0) throw new PyError('ZeroDivisionError', 'Sıfıra bölme hatası.', lineNum);
              nextVal = Number(curVal) / Number(rhsVal);
              break;
            case '//=':
              if (Number(rhsVal) === 0) throw new PyError('ZeroDivisionError', 'Sıfıra bölme hatası.', lineNum);
              nextVal = Math.floor(Number(curVal) / Number(rhsVal));
              break;
            case '%=':
              if (Number(rhsVal) === 0) throw new PyError('ZeroDivisionError', 'Sıfıra göre mod hatası.', lineNum);
              nextVal = ((Number(curVal) % Number(rhsVal)) + Number(rhsVal)) % Number(rhsVal);
              break;
            case '**=': nextVal = Math.pow(Number(curVal), Number(rhsVal)); break;
            default: nextVal = rhsVal;
          }
          assignTarget(lhs, nextVal, lineNum);
          record(
            lineNum,
            text,
            'assign',
            inLoop ? 'update' : 'start',
            `Güncelleme: ${lhs} → ${formatPyValue(nextVal, true)} (${assign.op} ${formatPyValue(rhsVal, true)})`,
            loopIteration
          );
        }
        i++;
        continue;
      }

      // Expression statement (e.g., print(...), list.append(...))
      const prevLen = output.length;
      evalExpr(text, lineNum);
      if (output.length > prevLen) {
        const added = output.slice(prevLen).trimEnd();
        record(
          lineNum,
          text,
          'output',
          inLoop ? 'body' : 'end',
          `Çıktı yazdırıldı: ${added || '(boş satır)'}`,
          loopIteration
        );
      } else {
        record(
          lineNum,
          text,
          'expr',
          inLoop ? 'body' : 'start',
          `İfade çalıştırıldı: ${text}`,
          loopIteration
        );
      }
      i++;
    }
    return null;
  }

  try {
    execBlock(parsedLines, false, 0);
    if (steps.length > 0) {
      const last = steps[steps.length - 1];
      steps.push({
        index: steps.length,
        line: last.line,
        code: '',
        event: 'done',
        node: 'end',
        message: 'Program başarıyla tamamlandı.',
        iteration: totalIterations,
        vars: snapshotVars(env),
        outputSoFar: output,
      });
    }
    return {
      output,
      error: null,
      errorLine: null,
      stoppedByLimit: false,
      totalIterations,
      steps,
      finalVars: snapshotVars(env),
    };
  } catch (err) {
    if (err instanceof LimitError) {
      steps.push({
        index: steps.length,
        line: err.line,
        code: rawLines[err.line - 1]?.trim() || '',
        event: 'loop_limit',
        node: 'condition',
        message: err.message,
        iteration: totalIterations,
        vars: snapshotVars(env),
        outputSoFar: output,
      });
      return {
        output,
        error: err.message,
        errorLine: err.line,
        stoppedByLimit: true,
        totalIterations,
        steps,
        finalVars: snapshotVars(env),
      };
    }
    const line = err instanceof PyError ? err.line : null;
    const msg = err instanceof Error ? err.message : 'Bilinmeyen bir hata oluştu.';
    steps.push({
      index: steps.length,
      line: line ?? 1,
      code: line ? rawLines[line - 1]?.trim() || '' : '',
      event: 'error',
      node: 'end',
      message: msg,
      iteration: totalIterations,
      vars: snapshotVars(env),
      outputSoFar: output,
    });
    return {
      output,
      error: msg,
      errorLine: line,
      stoppedByLimit: false,
      totalIterations,
      steps,
      finalVars: snapshotVars(env),
    };
  }
}
