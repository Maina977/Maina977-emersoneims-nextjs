/*
 * Building Suite guide, /solutions/building (2026-12-06). Server-rendered.
 *
 * Every calculator named here is one the suite actually computes: the Physics and Engineering+
 * forms in public/eims-building-suite-v20261105.html post to /api/*, and lib/wizard-api/dispatcher.ts
 * routes these to lib/wizard-api/buildingCalcs.ts (methods and clauses copied from there). Tools the
 * dispatcher answers with "not available online yet" (501) are described as such, never as features.
 */
import { SalesCta } from '@/components/generators/sales/SalesShared';
import { GuideCards, GuideFaqs, GuideLinks, GuideList, GuideSection, GuideSteps, type GuideFaq } from './GuideBlocks';

const STRUCTURAL = [
  { tag: 'Wind', title: 'Wind loads to ASCE 7-22', text: 'Velocity pressure from Eq. 26.10-1 (§26.10): basic wind speed, mean roof height, exposure B, C or D, enclosure class, the topographic factor Kzt and the ground elevation factor Ke (about 0.82 at Nairobi altitude).' },
  { tag: 'Wind', title: 'Wind to EN 1991-1-4', text: 'Peak velocity pressure qp(z) = [1 + 7·Iv(z)]·½·ρ·vm(z)² (§4.2 to 4.5) from the basic wind velocity, reference height, terrain category 0 to IV, air density (about 1.0 kg/m³ at Nairobi) and orography. Recommended values: check the National Annex.' },
  { tag: 'Seismic', title: 'Seismic base shear', text: 'ASCE 7-22 §12.8 equivalent lateral force: period Ta = Ct·hn^x, seismic coefficient Cs with its upper and lower limits, V = Cs·W. Also the EN 1998-1 §4.3.3.2 lateral force method, Fb = Sd(T1)·m·λ, with the §3.2.2.5 design spectrum.' },
  { tag: 'Concrete', title: 'RC beam, shear, column and deflection', text: 'EN 1992-1-1: bending of a singly reinforced rectangular section (§6.1, rectangular stress block, αcc 0.85, γc 1.5, γs 1.15); shear VRd,c and, with links, VRd,s and VRd,max by the variable strut method (§6.2); concentric column resistance with the §5.8.3.1 slenderness limit and §9.5.2 steel limits; span/depth deflection check (§7.4.2, Eq. 7.16).' },
  { tag: 'Steel', title: 'Bolt capacity to EN 1993-1-8', text: 'Shear, bearing, tension and combined shear and tension for M12 to M30 bolts in grades 4.6 to 10.9 (Table 3.4, γM2 = 1.25), with edge and end distances, ply thickness and single-lap limits.' },
  { tag: 'Foundations', title: 'Bearing capacity and pad footings', text: 'The classical bearing equation (Terzaghi form and shape factors, Prandtl–Reissner Nc and Nq, Vesić Nγ); EN 1997-1 Annex D bearing resistance, drained or undrained, Design Approach 1, with groundwater and horizontal load; and a square pad footing sized on allowable pressure, then checked for bending, shear at d and punching at 2d (§6.4).' },
];

const PHYSICS = [
  { title: 'Daylight', text: 'Average daylight factor (BRE Digest 310, BS 8206-2): ADF = T·Aw·θ·M / (A·(1 − R²)), from glass transmittance, window area, sky angle, room surface area, reflectance and frame and maintenance factors.' },
  { title: 'Room acoustics', text: 'Reverberation time by Sabine, T = 0.161·V / ΣSα, or Eyring for absorbent rooms. Airborne sound insulation of a single heavy wall by the EN 12354-1 Annex B mass law (Rw = 37.5·lg m′ − 42 dB, valid from 150 kg/m²); flanking is not included.' },
  { title: 'U-value', text: 'BS EN ISO 6946: U = 1 / (Rsi + Σ d/λ + Rse), layer by layer, with the surface resistances for horizontal, upward or downward heat flow.' },
  { title: 'Sun position', text: 'Solar altitude and azimuth for any latitude, longitude and moment, from the NOAA general solar position equations (about ±0.5°), for checking shading and overhangs.' },
  { title: 'Egress and ventilation', text: 'Occupant load, number of exits and egress widths to IBC 2021 Chapter 10; outdoor air for one zone by the ASHRAE 62.1 Ventilation Rate Procedure, Vbz = Rp·Pz + Ra·Az.' },
  { title: 'Accessibility', text: 'Door widths, corridors, ramp gradients and reach heights checked against the 2010 ADA Standards and UK Approved Document M (2024), or the stricter of the two.' },
];

const FAQS: GuideFaq[] = [
  {
    q: 'Is the Building Suite free?',
    a: 'Yes. The calculators run in your browser and cost nothing. They are written and maintained by EmersonEIMS engineers in Nairobi.',
  },
  {
    q: 'Can I submit these results for building approval?',
    a: 'No. Every result is a desk check, not a signed design. Drawings and calculations for approval are prepared and signed by registered professionals, who will use these numbers only as a cross-check.',
  },
  {
    q: 'Which codes do the calculators follow?',
    a: 'Each result names its clause: ASCE 7-22 and EN 1991-1-4 for wind, ASCE 7-22 and EN 1998-1 for seismic loads, EN 1992-1-1 for concrete, EN 1993-1-8 for bolts, EN 1997-1 Annex D for bearing, BS EN ISO 6946 for U-values, BRE Digest 310 for daylight, IBC 2021 for egress and ASHRAE 62.1 for ventilation.',
  },
  {
    q: 'Why does a calculator refuse to give an answer?',
    a: 'A missing or invalid input is never filled with a default. The calculator names the field it needs instead, so the result always comes from your numbers.',
  },
  {
    q: 'Do the wind calculators work for Kenya?',
    a: 'Yes, with site values. The ASCE 7 wind map does not cover Kenya, so take the basic wind speed from the EN 1991-1-4 approach and enter the lower air density and elevation factor that apply at altitude.',
  },
  {
    q: 'Some tabs say “not online yet”. Why?',
    a: 'Those parts (for example frame analysis, detention ponds, the hourly shadow study, villa design and most cost-planning tools) are not computed online yet. They say so and give our number rather than show an empty or invented result.',
  },
];

export default function BuildingSuiteGuide() {
  return (
    <div className="bg-black text-gray-300">
      <GuideSection
        id="about"
        eyebrow="About the Building Suite"
        title="What the Building Suite calculates"
        lead={
          <>
            <p>
              The Building Suite is a free set of building design calculators for engineers, architects, contractors and
              students. Each one works a single check to a named code clause, from your inputs, and shows its method and
              assumptions with the answer. Missing inputs are refused by name, never filled in with defaults.
            </p>
            <p className="mt-3">
              Use it to size a member before detailing, check a consultant’s figure or learn how a clause works. Every
              result is a desk check, not a signed design.
            </p>
          </>
        }
      >
        <GuideCards items={STRUCTURAL} />
      </GuideSection>

      <GuideSection
        id="physics"
        eyebrow="Physics tab"
        title="Building physics: daylight, sound, heat and people"
        tone="raised"
        lead="The Physics tab covers the comfort and life-safety checks that shape a plan early, before services and structure are fixed."
      >
        <GuideCards items={PHYSICS} />
      </GuideSection>

      <GuideSection id="drainage" eyebrow="Engineering+ tab" title="Storm drainage and quantities">
        <GuideCards
          cols={2}
          items={[
            { title: 'Peak runoff and time of concentration', text: 'Peak flow by the rational method, Q = C·i·A / 360 (m³/s, with i in mm/h and A in hectares), time of concentration by Kirpich, Tc = 0.0195·L^0.77·S^−0.385 minutes, and a table of typical runoff coefficients by surface.' },
            { title: 'Slab concrete and currency', text: 'Net in-situ concrete volume of a rectangular slab with its openings deducted. No wastage, reinforcement or formwork is added, because those depend on the design. Exchange rates come from published reference rates, for comparing imported materials.' },
          ]}
        />
      </GuideSection>

      <GuideSection id="how" eyebrow="Getting a useful answer" title="How to use it" tone="raised">
        <GuideSteps
          steps={[
            ['Open the right tab', 'Physics for daylight, acoustics, U-values, sun, egress, ventilation and access. Engineering+ for wind, seismic, concrete, steel, foundations and drainage.'],
            ['Enter values from your drawings and site', 'Dimensions, loads and material grades from the drawings; soil parameters from a ground investigation; wind and seismic values for the site, not national averages.'],
            ['Read the method with the result', 'Each answer states the clause, the formula and its assumptions, and gives one overall verdict, so a failed check cannot hide in a long table.'],
            ['Take it to the responsible engineer', 'Use the result to brief, question or cross-check the design. The design itself stays with the professional who signs it.'],
          ]}
        />
      </GuideSection>

      <GuideSection id="limits" eyebrow="Limits" title="When to stop and call an engineer">
        <GuideList
          warn
          items={[
            'Anything going to the county for approval: plans and structural calculations are prepared and signed by registered professionals.',
            'Foundations without a soil investigation: bearing results are only as good as the cohesion, friction angle and water level you enter.',
            'Slender columns or columns in bending: the column check covers axial load and the slenderness limit only, and says so.',
            'Frames, transfer structures, tall or unusual buildings: frame analysis is not online, and those need a full structural model.',
            'Fire strategy: the egress check gives widths and exit numbers to IBC 2021; the fire officer’s requirements for your building still govern.',
            'Cracks, settlement or movement in an existing building: get it inspected on site.',
          ]}
        />
      </GuideSection>

      <GuideSection
        id="services"
        eyebrow="Where EmersonEIMS comes in"
        title="Building services we install and maintain"
        tone="raised"
        lead="EmersonEIMS is an electrical and mechanical engineering company, founded in 2011 and registered in Kenya as Emerson Industrial Maintenance Services Limited. Once the building is designed, these are the services we supply, install and maintain."
      >
        <GuideLinks
          items={[
            { href: '/services/distribution-boards', label: 'Distribution boards and panels', text: 'Design, fabrication and installation of the boards that feed the building.' },
            { href: '/services/plumbing', label: 'Plumbing and hot water', text: 'Water distribution, drainage and hot-water systems for homes, hotels and offices.' },
            { href: '/services/borehole-pumps', label: 'Borehole pumps', text: 'Submersible and solar pumps, installed and repaired.' },
            { href: '/fabrication', label: 'Steel fabrication', text: 'Frames, structural steel, tanks and canopies made in our workshop.' },
            { href: '/services/ac-installation', label: 'Air conditioning', text: 'AC installation and repair, sized for the rooms you are designing.' },
            { href: '/solar', label: 'Solar power', text: 'Grid-tied, hybrid and off-grid systems for the finished building.' },
          ]}
        />
      </GuideSection>

      <GuideFaqs id="faq" title="Questions about the Building Suite" faqs={FAQS} withSchema />

      <SalesCta
        title="Building services for your project?"
        text="Tell us about the building and the services it needs, and we will arrange a site visit and a written quotation."
        message="Hello EmersonEIMS, I am working on a building project and need a quotation for building services. Location and scope: "
        quoteHref="/contact"
      />
    </div>
  );
}
