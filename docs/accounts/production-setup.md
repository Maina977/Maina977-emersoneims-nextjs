# Switching accounts on in production (r48)

For the owner. Owner's instruction, 17 Dec 2026: "SWITCH IT ON … A CLIENT CAN NOW SIGN IN … WE AS EMERSONEIMS APPROVE EVERYTHING".

Until every step below is done, the live site behaves exactly as it does today: `/accounts` answers 404 and every document stays DRAFT. Nothing here touches the website database (`neon-byzantine-river`).

The SQL files are generated from the code and dry-run before use. They are in `EmersonEIMS-proposals/accounts-production-2026-12-17/`:

| File | Run it in |
|---|---|
| `A-preview-upgrade-r48.sql` | Neon project **eims-accounts-preview** only (the test database) |
| `B-production-setup.sql` | the **new, empty** Neon project **eims-accounts-production** only |
| `C-check-schema.sql` | either; read-only |

## 1. Upgrade the preview test database (for the pre-release test)

1. Neon → project **eims-accounts-preview** → SQL Editor.
2. Paste the whole of `A-preview-upgrade-r48.sql` and click Run.
3. The last result must read `r48 upgrade done | preview`.

## 2. Create the production accounts database

1. Neon → **New project**:
   - name `eims-accounts-production`
   - region **AWS Europe Central 1 (Frankfurt)**
   - create it in Neon itself, **not** through Vercel → Storage → Connect, which once put the wrong database settings into production.
2. If **New project** is greyed out, the free plan's project limit is reached. Delete **eims-accounts-dr-test** first: it holds test data only. Never delete `neon-byzantine-river`.
3. In the new project open the SQL Editor, paste the whole of `B-production-setup.sql` and click Run. The last result must read `production accounts database ready | production`.
4. Paste `C-check-schema.sql` and click Run. Every row must say OK, and the last row must say `SCHEMA OK`.

## 3. Production settings that only you enter

In Vercel → project **my-app** → Settings → Environment Variables → Add. For each setting, tick **Production only** (untick Preview and Development) and switch **Sensitive** on.

| Name | Value |
|---|---|
| `ACCOUNTS_DATABASE_URL` | from Neon → eims-accounts-production → **Connect**: the connection string (it starts `postgresql://` and ends `sslmode=require`) |
| `ACCOUNTS_SMTP_URL` | **optional** (owner decision 2026-12-17: not set). Without it, account mail goes through the company mail server settings the contact form already uses (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`: the info@ mailbox), still shown as from `ACCOUNTS_MAIL_FROM`; if the server refuses that sender, the message is sent once from the mailbox address. To use the noreply mailbox's own login instead: `smtps://noreply%40emersoneims.com:PASSWORD@mail.emersoneims.com:465`, with the real mailbox password in place of PASSWORD |
| `ACCOUNTS_MAIL_FROM` | `EmersonEIMS <noreply@emersoneims.com>` (not secret; Sensitive may stay off) |

In the password, replace these characters wherever they appear:

| Character | Write it as |
|---|---|
| `@` | `%40` |
| `:` | `%3A` |
| `/` | `%2F` |
| `#` | `%23` |
| `?` | `%3F` |
| `%` | `%25` |

Do not send passwords or the connection string in chat.

## 4. Settings Claude adds (you confirm each one when prompted)

These are never displayed:

- `ACCOUNTS_SECRET_KEY` and `PROPOSAL_APPROVAL_SIGNING_KEY`: random, 48 characters.
- `ACCOUNTS_MAIL_MODE=smtp`.
- `ACCOUNTS_PUBLIC_ORIGIN=https://www.emersoneims.com`.
- `ACCOUNTS_BOOTSTRAP_REGISTRY_ADMIN=<your address>`.
- `ACCOUNTS_ENABLED=true`.

They take effect with the r48 deployment, after its checks pass.

## 5. After r48 is live: the first administrator and the approvers

1. **You** go to `https://www.emersoneims.com/accounts`:
   - create an account with the address named in `ACCOUNTS_BOOTSTRAP_REGISTRY_ADMIN`;
   - open the verification email;
   - set up the authenticator app;
   - save the recovery codes;
   - sign out, then sign in again with a code.

   You are now the registry administrator. This happens once only.
2. **Each EmersonEIMS approver** (for example Sally):
   - creates an account and sets up the authenticator app;
   - creates or joins the organisation "EmersonEIMS";
   - under Professional reviewers, registers with body **EmersonEIMS staff (company approval)**. The staff number is kept on record and never printed. The scope is all three document types.
3. **You** open Reviewer registry, check the person, and click Verify with a fresh code. You cannot verify your own profile.
   - To approve documents yourself as well, a second registry administrator must verify you.
   - To make someone that second administrator, run one line in the eims-accounts-production SQL Editor:

     `UPDATE acct_users SET is_registry_admin = TRUE WHERE email = 'their-address';`
4. Tell Claude when step 1 is done: the bootstrap setting is then removed.

## What clients see

- A **Sign in** button in Solar Genius Pro.
- An **EmersonEIMS account** panel on the Proposal page:
  - **Save to my account** saves each version.
  - **Open saved version in the form** reopens it.
  - **Submit … to EmersonEIMS for approval** sends it for approval.
- An email when EmersonEIMS decides.

Once approved, the PDF and Excel print **APPROVED FOR ISSUE BY EMERSONEIMS**, with the approver's name and the date, for that exact version only. Any change makes a new version, which is DRAFT until it is approved again.

Approvers see **EmersonEIMS approvals** on their account page. There they can open the inputs and a review PDF, then approve, or record why not, with a fresh code.
