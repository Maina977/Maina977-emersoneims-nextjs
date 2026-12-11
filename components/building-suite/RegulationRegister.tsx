/** Server-rendered register of the regulations and standards the Building Suite relies on (2026-12-11). */
import { CLAIM_REGISTER, CLAIM_REGISTER_VERSION } from '@/lib/buildingSuitePro/claimRegister';

export default function RegulationRegister() {
  return (
    <section aria-labelledby="reg-register-heading" className="mx-auto max-w-6xl px-4 py-10 text-slate-200">
      <h2 id="reg-register-heading" className="text-2xl font-bold text-white">Regulations and standards these tools rely on</h2>
      <p className="mt-2 max-w-3xl text-sm text-slate-300">
        Each instrument the Building Suite uses, who issues it, the edition used, what we checked and when, and whether it binds
        or advises. A regulation binds everyone; a planning guideline advises; a design standard binds only where your contract
        or the approving authority adopts it. Your county and the authority named decide in the end.
      </p>
      <div className="mt-4 overflow-x-auto" role="region" aria-label="Regulation register, scrolls sideways" tabIndex={0}>
        <table className="w-full min-w-[56rem] text-left text-xs">
          <caption className="sr-only">Regulations and standards used by the Building Suite</caption>
          <thead className="text-slate-400">
            <tr><th scope="col" className="py-2 pr-3">Instrument</th><th scope="col" className="pr-3">Authority</th><th scope="col" className="pr-3">Edition used</th><th scope="col" className="pr-3">What we checked</th><th scope="col" className="pr-3">Binding?</th><th scope="col">Used for</th></tr>
          </thead>
          <tbody>
            {CLAIM_REGISTER.map((r) => (
              <tr key={r.instrument} className="border-t border-slate-800 align-top">
                <th scope="row" className="py-2 pr-3 font-semibold text-white">{r.instrument}<span className="block font-normal text-slate-500">{r.module}</span></th>
                <td className="pr-3">{r.authority}</td><td className="pr-3">{r.edition}</td><td className="pr-3">{r.verified}</td>
                <td className="pr-3">{r.binding}</td><td>{r.usedFor}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[11px] text-slate-500">{CLAIM_REGISTER_VERSION}</p>
    </section>
  );
}
