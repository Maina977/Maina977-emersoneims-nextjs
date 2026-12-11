/** Sheet register (Building Suite Pro stage 2.3): proposals from title-block words, and what a set is missing. */
import { describe, it, expect } from 'vitest';
import { proposeSheet, missingForBill } from '@/lib/qs/sheetRegister';

describe('sheet register', () => {
  it('reads a typical architectural title block', () => {
    const p = proposeSheet(['PROPOSED RESIDENTIAL HOUSE', 'GROUND FLOOR PLAN', 'SCALE 1:100', 'DRG NO: A-101', 'REV: B', 'DATE: 14/10/2026', 'FOR APPROVAL']);
    expect(p.drawingNumber).toEqual({ value: 'A-101', evidence: 'DRG NO: A-101' });
    expect(p.discipline?.value).toBe('Architectural');
    expect(p.type?.value).toBe('Floor plan');
    expect(p.revision?.value).toBe('B');
    expect(p.date?.value).toBe('14/10/2026');
    expect(p.scales).toEqual([100]);
    expect(p.status?.value).toBe('FOR APPROVAL');
    expect(p.title?.value).toBe('GROUND FLOOR PLAN');
  });
  it('structural reinforcement sheet with two scales; a date is never read as a scale', () => {
    const p = proposeSheet(['SLAB REINFORCEMENT DETAILS', 'SCALE 1:50 & 1:20', 'S-04', 'Issued 2026-11-03', 'time 10:30']);
    expect(p.discipline?.value).toBe('Structural');
    expect(p.type?.value).toBe('Reinforcement');
    expect(p.scales).toEqual([50, 20]);
    expect(p.drawingNumber?.value).toBe('S-04');
    expect(p.date?.value).toBe('2026-11-03');
  });
  it('proposes nothing it cannot see', () => {
    const p = proposeSheet(['hello', 'world']);
    expect(p).toEqual({ discipline: null, type: null, drawingNumber: null, revision: null, date: null, scales: [], status: null, title: null });
  });
  it('an architectural-only set is told what it lacks for a bill', () => {
    const m = missingForBill([
      { sheetId: 'a', label: 'p1', discipline: 'Architectural', type: 'Floor plan', scale: 100 },
      { sheetId: 'b', label: 'p2', discipline: 'Architectural', type: 'Elevation', scale: 100 },
    ]);
    expect(m.join(' ')).toMatch(/No structural drawings/);
    expect(m.join(' ')).toMatch(/No sections/);
    expect(m.join(' ')).toMatch(/No electrical layout/);
    expect(m.join(' ')).toMatch(/No plumbing or drainage layout/);
    expect(m.join(' ')).not.toMatch(/No elevations/);
  });
  it('structural without bar schedule asks for it; a complete set has no gaps', () => {
    const base = [
      { sheetId: 'a', label: '', discipline: 'Architectural' as const, type: 'Floor plan' as const, scale: 100 },
      { sheetId: 'b', label: '', discipline: 'Architectural' as const, type: 'Section' as const, scale: 50 },
      { sheetId: 'c', label: '', discipline: 'Architectural' as const, type: 'Elevation' as const, scale: 100 },
      { sheetId: 'd', label: '', discipline: 'Structural' as const, type: 'Foundation plan' as const, scale: 50 },
      { sheetId: 'e', label: '', discipline: 'Electrical' as const, type: 'Layout' as const, scale: 100 },
      { sheetId: 'f', label: '', discipline: 'Plumbing and drainage' as const, type: 'Layout' as const, scale: 100 },
    ];
    expect(missingForBill(base)).toEqual(['Structural drawings but no reinforcement details or bar schedule: reinforcement cannot be quantified; ask the structural engineer for the bar bending schedule.']);
    expect(missingForBill([...base, { sheetId: 'g', label: '', discipline: 'Structural', type: 'Reinforcement', scale: 20 }])).toEqual([]);
  });
});
