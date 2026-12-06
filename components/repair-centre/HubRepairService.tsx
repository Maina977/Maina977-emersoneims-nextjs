import Link from 'next/link';
import type { HubService } from '@/lib/repair-centre/hubService';
import { CONTACT, getWhatsAppUrl } from '@/lib/constants/contact';

/*
 * The "we repair it for you" section on the inverter and UPS hubs (2026-12-06).
 * Server component: every word is in the server HTML. Data and claim rules live
 * in lib/repair-centre/hubService.ts; this file only lays them out.
 */
const PHONE_DISPLAY = '+254 768 860 665';

export default function HubRepairService({ service }: { service: HubService }) {
  const wa = getWhatsAppUrl(CONTACT.PRIMARY_WHATSAPP, service.whatsappMessage);
  return (
    <section
      aria-labelledby="hub-repair-service"
      className="mt-10 rounded-2xl border border-cyan-500/30 bg-slate-900/60 p-6 md:p-8"
    >
      <h2 id="hub-repair-service" className="text-2xl font-bold text-white">{service.heading}</h2>
      <p className="mt-3 text-slate-300 leading-relaxed">{service.lead}</p>

      <div className="mt-5 flex flex-wrap gap-3">
        <a
          href={`tel:${CONTACT.PRIMARY_PHONE_INTL}`}
          className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-semibold"
        >
          Call {PHONE_DISPLAY}
        </a>
        <a
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          className="px-5 py-2.5 rounded-lg border border-emerald-500/60 text-emerald-300 hover:bg-emerald-500/10 transition-colors font-semibold"
        >
          WhatsApp us
        </a>
        <Link
          href="/contact"
          className="px-5 py-2.5 rounded-lg border border-slate-600 text-slate-300 hover:border-cyan-500 transition-colors"
        >
          Send a message
        </Link>
      </div>

      <h3 className="mt-8 text-lg font-bold text-white">What we repair</h3>
      <ul className="mt-3 space-y-2">
        {service.weRepair.map((item) => (
          <li key={item} className="flex gap-3 text-slate-300">
            <span className="text-cyan-400 mt-1.5 shrink-0" aria-hidden="true">▪</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>

      <h3 className="mt-8 text-lg font-bold text-white">How a repair works</h3>
      <ol className="mt-3 space-y-3">
        {service.steps.map(([step, text], i) => (
          <li key={step} className="flex gap-4">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-cyan-500/20 text-sm font-bold text-cyan-300">
              {i + 1}
            </span>
            <p className="text-slate-300">
              <strong className="text-white">{step}.</strong> {text}
            </p>
          </li>
        ))}
      </ol>

      <h3 className="mt-8 text-lg font-bold text-white">What to tell us when you call</h3>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {service.tellUs.map((item) => (
          <li key={item} className="flex gap-3 text-sm text-slate-300">
            <span className="text-cyan-400 mt-1 shrink-0" aria-hidden="true">▪</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-slate-400">A photograph of the rating plate and of the display sent on WhatsApp saves time.</p>

      <h3 className="mt-8 text-lg font-bold text-white">When a repair is not worth it</h3>
      <p className="mt-2 text-slate-300 leading-relaxed">{service.limits}</p>

      <div className="mt-6 rounded-xl border border-amber-500/40 bg-amber-500/5 p-4">
        <h3 className="text-base font-bold text-amber-300">Safety first</h3>
        <p className="mt-1 text-sm text-slate-300 leading-relaxed">{service.safety}</p>
      </div>

      <h3 className="mt-8 text-lg font-bold text-white">Warranty</h3>
      <p className="mt-2 text-slate-300">
        {service.warranty}{' '}
        <Link href="/warranty" className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2">
          Warranty terms
        </Link>
      </p>

      <p className="mt-6 text-sm text-slate-400">
        EmersonEIMS, {CONTACT.ADDRESS.full}. Phone and WhatsApp {PHONE_DISPLAY}, email {CONTACT.PRIMARY_EMAIL}.
      </p>
    </section>
  );
}
