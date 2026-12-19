ALTER TABLE registrations
  DROP CONSTRAINT IF EXISTS registrations_members_check;

ALTER TABLE registrations
  ADD CONSTRAINT registrations_members_limit_check
  CHECK (
    jsonb_typeof(members) = 'array'
    AND jsonb_array_length(members) <= 4
  );

ALTER TABLE registrations
  ADD COLUMN IF NOT EXISTS conduct_accepted_at timestamptz;

UPDATE event_config
SET name = 'Hacknova 2K27',
    venue = 'CSE Department, ANITS, Visakhapatnam',
    event_date = '2027-01-05T10:00:00+05:30',
    fee = 350,
    registration_open = true,
    schedule = '[
      {"time":"8:30 AM · 5 Jan","title":"Team reporting","detail":"Check in with your college ID and registration pass."},
      {"time":"10:00 AM · 5 Jan","title":"24-hour hackathon begins","detail":"Build from 10:00 AM on 5 January to 10:00 AM on 6 January."},
      {"time":"5:00 PM · 5 Jan","title":"Round 1 · Idea and prototype","detail":"Problem analysis, ideation, implementation, working prototype, and PPT presentation."},
      {"time":"9:00 AM · 6 Jan","title":"Submission deadline","detail":"Shortlisted teams submit the complete implementation, source code, and project files before the portal deadline."},
      {"time":"10:00 AM · 6 Jan","title":"Round 2 · Final demonstration","detail":"Present the final implementation and demonstrate the working solution."}
    ]'::jsonb,
    updated_at = now()
WHERE key = 'vibecoding-2026';
