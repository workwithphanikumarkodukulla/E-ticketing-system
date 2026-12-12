CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(100) NOT NULL,
  email varchar(254) NOT NULL UNIQUE,
  phone varchar(20),
  password_hash text NOT NULL,
  role varchar(20) NOT NULL DEFAULT 'participant' CHECK (role IN ('participant', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE event_config (
  key text PRIMARY KEY,
  name varchar(120) NOT NULL,
  venue varchar(200) NOT NULL,
  event_date timestamptz NOT NULL,
  fee integer NOT NULL CHECK (fee BETWEEN 1 AND 100000),
  max_teams integer NOT NULL CHECK (max_teams BETWEEN 1 AND 10000),
  registered_teams integer NOT NULL DEFAULT 0 CHECK (registered_teams >= 0),
  registration_open boolean NOT NULL DEFAULT true,
  schedule jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(schedule) = 'array'),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sequence_counters (
  name text PRIMARY KEY,
  value bigint NOT NULL DEFAULT 0 CHECK (value >= 0)
);

CREATE TABLE registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_id varchar(20) NOT NULL UNIQUE,
  user_id uuid NOT NULL REFERENCES users(id),
  team_name varchar(80) NOT NULL,
  college varchar(150) NOT NULL,
  leader jsonb NOT NULL CHECK (jsonb_typeof(leader) = 'object'),
  members jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(members) = 'array' AND jsonb_array_length(members) <= 3),
  payment_status varchar(20) NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
  status varchar(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled')),
  amount integer NOT NULL CHECK (amount BETWEEN 1 AND 100000),
  checked_in_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX registrations_user_created_idx ON registrations(user_id, created_at DESC);
CREATE INDEX registrations_status_idx ON registrations(payment_status, status);
CREATE UNIQUE INDEX registrations_active_team_idx ON registrations(user_id, lower(team_name)) WHERE status <> 'cancelled';
CREATE UNIQUE INDEX registrations_active_leader_email_idx ON registrations(lower(leader->>'email')) WHERE status <> 'cancelled';

CREATE TABLE payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_id uuid NOT NULL REFERENCES registrations(id),
  user_id uuid NOT NULL REFERENCES users(id),
  provider varchar(30) NOT NULL DEFAULT 'upi_manual' CHECK (provider = 'upi_manual'),
  payment_reference varchar(30) UNIQUE,
  amount integer NOT NULL CHECK (amount > 0),
  currency varchar(3) NOT NULL DEFAULT 'INR',
  status varchar(30) NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'pending_review', 'approving', 'paid', 'rejected')),
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX payments_user_created_idx ON payments(user_id, created_at DESC);
CREATE INDEX payments_status_created_idx ON payments(status, created_at DESC);
CREATE INDEX payments_registration_created_idx ON payments(registration_id, created_at DESC);

CREATE TABLE tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_id uuid NOT NULL UNIQUE REFERENCES registrations(id),
  ticket_id varchar(20) NOT NULL UNIQUE,
  token_hash char(64) NOT NULL UNIQUE,
  qr_code text NOT NULL,
  event_date timestamptz,
  venue varchar(200),
  issued_at timestamptz NOT NULL DEFAULT now(),
  checked_in_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE check_ins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_id uuid NOT NULL UNIQUE REFERENCES registrations(id),
  ticket_id uuid NOT NULL REFERENCES tickets(id),
  checked_in_by uuid NOT NULL REFERENCES users(id),
  checked_in_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title varchar(120) NOT NULL,
  body varchar(2000) NOT NULL,
  published boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  created_by uuid NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX announcements_published_idx ON announcements(published, published_at DESC);
