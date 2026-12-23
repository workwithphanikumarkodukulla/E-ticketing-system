ALTER TABLE users
  DROP CONSTRAINT IF EXISTS users_role_check;

ALTER TABLE users
  ADD CONSTRAINT users_role_check
  CHECK (role IN ('participant', 'admin', 'jury'));

CREATE TABLE jury_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_id uuid NOT NULL REFERENCES registrations(id) ON DELETE CASCADE,
  round smallint NOT NULL CHECK (round IN (1, 2)),
  participant_email varchar(254) NOT NULL,
  participant_name varchar(100) NOT NULL,
  score numeric(5, 2) NOT NULL CHECK (score BETWEEN 0 AND 100),
  scored_by uuid NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (registration_id, round, participant_email)
);

CREATE INDEX jury_scores_round_registration_idx
  ON jury_scores(round, registration_id);
