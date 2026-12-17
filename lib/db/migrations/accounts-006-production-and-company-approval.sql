-- r48 (2026-12-17, owner: "SWITCH IT ON ... A CLIENT CAN NOW SIGN IN ... WE AS EMERSONEIMS APPROVE EVERYTHING").
--
-- 1. The production accounts database is marked 'production' by the owner (one row, set once):
--      INSERT INTO acct_database_identity (role) VALUES ('production');
--    Production deployments run accounts only against a database marked 'production';
--    previews only against one marked 'preview' (lib/accounts/identity.ts).
-- 2. Submissions to EmersonEIMS for a company approval: a member of the client's
--    organisation submits the EXACT current revision; a verified EmersonEIMS company
--    approver (professional body EMERSONEIMS, verified by a registry administrator)
--    may then read that revision and approve or reject it. Nothing else of the
--    client's organisation becomes visible to EmersonEIMS.
--
-- Applied once by scripts/db/migrate.cjs (acct_schema_migrations records it).
ALTER TABLE acct_database_identity DROP CONSTRAINT IF EXISTS acct_database_identity_role_check;
ALTER TABLE acct_database_identity ADD CONSTRAINT acct_database_identity_role_check CHECK (role IN ('preview', 'dr-test', 'production'));

CREATE TABLE IF NOT EXISTS acct_submissions (
  id             UUID PRIMARY KEY,
  org_id         UUID NOT NULL REFERENCES acct_orgs(id) ON DELETE CASCADE,
  project_id     UUID NOT NULL REFERENCES acct_projects(id) ON DELETE CASCADE,
  revision_id    UUID NOT NULL REFERENCES acct_revisions(id) ON DELETE CASCADE,
  revision_hash  TEXT NOT NULL,
  tool           TEXT NOT NULL,
  document_type  TEXT NOT NULL,
  submitted_by   UUID NOT NULL REFERENCES acct_users(id),
  submitted_at   TIMESTAMPTZ NOT NULL,
  withdrawn_at   TIMESTAMPTZ,
  UNIQUE (revision_id, document_type)
);
CREATE INDEX IF NOT EXISTS acct_submissions_open ON acct_submissions (submitted_at) WHERE withdrawn_at IS NULL;

-- Preview test outbox: the two new message kinds (submission notice, decision notice).
ALTER TABLE acct_test_outbox DROP CONSTRAINT IF EXISTS acct_test_outbox_kind_check;
ALTER TABLE acct_test_outbox ADD CONSTRAINT acct_test_outbox_kind_check CHECK (kind IN ('verify_email', 'reset_password', 'invite', 'submission', 'decision'));

-- The identity marker cannot be UPDATEd (a preview database can never quietly become
-- 'production'): changing it is a deliberate DELETE and a new INSERT by the owner.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'acct_database_identity_fixed') THEN
    CREATE TRIGGER acct_database_identity_fixed BEFORE UPDATE ON acct_database_identity
      FOR EACH ROW EXECUTE FUNCTION acct_block_mutation();
  END IF;
END $$;

-- Editor snapshot (the tool's own form state) so a saved project reopens in the tool. Not part of
-- content_sha256 and never what is approved (lib/accounts/projects.ts checkEditor).
ALTER TABLE acct_revisions ADD COLUMN IF NOT EXISTS editor JSONB;
