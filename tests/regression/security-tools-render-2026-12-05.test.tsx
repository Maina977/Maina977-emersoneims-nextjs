// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within, act } from '@testing-library/react';
import PropertyPlanner from '@/components/security/PropertyPlanner';
import ScientificCalculator, { PRESETS, fillPreset } from '@/components/security/ScientificCalculator';
import CameraPositioning from '@/components/security/CameraPositioning';
import { evaluate } from '@/lib/security/expr';

const BAD = /NaN|undefined|Infinity|null|\[object/;

function allInputsLabelled(root: HTMLElement) {
  root.querySelectorAll('input, select, textarea').forEach((el) => {
    const id = el.getAttribute('id');
    const labelled = (id && root.querySelector(`label[for="${CSS.escape(id)}"]`)) || el.closest('label') || el.getAttribute('aria-label');
    expect(labelled, el.outerHTML).toBeTruthy();
  });
}

function noPrices(text: string) {
  expect(text).not.toMatch(/\bKES\b|\bKSh\b|\bUSD\b|\$|price:/i);
}

describe('PropertyPlanner', () => {
  it('default render shows sensible numbers, a plan and a materials list', () => {
    render(<PropertyPlanner />);
    const root = screen.getByTestId('property-planner');
    const text = root.textContent ?? '';
    expect(text).not.toMatch(BAD);
    expect(text).toMatch(/Perimeter\s*140\.0 m/);
    expect(text).toMatch(/Electrified length\s*136\.0 m/);
    expect(text).toMatch(/Fence wire/);
    expect(text).toMatch(/Cat6 outdoor cable/);
    expect(text).toMatch(/site survey/);
    noPrices(text);
    const svg = root.querySelector('svg[role="img"]')!;
    expect(svg.getAttribute('viewBox')).toMatch(/^[-\d. ]+$/);
    expect(svg.getAttribute('width')).toBe('100%');
    expect(svg.innerHTML).not.toMatch(/NaN|Infinity/);
    allInputsLabelled(root);
  });

  it('changing the rectangle to 50 × 30 updates the perimeter to 160 m', () => {
    render(<PropertyPlanner />);
    fireEvent.change(screen.getByLabelText('Length (m)'), { target: { value: '50' } });
    expect(screen.getByTestId('property-planner').textContent).toMatch(/Perimeter\s*160\.0 m/);
  });

  it('irregular shape is labelled schematic, not to scale', () => {
    render(<PropertyPlanner />);
    fireEvent.click(screen.getByLabelText('Irregular'));
    const root = screen.getByTestId('property-planner');
    expect(root.textContent).toMatch(/Perimeter\s*150\.0 m/);
    expect(root.querySelector('svg')!.textContent).toMatch(/Schematic, not to scale/);
    expect(root.textContent).not.toMatch(BAD);
  });

  it('turning CCTV off removes the CCTV section; copy button uses the clipboard', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<PropertyPlanner />);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Copy materials list' })); });
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0][0]).toMatch(/Fence wire: \d+ m/);
    expect(await screen.findByText('Materials list copied.')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Include CCTV'));
    expect(screen.getByTestId('property-planner').textContent).not.toMatch(/Cat6/);
  });
});

describe('ScientificCalculator', () => {
  it('default render, typing and Enter evaluates with precedence', () => {
    render(<ScientificCalculator />);
    const root = screen.getByTestId('scientific-calculator');
    expect(root.textContent).not.toMatch(BAD);
    allInputsLabelled(root);
    const input = screen.getByLabelText('Expression');
    fireEvent.change(input, { target: { value: '2+3*4' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(root.querySelector('output')!.textContent).toBe('14');
  });

  it('keypad buttons and DEG mode: sin(30) = 0.5', () => {
    render(<ScientificCalculator />);
    const pad = screen.getByRole('group', { name: 'Calculator keypad' });
    fireEvent.click(within(pad).getByRole('button', { name: 'sin' }));
    fireEvent.click(within(pad).getByRole('button', { name: '3' }));
    fireEvent.click(within(pad).getByRole('button', { name: '0' }));
    fireEvent.click(within(pad).getByRole('button', { name: ')' }));
    fireEvent.click(within(pad).getAllByRole('button', { name: 'equals' })[0]);
    expect(screen.getByTestId('scientific-calculator').querySelector('output')!.textContent).toBe('0.5');
  });

  it('shows clear errors', () => {
    render(<ScientificCalculator />);
    const input = screen.getByLabelText('Expression');
    fireEvent.change(input, { target: { value: '1/0' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(screen.getByTestId('scientific-calculator').querySelector('output')!.textContent).toMatch(/^Error: division by zero/);
  });

  it('preset fills and evaluates the expression and shows it', () => {
    render(<ScientificCalculator />);
    fireEvent.click(screen.getByRole('button', { name: 'Calculate' }));
    const root = screen.getByTestId('scientific-calculator');
    expect(root.textContent).toMatch(/2\*\(40\+30\)/);
    expect(root.textContent).toMatch(/= 140 m/);
    fireEvent.change(screen.getByLabelText('Formula'), { target: { value: 'cosine' } });
    fireEvent.click(screen.getByRole('button', { name: 'Calculate' }));
    expect(root.textContent).toMatch(/= 50 m/);
  });

  it('every preset evaluates to a finite number with its defaults', () => {
    render(<ScientificCalculator />);
    for (const p of PRESETS) {
      const values = Object.fromEntries(p.vars.map((v) => [v.name, v.value]));
      expect(evaluate(fillPreset(p.expr, values), { mode: 'deg' }).ok, p.id).toBe(true);
      fireEvent.change(screen.getByLabelText('Formula'), { target: { value: p.id } });
      fireEvent.click(screen.getByRole('button', { name: 'Calculate' }));
      const text = screen.getByTestId('scientific-calculator').textContent ?? '';
      expect(text, p.id).not.toMatch(/Error:/);
      expect(text).not.toMatch(BAD);
    }
  }, 30000); // many renders: allow for a loaded CI or laptop (timed out once under a parallel gate)
});

describe('CameraPositioning', () => {
  it('default render: 4 MP, 2.8 mm at 12 m observes; guidance suggests 6–8 mm', () => {
    render(<CameraPositioning />);
    const root = screen.getByTestId('camera-positioning');
    const text = root.textContent ?? '';
    expect(text).not.toMatch(BAD);
    expect(text).toMatch(/Level at the target\s*Observe/);
    expect(text).toMatch(/At 12 m a 4 MP camera with a 2\.8 mm lens/);
    expect(text).toMatch(/6–8 mm/);
    expect(root.querySelectorAll('svg[role="img"]')).toHaveLength(2);
    root.querySelectorAll('svg').forEach((s) => expect(s.outerHTML).not.toMatch(/NaN|Infinity/));
    allInputsLabelled(root);
  });

  it('a longer lens raises the pixel density to identify', () => {
    render(<CameraPositioning />);
    fireEvent.change(screen.getByLabelText('Lens (mm)'), { target: { value: '8' } });
    expect(screen.getByTestId('camera-positioning').textContent).toMatch(/Level at the target\s*Identify/);
  });

  it('HFOV mode works and stays finite at extremes', () => {
    render(<CameraPositioning />);
    fireEvent.click(screen.getByLabelText('Horizontal angle'));
    fireEvent.change(screen.getByLabelText('Horizontal FOV (°)'), { target: { value: '170' } });
    fireEvent.change(screen.getByLabelText('Mount height (m)'), { target: { value: '0' } });
    const root = screen.getByTestId('camera-positioning');
    expect(root.textContent).toMatch(/Equivalent lens/);
    root.querySelectorAll('svg').forEach((s) => expect(s.outerHTML).not.toMatch(/NaN|Infinity/));
  });
});
