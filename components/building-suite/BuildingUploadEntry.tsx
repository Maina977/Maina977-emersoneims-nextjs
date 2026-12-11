/**
 * Building Suite upload entry (owner request 2026-12-07): two honest routes for a drawing, sketch or photo.
 * 1. Measure it yourself in the take-off workbench (/solutions/building/takeoff): PDF (vector, scanned,
 *    multi-page), DXF, PNG, JPG, WebP or TIFF, or quantities imported from IFC and CSV/Excel/Word schedules;
 *    calibrated with two known dimensions, quantities linked to a priced BOQ and exported to Excel (format list
 *    updated 2026-12-11 to match DRAWING_ACCEPT in components/qs/TakeoffWorkbench.tsx).
 * 2. Send any file (DWG, PDF, photos of the house or plot, sketches, BOQs) to an engineer for a quotation or
 *    design notes. Files go by WhatsApp or email; nothing is uploaded to this website's servers.
 */
import Link from 'next/link';
import { CONTACT, getWhatsAppUrl } from '@/lib/constants/contact';

const WA = getWhatsAppUrl(CONTACT.PRIMARY_WHATSAPP, 'Hello EmersonEIMS, I am sending a building drawing / photo for a quotation or design review.');
const MAIL = `mailto:${CONTACT.PRIMARY_EMAIL}?subject=${encodeURIComponent('Building drawing / photo for quotation or design review')}`;

export default function BuildingUploadEntry() {
  return (
    <section id="upload-drawing" aria-labelledby="upload-drawing-title" className="max-w-5xl mx-auto px-4 pt-10">
      <h2 id="upload-drawing-title" className="text-2xl font-bold text-white mb-4">Have a Drawing, Sketch or Photo?</h2>
      <div className="grid md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-sky-500/50 bg-slate-900/60 p-5">
          <h3 className="text-lg font-semibold text-sky-200 mb-2">Measure it yourself: take-off and BOQ</h3>
          <p className="text-sm text-slate-300 mb-3">
            Open a PDF drawing (vector, scanned or multi-page), a DXF, or a PNG, JPG, WebP or TIFF image, or import
            quantities from an IFC model or a CSV, Excel or Word schedule. Scanned sheets can be straightened and their
            title block read. Set the scale from two known dimensions, measure lengths, areas and counts on the
            drawing, link them to bill items, price them with dated rates and export the BOQ to Excel. DWG files
            need saving as DXF or PDF first. The file stays in your browser.
          </p>
          <Link href="/solutions/building/takeoff" className="inline-block rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400">
            Open the take-off workbench
          </Link>
        </div>
        <div className="rounded-xl border border-amber-500/50 bg-slate-900/60 p-5">
          <h3 className="text-lg font-semibold text-amber-200 mb-2">Send any file for a quotation or design review</h3>
          <p className="text-sm text-slate-300 mb-3">
            Send drawings (DWG, PDF), photos of the house or plot, hand sketches or an existing BOQ. An engineer
            reviews them and replies with a quotation, or with the measurements and details still needed.
            Cost and timing are confirmed with you before any work starts.
          </p>
          <div className="flex flex-wrap gap-2">
            <a href={WA} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400">Send on WhatsApp</a>
            <a href={MAIL} className="rounded-lg border border-slate-500 px-4 py-2 text-sm text-slate-200 hover:bg-slate-800">Send by email</a>
          </div>
        </div>
      </div>
    </section>
  );
}
