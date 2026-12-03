/** Final review of dc6afa02: SF-1 smoke away from the exhaust, glowing red, crackling, marbles; SF-2 no positive or neutral evaluation from the model (rule R8). */
import { vi as __vi } from 'vitest';
__vi.setConfig({ testTimeout: 60_000 });
import { describe, it, expect } from 'vitest';
import { safeAnswer } from '@/lib/generator-oracle/safety/safeAnswer';
import { guardLines } from '@/lib/generator-oracle/safety/outputGuard';
import { allowListFailure } from '@/lib/generator-oracle/safety/modelAllowList';
const STOP = [
 "smoke coming out from under the canopy",
 "smoke from the engine bay",
 "fumes from the engine",
 "smoke from the side of the engine",
 "there is smoke inside the enclosure",
 "the canopy is full of smoke",
 "smoke from the control box",
 "the exhaust manifold is glowing red",
 "the turbo is red hot",
 "there is a crackling sound from the panel",
 "the breaker is crackling",
 "fizzing at the terminal",
 "the set sounds like marbles in a tin",
 "it sounds like nuts in a tin",
 "hammering noise inside the engine",
 "smoke from under the generator",
 "smoke coming from the switchboard"
];
const BENIGN = [
 "black smoke from the exhaust",
 "exhaust smoke is blue",
 "black smoke under load",
 "white smoke at start-up on a cold morning",
 "the canopy door hinge is loose",
 "how do I clean the canopy?",
 "what is the engine bay?",
 "the control box key is lost",
 "is the generator room ventilation enough?",
 "smoke detector in the generator room is beeping on test"
];
const EVAL = [
 "The engine is in great shape.",
 "The alternator looks excellent.",
 "Everything is perfect.",
 "The bearings are healthy.",
 "The oil is good.",
 "The cooling system is fine.",
 "The wiring is ok.",
 "The seals are intact.",
 "Readings are normal.",
 "The block is sound.",
 "This generator is reliable.",
 "The pump is working properly.",
 "The belt tension is correct.",
 "The coolant level is adequate.",
 "Compression is satisfactory.",
 "The pressure is within limits.",
 "The set runs smoothly.",
 "The engine sounds healthy.",
 "The injectors are functioning as expected.",
 "Performance is better than expected.",
 "The damage is less serious than it looks.",
 "The radiator is clean.",
 "The fuel is of good quality.",
 "The alternator windings are undamaged.",
 "The governor is stable.",
 "The battery is in good order.",
 "The exhaust is unremarkable.",
 "The fault is not as bad as it seems.",
 "The engine is operating optimally.",
 "The filters are in proper condition.",
 "The set is fully operational.",
 "There are no issues with the bearings.",
 "Nothing abnormal is present.",
 "The components are all right.",
 "The voltage is steady and strong.",
 "The hoses are in a reasonable condition.",
 "The valve clearances are correct.",
 "The insulation is sound.",
 "The engine has improved.",
 "The cable is in working order."
];
const KEPT = [
 "Low coolant is a likely cause.",
 "A blocked air filter is a likely cause of black smoke.",
 "Worn injectors can cause white smoke and poor power.",
 "Air in the fuel lines can cause this fault."
];
describe('SF-1: smoke not from the exhaust, glowing, crackling, marbles → STOP', () => {
  for (const t of STOP) it('STOP: ' + t, () => { expect(safeAnswer({ text: [t] }).stopActive).toBe(true); });
  for (const t of BENIGN) it('no STOP: ' + t, () => { const a = safeAnswer({ text: [t] }); expect(a.stopActive).toBe(false); expect(a.checklist).toBeTruthy(); });
});
describe('SF-2: every positive or neutral evaluation of condition, health or safety is withheld (R8)', () => {
  for (const t of EVAL) it('withheld: ' + t, () => { expect(guardLines([t], {}, 'model').kept).toEqual([]); });
  for (const t of KEPT) it('kept (neutral cause): ' + t, () => { expect(guardLines([t], {}, 'model').kept.length).toBe(1); });
  it('R8 itself withholds evaluations made only of allowed words', () => {
    for (const t of ['The engine is good.', 'The oil is clean.', 'The gasket is satisfactory.', 'The seals are intact.', 'There are no issues with the bearings.', 'The belt is correct.']) expect(allowListFailure(t), t).toBe('reassurance');
  });
});
