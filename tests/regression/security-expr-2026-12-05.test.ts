import { describe, it, expect } from 'vitest';
import { evaluate, formatNumber, roundSig } from '@/lib/security/expr';

const v = (s: string, opts?: Parameters<typeof evaluate>[1]) => {
  const r = evaluate(s, opts);
  if (!r.ok) throw new Error(`${s} → ${r.error}`);
  return r.value;
};
const err = (s: string, opts?: Parameters<typeof evaluate>[1]) => {
  const r = evaluate(s, opts);
  expect(r.ok, s).toBe(false);
  return r.ok ? '' : r.error;
};

describe('expr: arithmetic and precedence', () => {
  const cases: Array<[string, number]> = [
    ['1+2*3', 7],
    ['(1+2)*3', 9],
    ['10-4-3', 3],
    ['100/10/5', 2],
    ['2^3^2', 512],
    ['(2^3)^2', 64],
    ['-2^2', -4],
    ['(-2)^2', 4],
    ['2^-1', 0.5],
    ['--3', 3],
    ['-3+5', 2],
    ['3×4÷2', 6],
    ['7−2', 5],
    ['1.5e3', 1500],
    ['.5+.25', 0.75],
    ['2e-3*1000', 2],
    ['0.1+0.2', 0.3],
    ['5!', 120],
    ['3!^2', 36],
    ['0!', 1],
    ['50%', 0.5],
    ['200*10%', 20],
    ['2pi', 2 * Math.PI],
    ['3(4+1)', 15],
    ['(2)(3)', 6],
    ['2pi^2', roundSig(2 * Math.PI ** 2)],
    ['π', roundSig(Math.PI)],
    ['e', roundSig(Math.E)],
    ['sqrt(16)+cbrt(27)', 7],
    ['log(1000)', 3],
    ['ln(e)', 1],
    ['exp(0)', 1],
    ['abs(-4.5)', 4.5],
    ['round(2.5)', 3],
    ['round(3.14159, 2)', 3.14],
    ['floor(-1.5)+ceil(1.2)', 0],
    ['min(3, 1, 2)+max(4, 9)', 10],
    ['sqrt(3^2+4^2)', 5],
  ];
  for (const [src, want] of cases) {
    it(`${src} = ${want}`, () => expect(v(src)).toBeCloseTo(want, 9));
  }
});

describe('expr: angles', () => {
  it('degrees by default: sin(30) = 0.5, cos(60) = 0.5, tan(45) = 1', () => {
    expect(v('sin(30)')).toBe(0.5);
    expect(v('cos(60)')).toBe(0.5);
    expect(v('tan(45)')).toBe(1);
  });
  it('exact zeros at multiples of 90°', () => {
    expect(v('sin(180)')).toBe(0);
    expect(v('cos(90)')).toBe(0);
    expect(v('cos(270)')).toBe(0);
  });
  it('inverse trig returns degrees in DEG mode', () => {
    expect(v('asin(0.5)')).toBe(30);
    expect(v('atan(1)')).toBe(45);
    expect(v('acos(0)')).toBe(90);
  });
  it('radian mode', () => {
    expect(v('sin(pi/2)', { mode: 'rad' })).toBe(1);
    expect(v('cos(pi)', { mode: 'rad' })).toBe(-1);
    expect(v('asin(1)', { mode: 'rad' })).toBeCloseTo(Math.PI / 2, 9);
  });
  it('cosine rule: a=3, b=4, C=90° gives 5', () => {
    expect(v('sqrt(3^2+4^2-2*3*4*cos(90))')).toBe(5);
  });
  it('tan(90°) is an error', () => {
    expect(err('tan(90)')).toMatch(/^Error: .*undefined/);
  });
});

describe('expr: ans and variables', () => {
  it('uses ans', () => {
    expect(v('ans*2', { ans: 21 })).toBe(42);
    expect(err('ans+1')).toMatch(/no previous answer/);
  });
  it('assigns and reads variables', () => {
    const vars = new Map<string, number>();
    const r = evaluate('L = 40', { vars });
    expect(r).toMatchObject({ ok: true, value: 40, assigned: 'L' });
    evaluate('W=30', { vars });
    expect(v('2*(L+W)', { vars })).toBe(140);
    expect(v('side_2 = L/4', { vars })).toBe(10);
    expect(vars.get('side_2')).toBe(10);
  });
  it('refuses to shadow functions, constants and ans', () => {
    const vars = new Map<string, number>();
    expect(err('pi = 3', { vars })).toMatch(/built-in/);
    expect(err('sin = 1', { vars })).toMatch(/built-in/);
    expect(err('ans = 1', { vars })).toMatch(/built-in/);
    expect(vars.size).toBe(0);
  });
  it('unknown names are errors', () => {
    expect(err('foo+1')).toMatch(/unknown name "foo"/);
  });
});

describe('expr: errors', () => {
  const bad: Array<[string, RegExp]> = [
    ['1/0', /division by zero/],
    ['5/(2-2)', /division by zero/],
    ['0^-1', /division by zero/],
    ['2+', /incomplete/],
    ['(1+2', /closing bracket/],
    ['1+2)', /unexpected/],
    ['2 3', /missing operator/],
    ['3.5!', /factorial/],
    ['171!', /170/],
    ['sqrt(-1)', /negative/],
    ['log(0)', /greater than 0/],
    ['asin(2)', /between -1 and 1/],
    ['(-8)^(1/3)', /fractional power/],
    ['sin 30', /brackets/],
    ['max()', /needs a value/],
    ['sqrt(1, 2)', /takes 1 value/],
    ['1.2.3', /two decimal points/],
    ['2 & 3', /unexpected character/],
    ['', /enter an expression/],
    ['10^400', /too large/],
    ['alert(1)', /unknown name/],
  ];
  for (const [src, re] of bad) {
    it(`"${src}" → error`, () => {
      const e = err(src);
      expect(e.startsWith('Error: ')).toBe(true);
      expect(e).toMatch(re);
    });
  }
  it('rejects very long input and deep nesting without throwing', () => {
    expect(err('1+'.repeat(300) + '1')).toMatch(/longer than/);
    expect(err('('.repeat(100) + '1' + ')'.repeat(100))).toMatch(/nested too deeply/);
  });
});

describe('expr: formatting', () => {
  it('10 significant figures', () => {
    expect(evaluate('1/3')).toMatchObject({ ok: true, display: '0.3333333333' });
    expect(evaluate('2/3')).toMatchObject({ display: '0.6666666667' });
    expect(formatNumber(123456789012345)).toBe('1.23456789e14');
    expect(formatNumber(1e-9)).toBe('1e-9');
    expect(formatNumber(-0)).toBe('0');
  });
  it('material formulas used by the presets', () => {
    const vars = new Map<string, number>([['cams', 8], ['Mbps', 4], ['hours', 24], ['days', 30]]);
    expect(v('cams*Mbps/8*3600*hours*days/1e6', { vars })).toBeCloseTo(10.368, 9);
    const p = new Map<string, number>([['W', 120], ['h', 8], ['V', 24], ['DoD', 0.8]]);
    expect(v('W*h/(V*DoD*0.85)', { vars: p })).toBeCloseTo(58.82352941, 7);
    const c = new Map<string, number>([['L', 30], ['I', 10], ['A', 2.5]]);
    expect(v('2*L*I*0.0172/A', { vars: c })).toBeCloseTo(4.128, 9);
  });
});
