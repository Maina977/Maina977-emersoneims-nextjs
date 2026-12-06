// ═══════════════════════════════════════════════════════════════════════════════
// SectorPowerContent — UNIQUE-per-sector, server-rendered content driven by the
// sector's category + its own name/powerNeeds/challenges, so each /sectors/[sector]
// page reads differently (category frame + the sector's specific data woven in).
// ═══════════════════════════════════════════════════════════════════════════════

import {
  DeepDiveSection,
  DeepDiveBlock,
  Callout,
} from '@/components/content/EngineeringDeepDive';

interface Sector { name: string; category: string; description?: string; powerNeeds?: string[]; challenges?: string[] }

// Site truth audit 2026-12-06: each category used to state a "realistic availability target" (99.9%, 99.99%,
// "99.99%+") with no source, and claimed "zero transfer time" generators, "seamless" generator changeover,
// "CBK-aligned" documentation and AGPO compliance. A generator with an ATS restores supply in seconds, not
// seamlessly; only a UPS (or a static/closed-transition arrangement) carries a load through the break. Each
// category now states what must stay live, which is what a design is actually built from.
const CAT: Record<string, { priority: string; angle: string }> = {
  educational: { priority: 'lighting, ICT and labs during teaching and exams, plus water and security for boarding', angle: 'Computer and science labs need surge protection and, for servers, a UPS. Boarding adds overnight loads (lighting, water pumping, security). Solar suits the heavy daytime, large-roof profile and cuts running costs.' },
  healthcare: { priority: 'theatres, ICU, emergency and life-support circuits', angle: 'IEC 60364-7-710 sets the changeover times for medical locations: supply to surgical luminaires restored within 0.5 s, other safety services within 15 s. A generator with an ATS meets the 15 s class; theatre lights and equipment that cannot tolerate any break go on an online UPS (or a medical IT system with its own UPS). Commissioning and test records are part of the deliverable, with incineration and water where needed.' },
  financial: { priority: 'core systems, ATMs, branch security and the server room', angle: 'Redundancy (N+1 or 2N UPS, dual-corded equipment, more than one generator where justified) is chosen to match the availability your own business continuity plan requires. Surge protection, test records and maintenance records go into your continuity file, standardised across the branch network.' },
  commercial: { priority: 'point-of-sale, refrigeration, lighting and security', angle: 'Tills and servers ride the transfer on a UPS; the generator takes over within seconds through an ATS. Cold chain must restart automatically when supply returns, with temperature alarms if it does not.' },
  institutional: { priority: 'records, ICT, security and public-facing services', angle: 'Public procurement adds documentation (tax compliance, tender documents, delivery and acceptance records). Many facilities are remote or off-grid, which favours solar-plus-storage with generator backup and remote monitoring.' },
  industrial: { priority: 'process loads, motor starts and controls', angle: 'Heavy motor starts dictate generator and alternator sizing (a direct-on-line start draws about 6-8 times full-load current). VFDs and rectifiers call for power-quality work: power-factor correction to lower kVA demand and any low power factor surcharge, and harmonic mitigation to protect drives.' },
  residential: { priority: 'lifts, water pressurisation, common lighting, security and fire systems', angle: 'Silent sets, automatic changeover within seconds, and lift rescue arrangements for the transfer gap. Multi-block developments need estate-wide distribution and discrimination between feeders.' },
  religious: { priority: 'sound, lighting and projection during services and events', angle: 'Large, occasional gatherings mean the audio-visual, lighting and cooling for a full hall must work for a few hours. Size for the peak event without an oversized set idling all week; a small UPS keeps the sound desk and stream running through the transfer. Solar often fits the budget.' },
  tourism: { priority: 'guest rooms, kitchens, cold storage and lifts', angle: 'Attenuated generators sited away from rooms, automatic changeover within seconds, and UPS on reception and booking systems so guests notice as little as possible. Coastal sites need corrosion protection.' },
};

export default function SectorPowerContent({ sector }: { sector: Sector }) {
  const c = CAT[sector.category] ?? CAT.commercial;
  const needs = (sector.powerNeeds ?? []).join(', ');
  const challenges = (sector.challenges ?? []).join(', ');

  return (
    <DeepDiveSection
      id="sector-power"
      eyebrow={`${sector.category} sector · power engineering`}
      title={`Why ${sector.name} Need Engineered Power — Not Just a Generator`}
      accent="cyan"
      intro={`Reliable power for ${sector.name.toLowerCase()} is a specific engineering brief, not a one-size box. Here is what the ${sector.category} sector actually requires and how we meet it.`}
    >
      <DeepDiveBlock heading={`The reliability the ${sector.category} sector demands`} accent="cyan">
        <p>
          For {sector.name.toLowerCase()}, what must stay live first: <strong>{c.priority}</strong>. {c.angle}
        </p>
        {needs && (
          <p>
            The loads that define {sector.name.toLowerCase()} — <strong>{needs}</strong> — set the sizing and the priority of what
            must stay live during an outage. We base the design on a measured load profile so the system carries the worst real
            case (the heaviest motor start while everything else runs), not a brochure average.
          </p>
        )}
        {challenges && (
          <p>
            The recurring challenges here — {challenges} — are what the engineering has to address: correct sizing,
            clean power, a reliable changeover, the right protection, and a maintenance contract that keeps the system ready. We solve
            them as a system (generator, UPS, solar and switchgear designed to cooperate), document it, and maintain it across
            every site under one contract.
          </p>
        )}
      </DeepDiveBlock>

      <Callout title={`Power solutions for ${sector.name}`} accent="cyan">
        Generators, solar, UPS, motors, HVAC and electrical works engineered for {sector.name.toLowerCase()} across all 47
        counties. Call <strong>+254&nbsp;768&nbsp;860&nbsp;665</strong> or <strong>+254&nbsp;782&nbsp;914&nbsp;717</strong> for a
        written quotation.
      </Callout>
    </DeepDiveSection>
  );
}
