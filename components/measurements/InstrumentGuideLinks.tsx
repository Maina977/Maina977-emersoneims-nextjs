import Link from 'next/link';
import { instrumentLinksFor } from '@/lib/measurements/instrumentLinks';

/**
 * Under a repair-guide step's instrument name, links to the measurement guide
 * for each instrument it names. Renders nothing when no guide matches. The
 * guide's own instrument text is shown unchanged by the caller.
 */
export default function InstrumentGuideLinks({ instrument }: { instrument: string }) {
  const links = instrumentLinksFor(instrument);
  if (!links.length) return null;
  return (
    <span className="block mt-1 text-xs">
      <span className="text-slate-500">{'How to measure: '}</span>
      {links.map((l, i) => (
        <span key={l.slug}>
          {i > 0 ? <span className="text-slate-600">{' · '}</span> : null}
          <Link href={l.href} className="text-cyan-400 hover:underline">{l.label}</Link>
        </span>
      ))}
    </span>
  );
}
