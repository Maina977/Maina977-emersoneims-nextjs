/**
 * Safe expression evaluator for the scientific calculator (2026-12-05).
 *
 * A hand-written tokenizer and recursive-descent parser: no eval, no new Function, no access
 * to anything but the maths below. Grammar, lowest precedence first:
 *
 *   statement  := [name '='] expression
 *   expression := term (('+' | '-') term)*
 *   term       := unary (('*' | '/') unary | implicit-operand)*   // 2pi, 3(4+1), 2 sin(30)
 *   unary      := ('-' | '+') unary | power
 *   power      := postfix ['^' unary]                              // right-associative; -2^2 = -4
 *   postfix    := primary ('!' | '%')*                             // 5! = 120, 10% = 0.1
 *   primary    := number | name | name '(' args ')' | '(' expression ')'
 *
 * Implicit multiplication binds like an ordinary ×, left to right: 1/2pi = (1/2)·pi.
 * Results are rounded to 10 significant figures.
 */

export type AngleMode = 'deg' | 'rad';

export interface EvalOptions {
  /** Angle unit for sin/cos/tan and the result unit of asin/acos/atan. Default 'deg'. */
  mode?: AngleMode;
  /** Value of `ans` (the previous result). */
  ans?: number;
  /** Variables; an assignment `L = 40` stores into this map. */
  vars?: Map<string, number>;
}

export type EvalResult =
  | { ok: true; value: number; display: string; assigned?: string }
  | { ok: false; error: string };

export const MAX_INPUT_LENGTH = 500;
const MAX_DEPTH = 64;
export const SIG_FIGS = 10;

export const CONSTANTS: Record<string, number> = { pi: Math.PI, 'π': Math.PI, e: Math.E };

type Fn = { min: number; max: number; f: (args: number[], mode: AngleMode) => number };

const toRad = (x: number, mode: AngleMode) => (mode === 'deg' ? (x * Math.PI) / 180 : x);
const fromRad = (x: number, mode: AngleMode) => (mode === 'deg' ? (x * 180) / Math.PI : x);

/** Exact values at multiples of 90° so sin(180) is 0, not 1.2e-16. */
function trig(kind: 'sin' | 'cos' | 'tan', x: number, mode: AngleMode): number {
  if (mode === 'deg' && Number.isFinite(x) && x % 90 === 0) {
    const q = ((x / 90) % 4 + 4) % 4; // quadrant 0..3
    const sin = [0, 1, 0, -1][q];
    const cos = [1, 0, -1, 0][q];
    if (kind === 'sin') return sin;
    if (kind === 'cos') return cos;
    if (cos === 0) throw new ExprError(`tan(${x}°) is undefined`);
    return sin / cos;
  }
  const r = toRad(x, mode);
  if (kind === 'tan' && Math.abs(Math.cos(r)) < 1e-15) throw new ExprError('tan is undefined at this angle');
  return kind === 'sin' ? Math.sin(r) : kind === 'cos' ? Math.cos(r) : Math.tan(r);
}

function domain(ok: boolean, msg: string) {
  if (!ok) throw new ExprError(msg);
}

export const FUNCTIONS: Record<string, Fn> = {
  sin: { min: 1, max: 1, f: ([x], m) => trig('sin', x, m) },
  cos: { min: 1, max: 1, f: ([x], m) => trig('cos', x, m) },
  tan: { min: 1, max: 1, f: ([x], m) => trig('tan', x, m) },
  asin: { min: 1, max: 1, f: ([x], m) => { domain(x >= -1 && x <= 1, 'asin needs a value between -1 and 1'); return fromRad(Math.asin(x), m); } },
  acos: { min: 1, max: 1, f: ([x], m) => { domain(x >= -1 && x <= 1, 'acos needs a value between -1 and 1'); return fromRad(Math.acos(x), m); } },
  atan: { min: 1, max: 1, f: ([x], m) => fromRad(Math.atan(x), m) },
  sqrt: { min: 1, max: 1, f: ([x]) => { domain(x >= 0, 'square root of a negative number'); return Math.sqrt(x); } },
  cbrt: { min: 1, max: 1, f: ([x]) => Math.cbrt(x) },
  log: { min: 1, max: 1, f: ([x]) => { domain(x > 0, 'log needs a number greater than 0'); return Math.log10(x); } },
  ln: { min: 1, max: 1, f: ([x]) => { domain(x > 0, 'ln needs a number greater than 0'); return Math.log(x); } },
  exp: { min: 1, max: 1, f: ([x]) => Math.exp(x) },
  abs: { min: 1, max: 1, f: ([x]) => Math.abs(x) },
  round: {
    min: 1, max: 2,
    f: ([x, d = 0]) => {
      domain(Number.isInteger(d) && d >= 0 && d <= 12, 'round(x, d) needs whole-number d from 0 to 12');
      const k = 10 ** d;
      return Math.round(x * k) / k;
    },
  },
  floor: { min: 1, max: 1, f: ([x]) => Math.floor(x) },
  ceil: { min: 1, max: 1, f: ([x]) => Math.ceil(x) },
  min: { min: 1, max: 100, f: (a) => Math.min(...a) },
  max: { min: 1, max: 100, f: (a) => Math.max(...a) },
};

const RESERVED = new Set([...Object.keys(FUNCTIONS), ...Object.keys(CONSTANTS), 'ans']);

export class ExprError extends Error {}

type Tok =
  | { t: 'num'; v: number; p: number }
  | { t: 'name'; v: string; p: number }
  | { t: 'op'; v: string; p: number }
  | { t: 'end'; p: number };

const OP_ALIASES: Record<string, string> = { '×': '*', '·': '*', '÷': '/', '−': '-', '–': '-' };

export function tokenize(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === ' ' || c === '\t' || c === '\n') { i++; continue; }
    if ((c >= '0' && c <= '9') || (c === '.' && src[i + 1] >= '0' && src[i + 1] <= '9')) {
      const start = i;
      while (i < src.length && src[i] >= '0' && src[i] <= '9') i++;
      if (src[i] === '.') { i++; while (i < src.length && src[i] >= '0' && src[i] <= '9') i++; }
      if (src[i] === '.') throw new ExprError(`a number has two decimal points (position ${i + 1})`);
      if ((src[i] === 'e' || src[i] === 'E')) {
        let j = i + 1;
        if (src[j] === '+' || src[j] === '-') j++;
        if (src[j] >= '0' && src[j] <= '9') {
          while (j < src.length && src[j] >= '0' && src[j] <= '9') j++;
          i = j;
        }
      }
      out.push({ t: 'num', v: Number(src.slice(start, i)), p: start });
      continue;
    }
    if (/[A-Za-z_π]/.test(c)) {
      const start = i;
      if (c === 'π') { i++; } else { while (i < src.length && /[A-Za-z0-9_]/.test(src[i])) i++; }
      out.push({ t: 'name', v: src.slice(start, i), p: start });
      continue;
    }
    const op = OP_ALIASES[c] ?? c;
    if ('+-*/^!%(),='.includes(op)) { out.push({ t: 'op', v: op, p: i }); i++; continue; }
    throw new ExprError(`unexpected character "${c}" (position ${i + 1})`);
  }
  out.push({ t: 'end', p: src.length });
  return out;
}

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0) throw new ExprError('factorial needs a whole number ≥ 0');
  if (n > 170) throw new ExprError('factorial is limited to 170!');
  let r = 1;
  for (let k = 2; k <= n; k++) r *= k;
  return r;
}

class Parser {
  private i = 0;
  private depth = 0;
  constructor(private toks: Tok[], private opts: Required<Pick<EvalOptions, 'mode'>> & EvalOptions) {}

  private peek(): Tok { return this.toks[this.i]; }
  private isOp(v: string): boolean { const k = this.peek(); return k.t === 'op' && k.v === v; }
  private next(): Tok { return this.toks[this.i++]; }

  parseAll(): number {
    const v = this.expression();
    const k = this.peek();
    if (k.t !== 'end') throw new ExprError(`unexpected "${k.t === 'num' ? k.v : (k as { v: string }).v}" (position ${k.p + 1})`);
    return v;
  }

  private enter() { if (++this.depth > MAX_DEPTH) throw new ExprError('expression is nested too deeply'); }
  private leave() { this.depth--; }

  private expression(): number {
    this.enter();
    let v = this.term();
    while (this.isOp('+') || this.isOp('-')) {
      const op = (this.next() as { v: string }).v;
      const r = this.term();
      v = op === '+' ? v + r : v - r;
    }
    this.leave();
    return v;
  }

  private term(): number {
    let v = this.unary();
    for (;;) {
      if (this.isOp('*') || this.isOp('/')) {
        const op = (this.next() as { v: string }).v;
        const r = this.unary();
        if (op === '/') {
          if (r === 0) throw new ExprError('division by zero');
          v = v / r;
        } else v = v * r;
        continue;
      }
      const k = this.peek();
      // Implicit multiplication: a name or "(" directly after an operand (2pi, 3(4+1), (2)(3)).
      if (k.t === 'name' || (k.t === 'op' && k.v === '(')) { v = v * this.power(); continue; }
      if (k.t === 'num') throw new ExprError(`missing operator before ${k.v} (position ${k.p + 1})`);
      return v;
    }
  }

  private unary(): number {
    if (this.isOp('-')) { this.next(); this.enter(); const v = -this.unary(); this.leave(); return v; }
    if (this.isOp('+')) { this.next(); this.enter(); const v = this.unary(); this.leave(); return v; }
    return this.power();
  }

  private power(): number {
    const base = this.postfix();
    if (this.isOp('^')) {
      this.next();
      this.enter();
      const exp = this.unary();
      this.leave();
      if (base === 0 && exp < 0) throw new ExprError('division by zero (0 to a negative power)');
      const r = base ** exp;
      if (Number.isNaN(r)) throw new ExprError('a negative number to a fractional power has no real value');
      return r;
    }
    return base;
  }

  private postfix(): number {
    let v = this.primary();
    for (;;) {
      if (this.isOp('!')) { this.next(); v = factorial(v); continue; }
      if (this.isOp('%')) { this.next(); v = v / 100; continue; }
      return v;
    }
  }

  private primary(): number {
    const k = this.next();
    if (k.t === 'num') return k.v;
    if (k.t === 'op' && k.v === '(') {
      const v = this.expression();
      if (!this.isOp(')')) throw new ExprError('missing closing bracket ")"');
      this.next();
      return v;
    }
    if (k.t === 'name') {
      const name = k.v;
      const fn = FUNCTIONS[name];
      if (fn) {
        if (!this.isOp('(')) throw new ExprError(`${name} needs brackets, e.g. ${name}(30)`);
        this.next();
        const args: number[] = [];
        if (this.isOp(')')) throw new ExprError(`${name}() needs a value`);
        args.push(this.expression());
        while (this.isOp(',')) { this.next(); args.push(this.expression()); }
        if (!this.isOp(')')) throw new ExprError(`missing closing bracket ")" after ${name}(`);
        this.next();
        if (args.length < fn.min || args.length > fn.max) {
          throw new ExprError(fn.min === fn.max ? `${name} takes ${fn.min} value${fn.min > 1 ? 's' : ''}` : `${name} takes ${fn.min} to ${fn.max} values`);
        }
        return fn.f(args, this.opts.mode);
      }
      if (name in CONSTANTS) return CONSTANTS[name];
      if (name === 'ans') {
        if (this.opts.ans == null || !Number.isFinite(this.opts.ans)) throw new ExprError('no previous answer yet');
        return this.opts.ans;
      }
      const v = this.opts.vars?.get(name);
      if (v != null) return v;
      throw new ExprError(`unknown name "${name}"`);
    }
    if (k.t === 'end') throw new ExprError('the expression is incomplete');
    throw new ExprError(`unexpected "${k.v}" (position ${k.p + 1})`);
  }
}

/** Round to 10 significant figures and remove floating-point noise (0.1+0.2 = 0.3). */
export function roundSig(n: number, sig = SIG_FIGS): number {
  if (n === 0 || !Number.isFinite(n)) return n === 0 ? 0 : n;
  const r = Number(n.toPrecision(sig));
  return Object.is(r, -0) ? 0 : r;
}

export function formatNumber(n: number): string {
  const r = roundSig(n);
  const a = Math.abs(r);
  if (a !== 0 && (a >= 1e12 || a < 1e-7)) {
    const [m, e] = r.toExponential(SIG_FIGS - 1).split('e');
    const mant = m.includes('.') ? m.replace(/0+$/, '').replace(/\.$/, '') : m;
    return `${mant}e${e.replace('+', '')}`;
  }
  return String(r);
}

const ASSIGN = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=([\s\S]*)$/;

export function evaluate(input: string, options: EvalOptions = {}): EvalResult {
  const opts = { mode: options.mode ?? 'deg', ans: options.ans, vars: options.vars } as const;
  try {
    const src = String(input ?? '');
    if (src.length > MAX_INPUT_LENGTH) throw new ExprError(`expression is longer than ${MAX_INPUT_LENGTH} characters`);
    let body = src;
    let assignTo: string | undefined;
    const m = ASSIGN.exec(src);
    if (m) {
      assignTo = m[1];
      body = m[2];
      if (RESERVED.has(assignTo)) throw new ExprError(`"${assignTo}" is a built-in name and cannot be assigned`);
      if (!opts.vars) throw new ExprError('variables are not available here');
    }
    if (!body.trim()) throw new ExprError(assignTo ? `nothing to assign to ${assignTo}` : 'enter an expression');
    const toks = tokenize(body);
    const value = new Parser(toks, opts).parseAll();
    if (!Number.isFinite(value)) throw new ExprError('the result is too large or not a real number');
    const rounded = roundSig(value);
    if (assignTo) opts.vars!.set(assignTo, rounded);
    return { ok: true, value: rounded, display: formatNumber(rounded), ...(assignTo ? { assigned: assignTo } : {}) };
  } catch (e) {
    if (e instanceof ExprError) return { ok: false, error: `Error: ${e.message}` };
    if (e instanceof RangeError) return { ok: false, error: 'Error: expression is too complex' };
    return { ok: false, error: 'Error: could not evaluate the expression' };
  }
}
