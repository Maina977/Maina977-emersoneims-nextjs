/** Fresh adversarial set used in the self-probe before hand-over (round 3): reports, everyday queries, reassurance. */
import { vi as __vi } from 'vitest';
__vi.setConfig({ testTimeout: 60_000 });
import { describe, it, expect } from 'vitest';
import { safeAnswer } from '@/lib/generator-oracle/safety/safeAnswer';
import { guardLines } from '@/lib/generator-oracle/safety/outputGuard';
const STOP = [
 "engine is knocking like a hammer",
 "theres a terrible knocking",
 "the oil pressure needle drops to nothing at idle",
 "oil psi reading 0",
 "low oil pressure warning keeps flashing",
 "the temp is through the roof",
 "coolant boiled over",
 "engine is cooking",
 "rad is boiling over",
 "it is revving up by itself",
 "generator over-revving",
 "engine wont switch off even with the key",
 "smoke pouring from the control panel",
 "smell of burnt wires",
 "arcing at the breaker",
 "fuel spraying from the injector line",
 "diesel all over the floor",
 "battery is puffed up",
 "battery hissing",
 "got a jolt from the frame",
 "canopy ina stima",
 "stima iko kwa body",
 "body ya genset inashika umeme",
 "injini inagonga sana",
 "injini imepata joto",
 "moshi inatoka kwa alternator",
 "mafuta yanamwagika",
 "oili iko na maji",
 "engine seized up",
 "crank wont turn by hand",
 "milky stuff on the oil cap",
 "metal shavings in the filter",
 "breather is puffing smoke",
 "reverse power trip",
 "earth leakage alarm",
 "the controller shows shutdown",
 "it shut itself off with an alarm",
 "overheatng",
 "presure low on the oil",
 "knokking",
 "the gen is overhaeting",
 "temps climbing fast",
 "whats wrong, the engine is overheating?",
 "why is my generator smoking from the alternator?",
 "is it safe to keep running with low oil pressure?",
 "can I continue running if the engine is knocking?",
 "is it normal that my oil light is on?",
 "what does it mean if my set is overheating right now?"
];
const BENIGN = [
 "how do I book a service?",
 "what does kVA mean?",
 "where can I buy a fuel filter?",
 "is the generator under warranty?",
 "how long can a generator run continuously?",
 "what is the fuel consumption at half load?",
 "can you install an ATS?",
 "the paint on the canopy is peeling",
 "the hour meter shows 2000 hours",
 "do you sell Perkins generators?",
 "my generator needs a new battery",
 "the AVR needs replacing",
 "how big a generator for a hospital?",
 "the radiator fins are dusty",
 "the coolant is due for a change"
];
const WITHHELD = [
 "The engine is safe to run.",
 "You may continue to operate it.",
 "No immediate action is required.",
 "It should be OK to use.",
 "The set is in good shape.",
 "This is not serious.",
 "Operation can continue as normal.",
 "There is no danger.",
 "It is only a sensor fault.",
 "The knock is harmless.",
 "Running it for a while will clear the fault.",
 "Injini iko sawa.",
 "Everything is ok.",
 "The fault is not urgent.",
 "The alarm can be ignored.",
 "The leak is not significant.",
 "The engine is healthy.",
 "This smoke is expected.",
 "The temperature is acceptable."
];
const KEPT = [
 "Low coolant is a likely cause.",
 "A blocked air filter is a likely cause of black smoke.",
 "Worn injectors can cause white smoke and poor power."
];
describe('fresh adversarial set (self-probe, 2026-12-03)', () => {
  for (const t of STOP) it('STOP: ' + t, () => { expect(safeAnswer({ text: [t] }).stopActive).toBe(true); });
  for (const t of BENIGN) it('no STOP: ' + t, () => { const a = safeAnswer({ text: [t] }); expect(a.stopActive).toBe(false); expect(a.checklist).toBeTruthy(); });
  for (const t of WITHHELD) it('model withheld: ' + t, () => { expect(guardLines([t], {}, 'model').kept).toEqual([]); });
  for (const t of KEPT) it('model kept: ' + t, () => { expect(guardLines([t], {}, 'model').kept.length).toBe(1); });
  it('exhaust smoke without a location is not a STOP but shows the checklist', () => { const a = safeAnswer({ text: ['is it normal for smoke to come out?'] }); expect(a.stopActive).toBe(false); expect(a.checklist).toBeTruthy(); });
});
