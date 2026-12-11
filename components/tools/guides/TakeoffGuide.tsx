/*
 * Measured take-off and BOQ guide, /solutions/building/takeoff (2026-12-06). Server-rendered.
 *
 * Facts from components/qs/TakeoffWorkbench.tsx and lib/qs (takeoff, trades, mep, rateBuildUp,
 * boq, tenders, export, pdfReport, project). The route is noindex and not in the sitemap; this
 * guide does not change that, it only gives the page real content and an h1.
 */
import Link from 'next/link';
import { GuideCards, GuideFaqs, GuideList, GuideSection, GuideSteps, type GuideFaq } from './GuideBlocks';

/** Short introduction under the page's h1, above the workbench. */
export function TakeoffIntro() {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 text-slate-300">
      <h1 className="text-3xl font-bold text-white">Measured Take-off and BOQ</h1>
      <p className="mt-3 max-w-3xl leading-relaxed">
        Measure quantities on a scaled drawing, link them to bill items and price them with dated rates. Every
        quantity comes from points you measure on the drawing, never from a description, and everything stays in your
        browser. A guide to the method follows the workbench.
      </p>
    </div>
  );
}

const FAQS: GuideFaq[] = [
  {
    q: 'Is this a quotation from EmersonEIMS?',
    a: 'No. The bill is priced with the rates you enter. Indicative rates are dated public reference prices, not our selling prices, and every export is marked as a draft or a preliminary budget.',
  },
  {
    q: 'Where is my work stored?',
    a: 'In your browser and in files you download. A draft is autosaved in this browser, keyed to the drawing, and Save project downloads a file you can open again later. Nothing is stored on our servers and there are no accounts.',
  },
  {
    q: 'Can it read quantities from a scanned drawing?',
    a: 'It measures on scanned PDFs and images as well as vector PDFs, once you calibrate the sheet. A crooked or photographed scan can be straightened, trimmed, corrected for perspective or cleaned up (uneven lighting evened out, then black and white) first. Read text proposes the title block fields (drawing number, scale, revision) for you to check; it never reads dimensions or quantities, which always come from points you measure.',
  },
  {
    q: 'Which measurement rules does it follow?',
    a: 'You choose the rules that apply, such as when openings are deducted. The trade and services lines follow the general approach of RICS NRM2 and SMM7: services runs by length, components counted. No clause numbers are claimed.',
  },
];

export default function TakeoffGuide() {
  return (
    <div className="bg-black text-gray-300">
      <GuideSection
        id="about"
        eyebrow="About the workbench"
        title="What the take-off workbench does"
        lead="A quantity surveying workbench for builders, quantity surveyors and engineers. Open a drawing, calibrate it, measure, and turn the measurements into a bill of quantities you can check line by line."
      >
        <GuideCards
          items={[
            { title: 'Drawings', text: 'Vector, scanned and multi-page PDFs, DXF files, and PNG, JPG, WebP and TIFF images; quantities can also be imported from IFC models and CSV, Excel or Word schedules. DWG files need saving as DXF or PDF first. Points are stored in the drawing’s own coordinates, so zooming or rotating the view never changes a measurement, and each one records the file’s fingerprint (SHA-256) and page.' },
            { title: 'Calibration', text: 'Each sheet is calibrated from two known dimensions, ideally one horizontal and one vertical. If they disagree by more than 1 %, the sheet is refused, because the drawing may be distorted or a dimension wrong.' },
            { title: 'Measurement', text: 'Lengths, areas, counts and volumes, with holes deducted from areas. On vector PDFs, clicks snap to the drawing’s own endpoints, intersections and lines. Each measurement keeps its label, sheet and points.' },
            { title: 'Trades', text: 'Walling and mortar, plaster and render with reveals, roofing (slope area, sheets, ridge), floor and ceiling finishes and skirting, screed, tiling, strip foundations, earthworks, concrete and formwork, lintels, reinforcement bar schedules in kg, painting, drainage, external works, and door and window schedules. Each line shows its formula and inputs.' },
            { title: 'Electrical and plumbing', text: 'Points, accessories, fixtures and boards are counted; cable, conduit and pipe runs are measured along the run, with drops and allowances entered separately. Rows with nothing measured are flagged, not guessed.' },
            { title: 'Rates and tenders', text: 'Unit-rate build-ups from materials (with waste), labour, plant, transport and overheads and profit. Each price is marked verified, indicative or unverified. Tenderers’ rates can be compared item by item, with arithmetic errors flagged.' },
            { title: 'Element recognition', text: 'Find elements proposes walls (two parallel faces, or a filled band on a scan), openings in them, rooms, columns, door and window marks and named symbols, each with a status: clear match, check or unclear. You correct, exclude or confirm each one on the drawing; only confirmed elements become measurements.' },
            { title: 'Pricing register', text: 'Your own price records, each with its source, date and location. Each record shows the bill items that use it, and records older than an age you set are flagged.' },
            { title: 'Contract and procurement', text: 'Provisional and prime cost sums, VAT, variations, interim valuations with retention, and a draft closing statement. Material lists with pack sizes and lead times, purchase orders, deliveries, stock and reorders, planned against actual cost, cash flow, and what a drawing revision changes.' },
          ]}
        />
      </GuideSection>

      <GuideSection id="how" eyebrow="Step by step" title="How to use it" tone="raised">
        <GuideSteps
          steps={[
            ['Open the drawing', 'Load the PDF or image of the plan, section or elevation you are measuring. Use the page selector for multi-page sets.'],
            ['Calibrate the sheet', 'Click the ends of two dimensions you know, one in each direction, and type their real lengths. Repeat for every sheet, since each may have its own scale.'],
            ['Measure and label', 'Pick length, area, count or volume and click on the drawing. Deduct openings with the hole tool. Give every measurement a name you will recognise in the bill.'],
            ['Build the bill', 'Link measurements to bill items, or use the trade forms with parameters read off the drawings. State the source of each parameter, such as a section and revision.'],
            ['Price it', 'Enter a rate with its source, date and location, or build one up from resources. Add preliminaries, contingency, overheads and profit, and VAT, as the job needs.'],
            ['Export and save', 'Export to Excel (amounts are live formulas) or a PDF report, and save the project file. An incomplete bill is exported clearly marked as incomplete, without a total.'],
          ]}
        />
      </GuideSection>

      <GuideSection id="method" eyebrow="Method" title="How the numbers are worked out">
        <GuideList
          items={[
            'Scale: metres per drawing unit from each reference dimension; the two must agree within 1 %.',
            'Quantities: lengths along the measured points, areas from the outline less any holes, counts as clicked, volumes from area and a stated depth.',
            'Amounts: quantity × rate, rounded to the cent; subtotals and totals are the sums, exactly as the Excel formulas compute them.',
            'Built-up rate: materials × (1 + waste %) + labour hours × rate + plant hours × rate + transport, then overheads and profit on the net rate.',
            'Price status: one indicative input makes the whole rate indicative; an unpriced item reads “rate required” and keeps the bill from having a total.',
            'Wastage is added only when you state it, with its source, and is shown on its own line.',
          ]}
        />
      </GuideSection>

      <GuideSection id="limits" eyebrow="Limits" title="What it does not do" tone="raised">
        <GuideList
          warn
          items={[
            'It does not certify anything: no reviewer is signed in, so exports are drafts.',
            'It does not invent quantities from a description or a floor area. If something is not measured, it is not in the bill.',
            'It does not supply EmersonEIMS prices. For a firm price on electrical, plumbing, solar or generator work, ask us for a quotation after a site visit.',
            'Reinforcement is not derived from the concrete volume: it is scheduled from the bar marks on the structural drawings, because it depends on the structural design.',
            'Element recognition only proposes. It finds walls drawn as two parallel lines or as filled bands (on scans, only horizontal and vertical ones), room areas only where a closed outline surrounds the room name (as in many DXF files), and counts only what is marked or drawn as a named block. Anything it misses, you measure by hand.',
            'Read text proposes title block fields only. It is never used as a measurement, and every proposal is checked and confirmed by you.',
            'Everything runs in your browser, so very large files are refused rather than risk crashing the tab: drawings over 200 MB, TIFF scans over 120 million pixels, and scan corrections on sheets over 50 megapixels. A DXF is read up to its first 400,000 line segments, with a warning. Drawings over 15 MB are saved in the project by their fingerprint, not embedded, so keep the drawing file.',
          ]}
        />
        <p className="mt-6 text-sm text-gray-300">
          The design calculators are in the <Link href="/solutions/building" className="text-amber-300 underline">Building Suite</Link>.
          For a quotation on <Link href="/services/distribution-boards" className="text-amber-300 underline">distribution boards</Link>,{' '}
          <Link href="/services/plumbing" className="text-amber-300 underline">plumbing</Link> or{' '}
          <Link href="/fabrication" className="text-amber-300 underline">steel fabrication</Link>,{' '}
          <Link href="/contact" className="text-amber-300 underline">contact us</Link> or call +254 768 860 665.
        </p>
      </GuideSection>

      <GuideFaqs id="faq" title="Questions about the take-off workbench" faqs={FAQS} />
    </div>
  );
}
