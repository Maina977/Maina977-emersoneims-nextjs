/**
 * Content for the four used-generator brand pages: /generators/cummins, /perkins, /caterpillar and
 * /volvo-penta (2026-12-06).
 *
 * WHY REWRITTEN. Measured on the r8 preview these pages sent 100-200 words each, and what they said was
 * wrong for this business: "Cummins Power Solutions… new generators 10-2000 kVA", "Tier 4 Final compliant",
 * "DGEN technology reduces fuel consumption by 10-15%", "Perkins 1100 Series 200-1000 kVA", Volvo Penta
 * "containerized… remote diagnostics", "same-day replacement" and "low running hours" on pre-owned units.
 * None was sourced, and the owner has confirmed that VOLTKA is the only make sold NEW; these makes are sold
 * used, after inspection, and serviced (memory: voltka-only-make-sold). The old pages are in git history.
 *
 * WHAT IS STATED. Each brand page is mostly its own material (who the maker is, its engine families in
 * general terms, what to look for on a used set of that make, our fault-code and parts pages for it, and
 * the units of that make on the stock list), so the four pages are not one template with the name swapped.
 * Engine families are named without kVA bands, because the band depends on the set built around the
 * engine. Units come only from lib/inventory/usedGeneratorStock.ts.
 */
import type { Faq } from '@/components/generators/sales/SalesShared';

export type BrandPhoto = { src: string; alt: string; caption: string };

export interface UsedBrandPage {
  slug: 'cummins' | 'perkins' | 'caterpillar' | 'volvo-penta';
  name: string;
  /** Matches EngineEntry.make in lib/parts/engineIndex.ts; undefined where the index infers none. */
  engineMake?: 'Cummins' | 'Perkins' | 'Caterpillar';
  /** Stock-list makes that belong on this page (lib/inventory/usedGeneratorStock.ts `make`). */
  stockMakes: string[];
  h1: string;
  intro: string[];
  maker: { title: string; paras: string[] };
  families: { name: string; text: string }[];
  lookFor: { title: string; text: string }[];
  faultLinks: { href: string; label: string }[];
  photos: BrandPhoto[];
  faqs: Faq[];
  serviceHref: string;
  familiesLead: string;
  afterSales: string;
  ctaText: string;
}

export const USED_BRAND_PAGES: Record<UsedBrandPage['slug'], UsedBrandPage> = {
  cummins: {
    slug: 'cummins',
    name: 'Cummins',
    engineMake: 'Cummins',
    stockMakes: ['Cummins'],
    h1: 'Used Cummins generators in Kenya',
    intro: [
      'Used Cummins-engined generator sets, sold one inspected unit at a time with a two-year warranty, and Cummins servicing, repairs and parts for the set you already have.',
      'Cummins is also the engine inside every new VOLTKA set, the only make we sell new. That is why the Cummins parts catalogue on this site is the deepest we hold, and why a used Cummins and a new VOLTKA can share filters, service intervals and know-how.',
    ],
    maker: {
      title: 'Cummins, the engine behind VOLTKA',
      paras: [
        'Cummins is an American diesel engine maker. Its engines run generator sets built by Cummins itself and by many other assemblers, which is why the same engine families turn up under different badges across Kenya.',
        'Buying used Cummins makes most sense when the budget will not stretch to new, or when a set is needed from stock. When the size you need is not in stock, the same engine comes new in a VOLTKA set, with published prices from 100 to 750 kVA.',
      ],
    },
    families: [
      { name: 'B series (4BT, 6BT, QSB)', text: 'Four- and six-cylinder engines found in the smaller and mid-size sets. The older mechanical versions are simple to keep running; the QSB versions are electronically governed.' },
      { name: 'C series (6CT, 6CTA)', text: 'The six-cylinder workhorse of mid-size standby and prime sets, mechanical in its older forms.' },
      { name: 'N and K series (NT855, KTA)', text: 'Large-bore engines in the bigger industrial sets. Heavy, long-lived and rebuildable, which matters when buying a set with many hours.' },
      { name: 'QS electronic families (QSL, QSM, QSX, QSK)', text: 'Electronically controlled engines with fault codes read from the controller. A used set of this kind should come with its fault history read and cleared.' },
    ],
    lookFor: [
      { title: 'Governing', text: 'On mechanical B and C series engines, a hunting speed or slow recovery under load points to the governor and fuel pump; on QS engines, read the stored fault codes before anything else.' },
      { title: 'Cooling', text: 'Radiator cores choked with dust and a tired water pump are the usual cause of overheating on sets that have stood in a dusty yard.' },
      { title: 'Turbocharger', text: 'Shaft play and oil on the compressor side of the turbo are quick checks that say a lot about how the engine was run.' },
      { title: 'The rest of the set', text: 'The alternator, controller and canopy were often made by someone other than Cummins, so judge each on its own condition.' },
    ],
    faultLinks: [
      { href: '/faults/cummins-111', label: 'Cummins fault 111' },
      { href: '/faults/cummins-115', label: 'Cummins fault 115' },
      { href: '/repair-centre/fault-codes/j1939-spn-fmi-explained', label: 'J1939 SPN and FMI codes explained' },
    ],
    photos: [
      { src: '/images/used-stock/u09-cummins-1.webp', alt: 'Used Cummins canopied generator set in the EmersonEIMS yard', caption: 'Used Cummins canopied set on our stock list (EIMS-U-08), photographed November 2026' },
      { src: '/images/voltka/voltka-cummins-engine-open-canopy.webp', alt: 'Cummins engine inside an opened VOLTKA canopy', caption: 'The Cummins engine inside a new VOLTKA set' },
      { src: '/images/enhanced/KIVUKONI SCHOOL CUMMINS GENERATOR -4K-CINEMATIC.jpg', alt: 'Cummins generator installed at Kivukoni International School', caption: 'Cummins set at Kivukoni International School, a site we serve' },
    ],
    faqs: [
      { q: 'Do you sell new Cummins generators?', a: 'New sets on Cummins engines, yes: that is VOLTKA, the only make we sell new. Cummins-badged sets we sell used, after inspection, with a two-year warranty.' },
      { q: 'Are parts for a used Cummins easy to find?', a: 'For the common families, yes. Our catalogue lists parts by engine with the manufacturer part number and fitment, and Cummins is the make we hold the most for, because VOLTKA uses it.' },
      { q: 'What does a Cummins fault code on the controller mean?', a: 'On electronic Cummins engines the controller shows a fault code. Our fault-code pages explain the common ones, their causes and the checks to make before calling an engineer.' },
      { q: 'Can you service a Cummins set you did not sell?', a: 'Yes. We service and repair every make, with mobile workshops covering all 47 counties, and repairs carry a six-month warranty.' },
    ],
    serviceHref: '/brands/cummins',
    familiesLead: 'From compact B-series sets to the big K-series machines, mechanical and electronic.',
    afterSales: 'A used Cummins from us carries the two-year warranty, with the cover for that unit on its invoice. Later repairs carry six months, and our mobile workshops service Cummins sets in every county.',
    ctaText: 'Tell us the kVA and the site. If no used Cummins fits, the same engine comes new in a VOLTKA set.',
  },

  perkins: {
    slug: 'perkins',
    name: 'Perkins',
    engineMake: 'Perkins',
    stockMakes: ['FG Wilson'],
    h1: 'Used Perkins generators in Kenya',
    intro: [
      'Used Perkins-engined generator sets, most often FG Wilson, sold one inspected unit at a time with a two-year warranty, and servicing, repairs and parts for the Perkins set you already run.',
      'We do not sell new Perkins sets. New, we sell VOLTKA only; Perkins we sell used, and we service every make.',
    ],
    maker: {
      title: 'Perkins builds the engine, not the generator',
      paras: [
        'Perkins is a British diesel engine maker and part of the Caterpillar group. It supplies engines to generator assemblers, so a "Perkins generator" is a set built around a Perkins engine, very often by FG Wilson, and sometimes by Olympian or a local assembler.',
        'That matters when buying used: the engine, the alternator and the controller may come from three different makers, and the rating plate on the set, not the engine badge, says what the set was built to deliver.',
      ],
    },
    families: [
      { name: '400 Series', text: 'Small two-, three- and four-cylinder engines in compact standby sets for homes, shops and small offices.' },
      { name: '1000 and 1100 Series', text: 'Four- and six-cylinder engines (1103, 1104, 1106 and the older 1000 Series) in the mid-size sets most common in Kenyan offices, schools and hotels.' },
      { name: '2000 Series', text: 'Large six-cylinder engines (2206, 2506) in big commercial and industrial sets.' },
      { name: '4000 Series', text: 'Very large engines (4006, 4008, 4012, 4016) for industrial and utility-scale power, rebuildable over a long life.' },
    ],
    lookFor: [
      { title: 'Which Perkins is it?', text: 'The engine plate gives the model and serial number. It decides which parts fit, so check it against the set\'s paperwork before agreeing a price.' },
      { title: 'Fuel system', text: 'Injectors and the fuel lift pump suffer most from dirty diesel. Hard starting and smoke once warm are the signs.' },
      { title: 'Cooling and belts', text: 'Water pump seals, hoses and the fan belt are cheap parts that cause expensive overheating when ignored.' },
      { title: 'Shutdown history', text: 'Ask whether the set has shut down on low oil pressure or high temperature, and why. Our Perkins fault pages explain each code.' },
    ],
    faultLinks: [
      { href: '/faults/perkins-100', label: 'Perkins 100: low oil pressure' },
      { href: '/faults/perkins-110', label: 'Perkins 110: high coolant temperature' },
      { href: '/faults/perkins-190', label: 'Perkins 190: engine overspeed' },
      { href: '/faults/perkins-94', label: 'Perkins 94: low fuel pressure' },
    ],
    photos: [
      { src: '/images/used-stock/u07-fg-wilson-perkins-1.webp', alt: 'Used FG Wilson generator set with a Perkins engine', caption: 'Used FG Wilson, Perkins-powered (EIMS-U-06), photographed November 2026' },
      { src: '/images/used-stock/u08-fg-wilson-perkins-1.webp', alt: 'Compact used FG Wilson generator set with a Perkins engine', caption: 'Used FG Wilson, Perkins-powered, compact (EIMS-U-07)' },
      { src: '/images/enhanced/ST AUSTINS ACADEMY 50KVA PERKINS ENGINE-4K-CINEMATIC.jpg', alt: 'Perkins-engined 50 kVA generator at St. Austins Academy, Nairobi', caption: 'A Perkins-engined 50 kVA set at St. Austins Academy, Nairobi, a site we serve' },
    ],
    faqs: [
      { q: 'Do you sell new Perkins generators?', a: 'No. VOLTKA is the only make we sell new. Perkins-engined sets we sell used, after inspection, with a two-year warranty, and we service and repair them.' },
      { q: 'Is an FG Wilson generator a Perkins?', a: 'Most FG Wilson sets in Kenya run Perkins engines, with an alternator and controller from other makers. The engine plate and the set\'s rating plate say exactly what you have.' },
      { q: 'Can you get parts for an older Perkins?', a: 'For the common 400, 1000 and 1100 Series engines, yes. Our parts catalogue lists them by engine model with part numbers and fitment.' },
      { q: 'My Perkins shuts down and shows a code. What does it mean?', a: 'Our fault pages explain the common Perkins codes, such as 100 for low oil pressure and 110 for high coolant temperature, with causes and checks. If it keeps happening, call us before restarting it.' },
    ],
    serviceHref: '/brands/perkins',
    familiesLead: 'Engine series from the 400 up to the 4000, each found in a different class of set.',
    afterSales: 'A used Perkins or FG Wilson set from us carries the two-year warranty, its cover written on the invoice. We service Perkins engines we did not sell, and repairs carry six months.',
    ctaText: 'Send the size you need, or a photo of your Perkins engine plate if you need parts or a repair.',
  },

  caterpillar: {
    slug: 'caterpillar',
    name: 'Caterpillar',
    engineMake: 'Caterpillar',
    stockMakes: ['Olympian (Caterpillar)'],
    h1: 'Used Caterpillar and Olympian generators in Kenya',
    intro: [
      'Used Caterpillar-family generator sets, including Olympian, sold one inspected unit at a time with a two-year warranty, and servicing, repairs and parts for the Cat set you already run.',
      'We do not sell new Caterpillar sets. New, we sell VOLTKA only; Caterpillar and Olympian sets we sell used, and we service every make.',
    ],
    maker: {
      title: 'Caterpillar and its Olympian sets',
      paras: [
        'Caterpillar builds both engines and complete generator sets. Olympian was the Caterpillar name for its smaller sets, the GEP models, many of them Perkins-engined and built in the United Kingdom, and they are still common in Kenya.',
        'The Olympian GEP110-4 on our stock list shows how to read one: its rating plate gives 100 kVA prime and 110 kVA standby, 415/240 V, three-phase, 50 Hz, made in 2011. Compare prime with prime when you weigh it against another set.',
      ],
    },
    families: [
      { name: 'Olympian GEP sets', text: 'Smaller and mid-size Caterpillar-family sets, often Perkins-engined, found in offices, schools and commercial buildings.' },
      { name: 'C-series engines (C4.4, C6.6, C9, C13, C15, C18)', text: 'Electronically governed engines in Cat sets from mid-size to large, with fault codes read from the controller.' },
      { name: '3400 Series (3406, 3412)', text: 'Large older engines in heavy industrial sets; long-lived and rebuildable.' },
      { name: '3500 Series (3508, 3512, 3516)', text: 'The largest Cat engines, in sets for mines, factories and utilities, where crane access and plinth design matter as much as the engine.' },
    ],
    lookFor: [
      { title: 'Rating plate first', text: 'Olympian and Cat sets carry clear plates. Prime and standby ratings, voltage and year on the plate should match the paperwork and the alternator inside.' },
      { title: 'Electronic engines', text: 'On C-series engines, read the stored fault codes and the engine hours from the controller, not only from the panel meter.' },
      { title: 'Big sets, big logistics', text: 'For 3400 and 3500 series sets, plan the crane, access road and plinth before buying: moving them costs real money.' },
      { title: 'Alternator', text: 'Check insulation resistance and the AVR. A damp or tired alternator on a good engine is a repair, not a reason to walk away.' },
    ],
    faultLinks: [
      { href: '/repair-centre/fault-codes/j1939-spn-fmi-explained', label: 'J1939 SPN and FMI codes explained' },
      { href: '/faults/spn-100', label: 'SPN 100: engine oil pressure' },
      { href: '/faults/spn-110', label: 'SPN 110: coolant temperature' },
    ],
    photos: [
      { src: '/images/used-stock/u01-olympian-gep110-4-1.webp', alt: 'Used Olympian GEP110-4 canopied generator', caption: 'Used Olympian GEP110-4, 100 kVA prime (EIMS-U-01), photographed November 2026' },
      { src: '/images/used-stock/u03-olympian-1.webp', alt: 'Used Olympian canopied generator set', caption: 'Used Olympian canopied set (EIMS-U-03)' },
      { src: '/images/enhanced/BIGOT CATERPILLAR 30KVA-4K-CINEMATIC.jpg', alt: 'Caterpillar 30 kVA generator at Bigot Flowers, Naivasha', caption: 'A Caterpillar 30 kVA set at Bigot Flowers, Naivasha, a site we serve' },
    ],
    faqs: [
      { q: 'Do you sell new Caterpillar generators?', a: 'No. VOLTKA is the only make we sell new. Caterpillar and Olympian sets we sell used, after inspection, with a two-year warranty, and we service and repair them.' },
      { q: 'Is an Olympian generator a Caterpillar?', a: 'Yes. Olympian was the Caterpillar name for its smaller GEP sets, many of them Perkins-engined. Parts for them are found through the engine model on the engine plate.' },
      { q: 'What do the codes on a Cat controller mean?', a: 'Electronic Cat engines report faults as J1939 SPN and FMI numbers. Our guide explains how to read them, and our fault pages cover the common ones such as oil pressure and coolant temperature.' },
      { q: 'Can you move and install a large Cat set?', a: 'Yes. Delivery, crane work, plinth, exhaust, cabling and changeover are quoted per site, anywhere in Kenya, on one written quotation.' },
    ],
    serviceHref: '/brands/caterpillar',
    familiesLead: 'Olympian GEP sets at the small end, C-series and 3400 and 3500 engines above them.',
    afterSales: 'A used Olympian or Cat set from us carries the two-year warranty, with the cover for that unit on its invoice. Cat sets we did not sell are serviced too, and repairs carry six months.',
    ctaText: 'Tell us the size and the site, or ask about the Olympian units on the list by stock number.',
  },

  'volvo-penta': {
    slug: 'volvo-penta',
    name: 'Volvo Penta',
    stockMakes: [],
    h1: 'Used Volvo Penta generators in Kenya',
    intro: [
      'Used Volvo Penta-engined generator sets when we have them in stock, sold one inspected unit at a time with a two-year warranty, and servicing, overhauls and repairs for the Volvo Penta set you already run.',
      'We do not sell new Volvo Penta sets. New, we sell VOLTKA only; Volvo Penta sets we sell used, and we service every make.',
    ],
    maker: {
      title: 'Volvo Penta engines, other makers\' sets',
      paras: [
        'Volvo Penta is the Swedish engine maker within the Volvo Group. Like Perkins, it supplies engines to generator assemblers, so a Volvo Penta set carries an alternator, controller and canopy from other makers.',
        'Its generator engines are electronically governed, with an engine control unit that stores fault codes. A used set should come with those codes read and its service history known.',
      ],
    },
    families: [
      { name: 'TAD five- and seven-litre engines', text: 'Four- and six-cylinder engines in the smaller and mid-size sets used for commercial standby.' },
      { name: 'TAD thirteen- and sixteen-litre engines', text: 'Large six-cylinder engines in industrial sets, where fuel economy over long running hours is the reason they were chosen.' },
      { name: 'Older TWD engines', text: 'Earlier generations still found in service. Parts are by engine serial number, so check the engine plate before buying.' },
    ],
    lookFor: [
      { title: 'Electronics', text: 'The engine control unit, its wiring and sensors. Read the fault memory: a clean set with a long list of stored faults deserves questions.' },
      { title: 'Cylinder heads', text: 'Heads that have overheated show it in coolant loss and gasket leaks. We overhaul Volvo heads in our own workshop.' },
      { title: 'Cooling', text: 'Radiator condition and coolant quality; these engines run hot when the radiator is choked.' },
      { title: 'Parts by serial number', text: 'Volvo Penta parts are matched to the engine serial number, so record it on the first visit.' },
    ],
    faultLinks: [
      { href: '/repair-centre/fault-codes/j1939-spn-fmi-explained', label: 'J1939 SPN and FMI codes explained' },
      { href: '/repair-centre/engine-systems', label: 'Engine systems repair guide' },
      { href: '/generators/workshop-services', label: 'Workshop overhauls and rebuilds' },
    ],
    photos: [
      { src: '/images/desktop/overhaul/volvo-head-overhaul.jpg', alt: 'Volvo cylinder head being overhauled in the EmersonEIMS workshop', caption: 'A Volvo cylinder head overhaul in our workshop' },
      { src: '/images/desktop/overhaul/engine-liner-overhaul.jpg', alt: 'Diesel engine liner overhaul in the EmersonEIMS workshop', caption: 'Liner work during an engine overhaul in our workshop' },
    ],
    faqs: [
      { q: 'Do you sell new Volvo Penta generators?', a: 'No. VOLTKA is the only make we sell new. Volvo Penta sets we sell used when they are in stock, after inspection, with a two-year warranty, and we service and overhaul them.' },
      { q: 'Do you have a used Volvo Penta set now?', a: 'Used stock changes from week to week. Ask for the current list; if there is no Volvo Penta on it, we will tell you what is available in your size.' },
      { q: 'Can you overhaul a Volvo Penta engine?', a: 'Yes. Cylinder heads, liners and complete engine overhauls are done in our own workshop, and repairs carry a six-month warranty.' },
      { q: 'How are parts found for a Volvo Penta?', a: 'By the engine serial number on the engine plate. Send us a photo of the plate and we will identify the parts.' },
    ],
    serviceHref: '/brands/volvo-penta',
    familiesLead: 'TAD engines from five to sixteen litres, and the older TWD generation.',
    afterSales: 'A used Volvo Penta set from us carries the two-year warranty. Overhauls and repairs in our workshop carry six months.',
    ctaText: 'Ask whether a Volvo Penta set is in stock, or book an overhaul for the one you run.',
  },
};
