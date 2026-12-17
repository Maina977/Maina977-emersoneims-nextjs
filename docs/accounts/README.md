# EmersonEIMS accounts (Report B)

Secure accounts, organisations, organisation-isolated project storage, revision history, verified professional approvals, audit trails, and backup and recovery for the four engineering tools.

**Status: production from r48 (owner, 2026-12-17: "SWITCH IT ON"), once the owner has set up the production database and settings ([production-setup.md](production-setup.md)).**
- The feature is off unless `ACCOUNTS_ENABLED` is exactly `true`.
- Production (r48, owner 2026-12-17): on only with the flag AND its own accounts database marked `production` (`lib/accounts/identity.ts`); a preview runs only on a database marked `preview`. See production-setup.md.
- Approvals happen only after a registry administrator has verified the approver: a professional reviewer (EBK, BORAQS and others), or an **EmersonEIMS company approver** (body `EMERSONEIMS`), whose approval of a submitted document prints "APPROVED FOR ISSUE BY EMERSONEIMS" with the approver's name and date, never as a certification or a registration number.
- Client flow: sign in → save the document from the tool → submit it to EmersonEIMS → EmersonEIMS approves or records why not (fresh authenticator code) → the client downloads the approved document. Any later change is a new revision, which needs approval again.

| Document | For |
|---|---|
| [architecture.md](architecture.md) | Engineers: components, data model, request flow |
| [security.md](security.md) | Engineers and reviewers: threat model, controls, test map, residual risks |
| [operations.md](operations.md) | Operators: configuration, migrations, keys, monitoring, incidents |
| [backup-and-recovery.md](backup-and-recovery.md) | Operators: backups, restore drill, recovery after a restore |
| [data-handling-procedures.md](data-handling-procedures.md) | Operators: deletion, retention, purge job, data requests |
| [preview-setup.md](preview-setup.md) | **Owner**: setting up the free preview database and settings |
| [production-setup.md](production-setup.md) | **Owner**: switching accounts on in production (r48) |
| [legacy-record-count.md](legacy-record-count.md) | **Owner or administrator**: a counts-only check of older Generator Oracle tables |

## What it is not

- **Not a certification system.** "Verified reviewer" means a registry administrator recorded an identity and registration check. The software cannot itself confirm a professional registration.
- **Not validated engineering.** An approval records that a verified reviewer approved an exact document revision. It says nothing about the accuracy of the tools' calculations, which still needs independent engineering validation.
