# Retired client pages (6 December 2026)

These files were the route pages for three generator URLs. On 6 December 2026 each route got a server-rendered page, so the content is in the HTML that crawlers and AI assistants receive. The files are kept here (moved with `git mv`, not deleted) so the history and the wording can be compared.

| Former route file | Kept as | Why it was replaced |
|---|---|---|
| app/generators/systems/page.tsx | GeneratorSystemsExplorer.tsx | Client tabs rendered only the system a visitor clicked. A crawler got 105 words. Its data now lives in `lib/generators/generatorSystems.ts`, and the server page renders all eight systems. |
| app/generators/rental/page.tsx | RentalPageClient.tsx | See the claims table below. |
| app/generators/leasing/page.tsx | LeasingPageClient.tsx | See the claims table below. |

## Claims not carried over: no owner confirmation or source exists

| File | Claim | Why it was dropped |
|---|---|---|
| Rental | Daily, weekly and monthly KSh ranges for each size class (for example "KSh 5,000 - 15,000" a day) | No owner-confirmed rental rate and no cited market source. Rates are now "quoted when you book". |
| Rental | Model lists with brands, dB, weights and dimensions for each size (for example "7.5 kVA Silent, Kipor/Lister, 65 dB, 180 kg") | No fleet record supports these units or figures. |
| Rental | Deposit of "1 month rent or 30% of equipment value", and payment by M-Pesa or cheque | Not owner-confirmed. M-Pesa checkout is not active on the site. Terms are now "set in the rental agreement". |
| Leasing | "Monthly from" KES figures and "available" unit counts for each size band (for example 20–30 kVA from 35,000 a month, 12 available) | No owner-confirmed lease rate and no fleet count. |
| Leasing | Plan discounts of 5/10/15/20% | Not owner-confirmed. |
| Leasing | "Tax Benefits" card | This is tax advice. It is not a company fact. |

Still stated, because these are already published in the routes' own metadata (owner-visible titles) and are not prices:
- rental from 7.5 kVA to 2 MVA, in all 47 counties;
- leasing terms from 3 months up to lease-to-own, with maintenance included.
